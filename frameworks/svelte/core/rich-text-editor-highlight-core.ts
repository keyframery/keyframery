import { createHighlighterCore } from "shiki/core"
import { createJavaScriptRegexEngine } from "shiki/engine/javascript"
import light from "shiki/dist/themes/github-light-high-contrast.mjs"
import dark from "shiki/dist/themes/github-dark-high-contrast.mjs"
import { highlightLanguage, type HighlightLanguage } from "$lib/components/keyframery/core/rich-text-editor-model-core"

const grammars = {
  ts: () => import("shiki/dist/langs/typescript.mjs"),
  tsx: () => import("shiki/dist/langs/tsx.mjs"),
  js: () => import("shiki/dist/langs/javascript.mjs"),
  jsx: () => import("shiki/dist/langs/jsx.mjs"),
  json: () => import("shiki/dist/langs/json.mjs"),
  css: () => import("shiki/dist/langs/css.mjs"),
  html: () => import("shiki/dist/langs/html.mjs"),
  bash: () => import("shiki/dist/langs/bash.mjs"),
}

// Match the docs code block's two themes, without the full Shiki language bundle.
const themes = { light: "github-light-high-contrast", dark: "github-dark-high-contrast" }
let highlighter: ReturnType<typeof createHighlighterCore> | undefined
const pending = new Map<HighlightLanguage, Promise<HighlightCode>>()
const hexColor = /^#[\da-f]{6}(?:[\da-f]{2})?$/i
type CodeToken = { from: number; to: number; style: string }
type HighlightCode = (code: string) => CodeToken[]

export function loadCodeLanguage(language: HighlightLanguage) {
  let load = pending.get(language)
  if (!load) {
    highlighter ??= createHighlighterCore({ themes: [light, dark], langs: [], engine: createJavaScriptRegexEngine() })
    load = Promise.all([highlighter, grammars[language]()]).then(([shiki, grammar]) => {
      shiki.loadLanguageSync(grammar.default)
      return (code: string) => {
        const tokens: CodeToken[] = []
        let lines: ReturnType<typeof shiki.codeToTokensWithThemes>
        try {
          lines = shiki.codeToTokensWithThemes(code, { lang: language, themes })
        } catch {
          // A grammar error should leave the original code readable and editable.
          return tokens
        }
        for (const line of lines) {
          for (const token of line) {
            const { light, dark } = token.variants
            if (!light?.color || !dark?.color || !hexColor.test(light.color) || !hexColor.test(dark.color)) continue
            tokens.push({
              from: token.offset,
              to: token.offset + token.content.length,
              style: `--rte-code-light:${light.color};--rte-code-dark:${dark.color}`,
            })
          }
        }
        return tokens
      }
    })
    pending.set(language, load)
  }
  return load
}

export function highlightCodePreview(container: HTMLElement) {
  for (const code of container.querySelectorAll<HTMLElement>("pre[data-rte-language] > code")) {
    const language = highlightLanguage(code.parentElement?.dataset.rteLanguage)
    const text = code.textContent
    if (!language || !text) continue
    void loadCodeLanguage(language).then(render => {
      if (!code.isConnected || code.textContent !== text) return
      const doc = code.ownerDocument
      const result = doc.createDocumentFragment()
      let previous = 0
      for (const { from, to, style } of render(text)) {
        result.append(text.slice(previous, from))
        const span = doc.createElement("span")
        span.dataset.rteCodeToken = ""
        span.setAttribute("style", style)
        span.textContent = text.slice(from, to)
        result.append(span)
        previous = to
      }
      result.append(text.slice(previous))
      code.replaceChildren(result)
    }).catch(() => { /* Plain code remains available if the optional grammar cannot load. */ })
  }
}
