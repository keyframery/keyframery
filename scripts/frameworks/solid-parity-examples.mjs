#!/usr/bin/env node
/* Keep the Solid usage snippets and the rendered parity fixtures identical.
   React is used only at generation time to inline the site's Lucide glyphs. */
import fs from "node:fs"
import path from "node:path"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import * as icons from "lucide-react"
import ts from "typescript"

const root = path.resolve(import.meta.dirname, "../..")
const examples = path.join(root, "frameworks/bench/examples")

/* Change reads of local state into signal calls without rewriting JSX prop
   names, object member names, strings, or shadowed callback arguments. */
function signals(source) {
  if (!source.includes("React.useState")) return source
  const file = ts.createSourceFile("example.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const host = ts.createCompilerHost({})
  host.getSourceFile = (name) => name === file.fileName ? file : undefined
  const checker = ts.createProgram([file.fileName], { noResolve: true, noLib: true }, host).getTypeChecker()
  const changes = []
  const state = new Set()
  function visit(node) {
    if (ts.isVariableDeclaration(node) && ts.isArrayBindingPattern(node.name) && node.initializer?.expression?.getText(file) === "React.useState") {
      state.add(checker.getSymbolAtLocation(node.name.elements[0].name))
    }
    if (ts.isIdentifier(node) && !ts.isBindingElement(node.parent)) {
      const shorthand = ts.isShorthandPropertyAssignment(node.parent)
      const symbol = shorthand ? checker.getShorthandAssignmentValueSymbol(node.parent) : checker.getSymbolAtLocation(node)
      if (symbol && state.has(symbol)) changes.push([node.end, shorthand ? `: ${node.text}()` : "()"])
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  for (const [offset, text] of changes.reverse()) source = source.slice(0, offset) + text + source.slice(offset)
  return 'import { createSignal } from "solid-js"\n' + source.replaceAll("React.useState", "createSignal")
}

export function convertSolid(source, slug) {
  let code = source
    .replace(/^["']use client["'];?\s*/m, "")
    .replace(/^import \* as React from "react"\s*/m, "")
    .replaceAll("@/components/ui/", "@/components/keyframery/")
    .replaceAll("@ui-sdk/react/", "@ui-sdk/solid/")
    .replaceAll("className=", "class=")
    .replaceAll("htmlFor=", "for=")
    .replace(/ (data-agent-hidden|data-kanban-chrome)(?=\s|>)/g, ' $1="true"')
    .replace(/ key=\{[^{}]+\}/g, "")
  if (slug === "agent-pointer") {
    code = code.replace("const [pointer] = React.useState(createAgentPointer)", "const pointer = createAgentPointer()")
      .replace("const [agent] = React.useState(() => typeof window", "const agent = typeof window")
      .replace(/\}\)\)\n  return/, "})\n  return")
  }
  for (const [line, imports] of code.matchAll(/^import \{ (.+) \} from "lucide-react"\n/gm)) {
    code = code.replace(line, "")
    for (const spec of imports.split(", ")) {
      const [name, local = name] = spec.split(" as ")
      code = code.replace(new RegExp(`<${local}([^<>]*?)/>`, "g"), (_, props) => {
        const size = props.match(/\bsize=\{([\d.]+)\}/)?.[1]
        const strokeWidth = props.match(/\bstrokeWidth=\{([\d.]+)\}/)?.[1]
        const className = props.match(/\bclass="([^"]+)"/)?.[1]
        return renderToStaticMarkup(createElement(icons[name], { size, strokeWidth, className }))
      })
      if (new RegExp(`(?:[:=,({]\\s*|return\\s+)${local}\\b`).test(code)) {
        const glyph = renderToStaticMarkup(createElement(icons[name])).replace("<svg ", "<svg {...props} ")
        code = `function ${local}(props: { class?: string }) { return ${glyph} }\n\n` + code
      }
    }
  }
  return signals(code.trimStart())
}

if (import.meta.main) {
  const { entries } = JSON.parse(fs.readFileSync(path.join(root, "site/lib/catalog.generated.json")))
  for (const { slug } of entries) {
    const src = path.join(root, "src/examples", slug, "usage.tsx")
    const fallback = path.join(examples, "react", slug, "usage.tsx")
    const code = convertSolid(fs.readFileSync(fs.existsSync(src) ? src : fallback, "utf8"), slug)
    const out = path.join(examples, "solid", slug, "usage.tsx")
    fs.mkdirSync(path.dirname(out), { recursive: true })
    if (!fs.existsSync(out) || fs.readFileSync(out, "utf8") !== code) fs.writeFileSync(out, code)
  }
  console.log(`Solid usage examples: ${entries.length}`)
}
