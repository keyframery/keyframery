import { randomUUID } from "node:crypto"
import { createUIMessageStreamResponse, stepCountIs, streamText, type LanguageModel, type LanguageModelUsage, type UIMessageChunk } from "ai"

import type { AskMetadata, AskUsage } from "./contract"
import { cacheControl, toolOrder, tools, type modelInput } from "./messages"
import { guardTextStream, MAX_OUTPUT_TOKENS } from "./policy"

const unavailable = "Live Ask is unavailable right now."

/** Hide a failed attempt until we know it cannot be replayed without rerunning a page tool. */
export async function* retryGeneration(
  stream: (attempt: number) => AsyncIterable<UIMessageChunk>,
  canRetry: () => boolean,
  unavailable: string,
) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const pending: UIMessageChunk[] = []
    let sentTool = false
    let finished = false
    let failure = unavailable
    try {
      for await (const chunk of stream(attempt)) {
        // Drain the stream so the SDK can settle usage after its finish event.
        if (finished) continue
        if (chunk.type === "error") {
          failure = chunk.errorText
          break
        }
        if (chunk.type === "finish" && chunk.finishReason === "error") break

        if (chunk.type === "tool-input-available") sentTool = true
        if (!sentTool) pending.push(chunk)
        if (sentTool || chunk.type === "finish" || chunk.type === "abort") {
          yield* pending
          pending.length = 0
          if (sentTool) yield chunk
        }
        finished = chunk.type === "finish" || chunk.type === "abort"
      }
    } catch {
      // Provider exceptions can contain request headers. Only send the public error.
    }
    if (finished) return
    if (!sentTool && attempt === 0 && canRetry()) continue
    yield* pending.filter(({ type }) => type === "start")
    yield { type: "error", errorText: failure } satisfies UIMessageChunk
    return
  }
}

export function usageOf(usage: LanguageModelUsage): AskUsage | undefined {
  const { inputTokens, outputTokens, totalTokens } = usage
  if (inputTokens === undefined || outputTokens === undefined || !Number.isSafeInteger(inputTokens) ||
      !Number.isSafeInteger(outputTokens) || inputTokens < 0 || outputTokens < 0 || inputTokens + outputTokens <= 0) return
  const measured = inputTokens + outputTokens
  return {
    inputTokens, outputTokens,
    totalTokens: totalTokens && Number.isSafeInteger(totalTokens) ? Math.max(measured, totalTokens) : measured,
    cachedInputTokens: usage.inputTokenDetails.cacheReadTokens ?? 0,
    cacheWriteTokens: usage.inputTokenDetails.cacheWriteTokens ?? 0,
  }
}

/** What one step did, as the visitor saw it: the tools it called, its text and whether it failed. */
export type StepRecord = { tools: string[]; text: string; failed: boolean }

export function generateAsk({
  model, input, lastStep, canRetry, signal, headers, start, finish, settle, observe,
}: {
  model: LanguageModel
  input: NonNullable<Awaited<ReturnType<typeof modelInput>>>
  lastStep: boolean
  canRetry(): boolean
  signal: AbortSignal
  headers: HeadersInit
  start(attempt: number): AskMetadata
  finish(attempt: number, usage: AskUsage | undefined, hasToolCalls: boolean): AskMetadata
  settle?(attempt: number, usage: AskUsage): void | Promise<void>
  /** Called once when the step's stream ends, before the response closes. */
  observe?(record: StepRecord): void | Promise<void>
}) {
  const stream = retryGeneration((attempt) => streamText({
    model,
    system: { role: "system", content: input.systemPrompt, providerOptions: cacheControl },
    messages: input.modelMessages,
    tools,
    toolOrder,
    toolChoice: lastStep ? "none" : "auto",
    stopWhen: stepCountIs(1),
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    maxRetries: 0,
    abortSignal: signal,
    experimental_transform: () => guardTextStream<typeof tools>(input.refusal),
    onError: () => {}, // Provider errors can include credentials.
    onFinish({ totalUsage, finishReason }) {
      const usage = usageOf(totalUsage)
      if (usage && finishReason !== "error") return settle?.(attempt, usage)
    },
  }).toUIMessageStream({
    originalMessages: input.originals,
    generateMessageId: randomUUID,
    sendReasoning: false,
    onError: () => unavailable,
    messageMetadata({ part }): AskMetadata | undefined {
      if (part.type === "start") return start(attempt)
      if (part.type === "finish") return finish(attempt, usageOf(part.totalUsage), part.finishReason === "tool-calls")
    },
  }), () => !signal.aborted && canRetry(), unavailable)

  const record: StepRecord = { tools: [], text: "", failed: false }
  let observed = false
  return createUIMessageStreamResponse({
    headers,
    stream: new ReadableStream({
      async pull(controller) {
        const next = await stream.next()
        if (next.done) {
          if (!observed) {
            observed = true
            await observe?.(record)
          }
          controller.close()
          return
        }
        const chunk = next.value
        if (chunk.type === "text-delta") record.text += chunk.delta
        else if (chunk.type === "tool-input-available") record.tools.push(chunk.toolName)
        else if (chunk.type === "error") record.failed = true
        controller.enqueue(chunk)
      },
      async cancel() { await stream.return() },
    }),
  })
}
