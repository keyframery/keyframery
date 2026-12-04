import type { UIMessageChunk } from "ai"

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
