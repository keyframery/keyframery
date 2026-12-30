/* The portable interaction view is a single createParts declaration and a
   Root state callback. Behaviour stays in core.ts in every target. */
import { readFileSync } from "node:fs"
import ts from "typescript"
import { webScene } from "./scene-web.mjs"
import { convertSvelte } from "./bench-convert-svelte.mjs"

const html = { className: "class", htmlFor: "for", tabIndex: "tabindex", readOnly: "readonly", dateTime: "datetime" }
const svg = /^(stroke|fill|clip|font|text|stop|color|dominant|alignment|baseline|marker|shape|letter|vector|pointer)[A-Z]/
const attrName = (name) => html[name] ?? (svg.test(name) ? name.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()) : name)
// Keep expressions valid for both Vue's template parser and vue-tsc.
const quoted = (value) => value.includes('"') ? `'${value.replaceAll("'", "&apos;")}'` : `"${value}"`
const unwrap = (node) => ts.isParenthesizedExpression(node) ? unwrap(node.expression) : node

export function interactionView(file, framework) {
  if (framework === "svelte") {
    const { svelte, todo } = convertSvelte(file, ts)
    if (!svelte) throw new Error(`${file}: ${todo.join(", ")}`)
    // JSX text can already contain HTML entities, e.g. a non-breaking space.
    return svelte.replace(/^["']use client["'];?\n+/m, "").replace(/&amp;(#\d+|#x[\da-f]+|\w+);/gi, "&$1;")
  }
  const source = readFileSync(file, "utf8")
  if (framework === "react") return source
  const vue = framework === "vue"
  if (!vue && framework !== "solid" && framework !== "web") throw new Error(`Unknown interaction framework: ${framework}`)

  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const raw = (node) => node.getText(tree)
  const component = tree.statements.find(ts.isFunctionDeclaration)
  const result = component?.body?.statements.find(ts.isReturnStatement)?.expression
  if (!result) throw new Error(`${file}: expected one portable interaction component`)
  const root = unwrap(result)
  if (framework === "web") return webScene(tree, root, attrName)
  const setup = source.slice(0, component.getStart(tree)).trimEnd()
    .replace(/^["']use client["'];?\s*/m, "").replace("@ui-sdk/react/primitive", `@ui-sdk/${framework}/primitive`)
  let needsFor = false

  // Solid 2 passes accessors for both arguments to a custom-keyed For.
  // Rewrite only identifier reads, leaving property names and literals intact.
  function expression(node, accessors) {
    if (!accessors.length) return raw(node)
    let text = raw(node)
    const reads = []
    function visit(child) {
      if (ts.isIdentifier(child) && accessors.includes(child.text) && child.parent.name !== child) {
        reads.push(child.end - node.getStart(tree))
      }
      ts.forEachChild(child, visit)
    }
    visit(node)
    for (const i of reads.reverse()) text = text.slice(0, i) + "()" + text.slice(i)
    return text
  }

  function render(node, accessors = []) {
    node = unwrap(node)
    if (ts.isJsxText(node)) return node.getFullText(tree)
    if (ts.isJsxExpression(node)) {
      if (!node.expression) return ""
      const value = unwrap(node.expression)
      if (ts.isArrowFunction(value)) {
        const body = render(value.body, accessors)
        return vue ? body.replaceAll("\n  ", "\n") : `{(${raw(value.parameters[0].name)}) => (\n        ${body}\n      )}`
      }
      if (ts.isCallExpression(value) && ts.isPropertyAccessExpression(value.expression) && value.expression.name.text === "map") {
        const [fn] = value.arguments
        const child = unwrap(fn.body)
        const open = ts.isJsxElement(child) ? child.openingElement : child
        const key = open.attributes.properties.find((attr) => attr.name?.text === "key")?.initializer?.expression
        if (!key) throw new Error(`${file}: an interaction loop needs a JSX key`)
        const names = fn.parameters.map((param) => raw(param.name))
        const each = expression(value.expression.expression, accessors)
        const indent = " ".repeat(tree.getLineAndCharacterOfPosition(node.getStart(tree)).character)
        if (vue) {
          const loop = `(${names.join(", ")}) in ${each}`
          return `<template v-for=${quoted(loop)} :key=${quoted(raw(key))}>\n${indent}  ${render(child)}\n${indent}</template>`
        }
        needsFor = true
        const byIndex = raw(key) === names[1]
        const keyed = byIndex ? "false" : `(${names[0]}) => ${expression(key, accessors)}`
        const reads = byIndex ? [names[0]] : names
        return `<For each={${each}} keyed={${keyed}}>{(${names.join(", ")}) => (\n${indent}  ${render(child, [...accessors, ...reads])}\n${indent})}</For>`
      }
      const text = expression(value, accessors)
      return vue ? `{{ ${text} }}` : `{${text}}`
    }
    const open = ts.isJsxElement(node) ? node.openingElement : node
    const tag = raw(open.tagName)
    const attrs = [tag]
    if (node === root && vue) {
      const slot = node.children.find(ts.isJsxExpression)?.expression
      attrs.push(`v-slot="{ state: ${raw(slot.parameters[0].name)} }"`)
    }
    for (const attr of open.attributes.properties) {
      const name = attrName(raw(attr.name))
      if (name === "key") continue
      const value = attr.initializer
      if (!value) attrs.push(name)
      else if (vue && name === "src" && ts.isStringLiteral(value) && value.text.startsWith("/")) {
        // Leave public assets as URLs, including when a preview has no publicDir.
        attrs.push(`:src=${quoted(raw(value))}`)
      } else if (ts.isStringLiteral(value)) attrs.push(`${name}=${raw(value)}`)
      else {
        const text = expression(value.expression, accessors)
        attrs.push(vue ? `:${name}=${quoted(text)}` : `${name}={${text}}`)
      }
    }
    if (ts.isJsxSelfClosingElement(node)) return `<${attrs.join(" ")} />`
    const children = node.children.map((child) => render(child, accessors)).join("")
    return `<${attrs.join(" ")}>${children}</${tag}>`
  }

  const template = render(root)
  if (vue) {
    const markup = ("    " + template).replace(/^    /gm, "  ")
    return `<script setup lang="ts">\n${setup}\n</script>\n\n<template>\n${markup}\n</template>\n`
  }
  const imports = needsFor ? 'import { For } from "solid-js"\n' : ""
  return `${imports}${setup}\n\nexport default function ${component.name.text}() {\n  return (\n    ${template}\n  )\n}\n`
}
