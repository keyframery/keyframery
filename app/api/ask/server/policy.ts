import type { TextStreamPart, ToolSet } from "ai"

import { defaultTemplate } from "./default-template"

export const MAX_OUTPUT_TOKENS = 800
export const MAX_HISTORY = 8
export const MAX_PROMPT_BYTES = 72_000
export const MAX_REQUEST_BYTES = 512_000

const MAX_ANSWER = 600
const fenced = /(?:`{3,}|~{3,})/
const html = /<(?:!--|!?\/?[a-z][\w:-]*(?:\s[^<>]*|\/)?>)/i
const javascript = /(?:\b(?:const|let|var)\s+[$\w]+\s*=|\b(?:async\s+)?function\s*[$\w]*\s*\(|\b(?:import|export)\s+(?:\{|\*|default\b|[\w$]+\s+from\b)|(?:^|[=(;]\s*)[$\w.]*\s*\([^)]*\)\s*=>|\b(?:console\.log|document\.querySelector|require)\s*\()/m

export function guardAnswer(answer: string, refusal: string = defaultTemplate.refusal) {
  const text = answer.trim()
  if (text === refusal || fenced.test(text) || html.test(text) || javascript.test(text)) return refusal
  const chars = Array.from(text)
  return chars.length <= MAX_ANSWER ? text : chars.slice(0, MAX_ANSWER - 1).join("").trimEnd() + "…"
}

/** Hold model text until the entire step has been checked. Tools stream as they arrive. */
export function guardTextStream<Tools extends ToolSet>(refusal: string = defaultTemplate.refusal) {
  let text = ""
  let toolCall = false
  let id = ""
  return new TransformStream<TextStreamPart<Tools>, TextStreamPart<Tools>>({
    transform(part, output) {
      if (part.type === "start-step") {
        text = ""
        id = ""
        toolCall = false
      }
      if (part.type === "text-start") {
        id ||= part.id
        return
      }
      if (part.type === "text-delta") {
        text += part.text
        return
      }
      if (part.type === "text-end") return
      if (part.type === "tool-call") toolCall = true
      if (part.type === "finish-step" && !toolCall) {
        const safe = guardAnswer(text, refusal)
        if (safe) {
          output.enqueue({ type: "text-start", id })
          output.enqueue({ type: "text-delta", id, text: safe })
          output.enqueue({ type: "text-end", id })
        }
      }
      output.enqueue(part)
    },
  })
}
