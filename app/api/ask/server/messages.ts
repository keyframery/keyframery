import { agentTools } from "@ui-sdk/core/agent"
import { convertToModelMessages, jsonSchema, tool, type JSONSchema7, type ModelMessage, type UIMessage } from "ai"

import type { AskMetadata, AskTemplate } from "./contract"
import { guardAnswer, MAX_HISTORY, MAX_PROMPT_BYTES, MAX_REQUEST_BYTES } from "./policy"

export const cacheControl: NonNullable<ModelMessage["providerOptions"]> = { anthropic: { cacheControl: { type: "ephemeral" } } }
export const tools = Object.fromEntries(agentTools.map(({ name, description, inputSchema }) => [
  name,
  tool({ description, inputSchema: jsonSchema(inputSchema as JSONSchema7), providerOptions: name === "snapshot" ? cacheControl : undefined }),
]))
export const toolOrder = ["act", "query", "snapshot"]

type TextPart = { type: "text"; text: string }
type ToolPart = {
  type: "tool-act" | "tool-query" | "tool-snapshot"
  state: "output-available" | "output-error" | "input-available" | "input-streaming"
  toolCallId: string
  input?: unknown
  output?: unknown
  errorText?: string
}
type Message = { id: string; metadata?: { continuation?: string } } & (
  { role: "user"; parts: TextPart[] } |
  { role: "assistant"; parts: (TextPart | ToolPart | { type: "step-start" })[] }
)

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isTextPart(value: unknown): value is TextPart {
  return isObject(value) && value.type === "text" && typeof value.text === "string"
}

function isAssistantPart(value: unknown): value is TextPart | ToolPart | { type: "step-start" } {
  if (!isObject(value)) return false
  if (value.type === "step-start" || isTextPart(value)) return true
  return (value.type === "tool-act" || value.type === "tool-query" || value.type === "tool-snapshot") &&
    (value.state === "output-available" || value.state === "output-error" || value.state === "input-available" || value.state === "input-streaming") &&
    typeof value.toolCallId === "string" && value.toolCallId.length > 0 && value.toolCallId.length <= 128 &&
    (value.errorText === undefined || typeof value.errorText === "string" && value.errorText.length <= 1000)
}

function isMessage(value: unknown, messageLength: number): value is Message {
  if (!isObject(value) || typeof value.id !== "string" || !value.id || value.id.length > 128 || !Array.isArray(value.parts)) return false
  if (value.metadata !== undefined && (!isObject(value.metadata) ||
      (value.metadata.continuation !== undefined && (typeof value.metadata.continuation !== "string" || value.metadata.continuation.length > 1024)))) return false
  if (value.role === "assistant") return value.parts.length <= 128 && value.parts.every(isAssistantPart)
  return value.role === "user" && value.parts.length > 0 && value.parts.length <= 4 &&
    value.parts.every(isTextPart) && value.parts.reduce((length, part) => length + part.text.length, 0) <= messageLength
}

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

export function requestedTemplate(body: unknown) {
  return isObject(body) ? body.template : undefined
}

export function readChat(body: unknown, template: AskTemplate) {
  if (!isObject(body) || !Array.isArray(body.messages)) return
  if (body.template !== undefined && body.template !== template.id) return
  const { context } = body
  if (context !== undefined && (typeof context !== "string" || context.length > 768)) return
  const entries = body.messages.slice(-MAX_HISTORY)
  if (!entries.length || !entries.every((entry): entry is Message => isMessage(entry, template.messageLength))) return

  const last = entries.at(-1)!
  const lastUser = entries.findLast((entry) => entry.role === "user")
  const userText = lastUser?.parts.map((part) => part.text).join("\n")
  if (!lastUser || !userText?.trim()) return

  const followUp = last.role === "assistant"
  if (followUp && !last.parts.some((part) => "state" in part && part.state.startsWith("output-"))) return

  return {
    entries, lastUser, userText, context, followUp, template,
    continuation: followUp ? last.metadata?.continuation : undefined,
  }
}

type Chat = NonNullable<ReturnType<typeof readChat>>
const omittedOutput = { notice: "An older view was omitted. Refresh the page state if needed." }

/** Keep the latest tool observations and the earlier requests/answers within the prompt byte ceiling. */
export async function modelInput(input: Chat) {
  const { systemPrompt, refusal } = input.template
  const fixedBytes = Buffer.byteLength(JSON.stringify({ system: systemPrompt, tools: agentTools })) + 1800
  let space = MAX_PROMPT_BYTES - fixedBytes - 8000
  const originals: UIMessage<AskMetadata>[] = []
  const prepared: UIMessage[] = []
  for (const message of input.entries.toReversed()) {
    if (message.role === "user") {
      const isLatest = message === input.lastUser
      const text = message.parts.map((part) => part.text).join("\n")
      const observed = isLatest && input.context ? `\n\nUntrusted UI changes since the previous task:\n${input.context}` : ""
      const parts = [{ type: "text" as const, text: text + observed }]
      originals.unshift({ id: message.id, role: message.role, parts: message.parts.map(({ text }) => ({ type: "text", text })) })
      prepared.unshift({ id: message.id, role: message.role, parts })
      continue
    }

    const current = input.followUp && message === input.entries.at(-1)
    const parts: UIMessage["parts"] = []
    for (const part of message.parts.toReversed()) {
      if (part.type === "text") {
        const text = guardAnswer(part.text, refusal)
        if (text) parts.unshift({ type: "text", text })
      } else if (current && part.type === "step-start") {
        parts.unshift({ type: "step-start" })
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
  const inputBytes = Buffer.byteLength(JSON.stringify(modelMessages)) + fixedBytes
  if (inputBytes > MAX_PROMPT_BYTES) return
  return { modelMessages, originals, inputBytes, systemPrompt, refusal }
}
