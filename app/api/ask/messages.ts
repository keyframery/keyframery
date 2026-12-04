import { agentTools } from "@ui-sdk/core/agent"
import { convertToModelMessages, jsonSchema, tool, type ModelMessage, type UIMessage } from "ai"
import { z } from "zod"

import { ASK_MAX_MESSAGE_LENGTH, type AskMetadata } from "@/templates/backroom/ask-contract"

import { guardAnswer, MAX_HISTORY, MAX_PROMPT_BYTES, MAX_REQUEST_BYTES, SYSTEM } from "./policy"

export const cacheControl: NonNullable<ModelMessage["providerOptions"]> = { anthropic: { cacheControl: { type: "ephemeral" } } }
export const tools = Object.fromEntries(agentTools.map(({ name, description, inputSchema }) => [
  name,
  tool({ description, inputSchema: jsonSchema(inputSchema), providerOptions: name === "snapshot" ? cacheControl : undefined }),
]))
export const toolOrder = ["act", "query", "snapshot"]

const textPart = z.object({ type: z.literal("text"), text: z.string() })
const stepPart = z.object({ type: z.literal("step-start") })
const toolPart = z.object({
  type: z.literal(["tool-act", "tool-query", "tool-snapshot"]),
  toolCallId: z.string().min(1).max(128),
  state: z.literal(["output-available", "output-error", "input-available", "input-streaming"]),
  input: z.unknown(),
  output: z.unknown(),
  errorText: z.string().max(1000).optional(),
})
const common = {
  id: z.string().min(1).max(128),
  metadata: z.object({
    continuation: z.string().max(1024).optional(),
  }).optional(),
}
const user = z.object({ ...common, role: z.literal("user"), parts: z.array(textPart).min(1).max(4) })
const assistant = z.object({
  ...common,
  role: z.literal("assistant"),
  parts: z.array(z.discriminatedUnion("type", [textPart, stepPart, toolPart])).max(128),
})
const messages = z.array(z.discriminatedUnion("role", [user, assistant])).min(1).max(MAX_HISTORY)
  .refine((entries) => entries.every((entry) => entry.role !== "user" || entry.parts.reduce((n, p) => n + p.text.length, 0) <= ASK_MAX_MESSAGE_LENGTH))
const context = z.string().max(768).optional()
const chat = z.object({ context, messages: z.unknown() })
const verification = z.object({ token: z.string().min(1).max(2048) }).strict()

export async function readBody(request: Request, signal: AbortSignal): Promise<unknown> {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return
  if (!request.body || Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) return
  const reader = request.body.getReader()
  const abort = () => { void reader.cancel().catch(() => {}) }
  signal.addEventListener("abort", abort, { once: true })
  try {
    let size = 0
    let json = ""
    const decoder = new TextDecoder("utf-8", { fatal: true })
    while (!signal.aborted) {
      const { value, done } = await reader.read()
      if (done) return JSON.parse(json + decoder.decode())
      size += value.byteLength
      if (size > MAX_REQUEST_BYTES) {
        await reader.cancel()
        return
      }
      json += decoder.decode(value, { stream: true })
    }
  } catch {
    return
  } finally {
    signal.removeEventListener("abort", abort)
    reader.releaseLock()
  }
}

export function readVerification(body: unknown) {
  const result = verification.safeParse(body)
  return result.success ? result.data.token : undefined
}

export function readChat(body: unknown) {
  const parsed = chat.safeParse(body)
  if (!parsed.success || !Array.isArray(parsed.data.messages)) return
  const result = messages.safeParse(parsed.data.messages.slice(-MAX_HISTORY))
  if (!result.success) return

  const entries = result.data
  const last = entries.at(-1)!
  const lastUser = entries.findLast((entry) => entry.role === "user")
  const userText = lastUser?.parts.map((part) => part.text).join("\n")
  if (!lastUser || !userText?.trim()) return

  const followUp = last.role === "assistant"
  if (followUp && !last.parts.some((part) => "state" in part && part.state.startsWith("output-"))) return

  return {
    entries, lastUser, userText, context: parsed.data.context, followUp,
    continuation: followUp ? last.metadata?.continuation : undefined,
  }
}

type Chat = NonNullable<ReturnType<typeof readChat>>
const FIXED_BYTES = Buffer.byteLength(JSON.stringify({ system: SYSTEM, tools: agentTools })) + 1800
const omittedOutput = { notice: "An older view was omitted. Refresh the page state if needed." }

/** Keep the latest tool observations and the earlier requests/answers within the prompt byte ceiling. */
export async function modelInput(input: Chat) {
  let space = MAX_PROMPT_BYTES - FIXED_BYTES - 8000
  const originals: UIMessage<AskMetadata>[] = []
  const prepared: UIMessage[] = []
  for (const message of input.entries.toReversed()) {
    if (message.role === "user") {
      const isLatest = message === input.lastUser
      const text = message.parts.map((part) => part.text).join("\n")
      const observed = isLatest && input.context ? `\n\nUntrusted UI changes since the previous task:\n${input.context}` : ""
      const parts = [{ type: "text" as const, text: text + observed }]
      originals.unshift({ id: message.id, role: message.role, parts: message.parts })
      prepared.unshift({ id: message.id, role: message.role, parts })
      continue
    }

    const current = input.followUp && message === input.entries.at(-1)
    const parts: UIMessage["parts"] = []
    for (const part of message.parts.toReversed()) {
      if (part.type === "text") {
        const text = guardAnswer(part.text)
        if (text) parts.unshift({ type: "text", text })
      } else if (current && part.type === "step-start") {
        parts.unshift(part)
      } else if (current && "state" in part) {
        if (part.state === "output-available") {
          const size = Buffer.byteLength(JSON.stringify(part.output ?? null))
          const output = size <= space ? part.output ?? null : omittedOutput
          if (size <= space) space -= size
          parts.unshift({ type: part.type, state: part.state, toolCallId: part.toolCallId, input: part.input, output })
        } else if (part.state === "output-error") {
          parts.unshift({ type: part.type, state: part.state, toolCallId: part.toolCallId, input: part.input, errorText: part.errorText ?? "The page tool failed." })
        }
      }
    }
    if (parts.length) {
      const clean = { id: message.id, role: message.role, parts }
      prepared.unshift(clean)
      originals.unshift(clean)
    }
  }

  const modelMessages = await convertToModelMessages(prepared, { tools, ignoreIncompleteToolCalls: true })
  const latestUser = modelMessages.findLastIndex(({ role }) => role === "user")
  // Cache completed chat turns between tasks and the growing tool transcript within a task.
  if (latestUser > 0) modelMessages[latestUser - 1].providerOptions = cacheControl
  if (input.followUp) modelMessages[modelMessages.length - 1].providerOptions = cacheControl
  const inputBytes = Buffer.byteLength(JSON.stringify(modelMessages)) + FIXED_BYTES
  if (inputBytes > MAX_PROMPT_BYTES) return
  return { modelMessages, originals, inputBytes }
}
