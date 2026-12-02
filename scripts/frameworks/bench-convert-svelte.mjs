/* The Svelte example target. Keep TypeScript expressions intact when they contain no JSX, so
   the framework-specific work lives at the imports, state declarations and template boundary. */
import fs from "node:fs"

const htmlNames = {
  className: "class",
  htmlFor: "for",
  tabIndex: "tabindex",
  viewBox: "viewBox",
  pathLength: "pathLength",
  preserveAspectRatio: "preserveAspectRatio",
}
const svgName = /^(stroke|fill|clip|font|text|stop|color|dominant|alignment|baseline|marker|shape|letter|vector|pointer)[A-Z]/
const domEvent = /^on(?:Click|DoubleClick|ContextMenu|KeyDown|KeyUp|Focus|Blur|Pointer\w+|Mouse\w+|Submit|Reset|Touch\w+|Wheel|Scroll|Drag\w+|Drop|Load|Error|TransitionEnd|AnimationEnd)$/
const voidTag = /^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/
const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll("{", "&#123;").replaceAll("}", "&#125;")

function renameImport(source, module) {
  if (module === "lucide-react") return source.replace(module, "@lucide/svelte")
  if (module.startsWith("@ui-sdk/react/")) return source.replace("@ui-sdk/react/", "@ui-sdk/svelte/")
  if (module.startsWith("@/lib/")) return source.replace("@/lib/", "$lib/")
  if (module.startsWith("@/components/ui/")) {
    const slug = module.slice("@/components/ui/".length)
    // These two non-pilot controls appear inside the reference examples.
    if (slug === "button" || slug === "input") {
      const name = slug === "button" ? "Button" : "Input"
      if (!new RegExp(`^import \\{\\s*${name}\\s*\\} from`).test(source)) {
        throw new Error(`unsupported import from example fixture ${slug}`)
      }
      return `import ${name} from "../_support/${slug}.svelte"`
    }
    return source.replace("@/components/ui/", "$lib/components/keyframery/")
  }
  return source
}

export function convertSvelte(file, ts) {
  const source = fs.readFileSync(file, "utf8")
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const lead = source.match(/^(?:\/\/[^\n]*\n)+/)?.[0].trimEnd() ?? ""
  const jsx = (node) => ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node)
  const raw = (node) => node.getText(sf)
  const unparen = (node) => {
    while (ts.isParenthesizedExpression(node)) node = node.expression
    return node
  }
  const contains = (node, predicate) => {
    if (predicate(node)) return true
    return Boolean(ts.forEachChild(node, (child) => contains(child, predicate) || undefined))
  }
  const text = (node) => {
    const lines = node.getFullText(sf).split(/\r\n|\r|\n/)
    // JSX drops indentation and joins lines with spaces only between non-empty text lines.
    const trimmed = lines.map((line, i) => {
      if (i > 0) line = line.trimStart()
      if (i < lines.length - 1) line = line.trimEnd()
      return line
    })
    return trimmed.filter(Boolean).join(" ")
  }
  const expression = (node) => {
    if (contains(node, jsx)) throw new Error(`JSX inside a TypeScript expression: ${raw(node).slice(0, 70)}`)
    return raw(node)
  }
  const indent = (depth) => "  ".repeat(depth)
  const childrenOf = (node) => ts.isJsxSelfClosingElement(node) ? [] : node.children
  const openingOf = (node) => ts.isJsxElement(node) ? node.openingElement : node
  const jsxAttribute = (node, name) =>
    ts.isJsxFragment(node) ? undefined : openingOf(node).attributes.properties.find((attr) => ts.isJsxAttribute(attr) && raw(attr.name) === name)
  const emptyChild = (node) => [ts.SyntaxKind.NullKeyword, ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.TrueKeyword].includes(node.kind)

  function renderChildrenSnippet(fn, depth) {
    if (ts.isBlock(fn.body)) throw new Error("children function with statements needs a hand port")
    const [state] = fn.parameters
    if (fn.parameters.length > 1) throw new Error("children function with multiple parameters needs a hand port")
    const pad = indent(depth)
    return [
      `${pad}{#snippet children(${state ? raw(state) : ""})}`,
      render(fn.body, depth + 1),
      `${pad}{/snippet}`,
    ].join("\n")
  }

  function renderNodes(nodes, depth, paragraphs = false) {
    const content = []
    let line = ""
    const flush = () => {
      if (line.trim()) content.push(indent(depth) + (paragraphs ? `<p>${line}</p>` : line))
      line = ""
    }
    for (const node of nodes) {
      if (ts.isJsxText(node)) {
        line += escape(text(node))
        continue
      }
      const value = ts.isJsxExpression(node) ? node.expression : node
      if (!value) continue
      const item = unparen(value)
      if (emptyChild(item)) continue
      if (!jsx(item) && !contains(item, jsx) && !ts.isArrowFunction(item)) {
        line += `{${expression(item)}}`
        continue
      }
      flush()
      content.push(render(item, depth))
    }
    flush()
    return content.filter(Boolean).join("\n")
  }

  function render(node, depth) {
    const pad = indent(depth)
    node = unparen(node)
    if (ts.isJsxFragment(node)) return renderNodes(node.children, depth)
    if (ts.isConditionalExpression(node) && contains(node, jsx)) {
      return [
        `${pad}{#if ${expression(node.condition)}}`,
        render(node.whenTrue, depth + 1),
        `${pad}{:else}`,
        render(node.whenFalse, depth + 1),
        `${pad}{/if}`,
      ].filter(Boolean).join("\n")
    }
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken && contains(node.right, jsx)) {
      return [`${pad}{#if ${expression(node.left)}}`, render(node.right, depth + 1), `${pad}{/if}`].join("\n")
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === "map") {
      const [fn] = node.arguments
      if (fn && ts.isArrowFunction(fn) && !ts.isBlock(fn.body) && jsx(unparen(fn.body))) {
        const child = unparen(fn.body)
        const key = jsxAttribute(child, "key")?.initializer
        const keyExpr = key && (ts.isJsxExpression(key) ? expression(key.expression) : JSON.stringify(key.text))
        const params = fn.parameters.map(raw).join(", ")
        return [
          `${pad}{#each ${expression(node.expression.expression)} as ${params}${keyExpr ? ` (${keyExpr})` : ""}}`,
          render(child, depth + 1),
          `${pad}{/each}`,
        ].join("\n")
      }
    }
    if (ts.isArrowFunction(node)) return renderChildrenSnippet(node, depth)
    if (emptyChild(node)) return ""
    if (!jsx(node)) return `${pad}{${expression(node)}}`

    const open = openingOf(node)
    const tag = raw(open.tagName)
    const props = []
    const snippets = []
    for (const attr of open.attributes.properties) {
      if (ts.isJsxSpreadAttribute(attr)) {
        props.push(`{...${expression(attr.expression)}}`)
        continue
      }
      const original = raw(attr.name)
      if (original === "key") continue
      const value = attr.initializer
      if (original === "children" && value && ts.isJsxExpression(value) && ts.isArrowFunction(unparen(value.expression))) {
        snippets.push(renderChildrenSnippet(unparen(value.expression), depth + 1))
        continue
      }
      if (original === "render" && value && ts.isJsxExpression(value) && jsx(unparen(value.expression))) {
        const renderElement = unparen(value.expression)
        const renderAttrs = openingOf(renderElement).attributes
        if (ts.isJsxFragment(renderElement) || renderAttrs.properties.length || childrenOf(renderElement).length) {
          throw new Error("render prop with custom content or props needs a hand port")
        }
        const replacement = raw(openingOf(renderElement).tagName)
        snippets.push(
          `${indent(depth + 1)}{#snippet render({ props, children, state })}\n` +
          `${indent(depth + 2)}<${replacement} {...props}>{@render children?.(state)}</${replacement}>\n` +
          `${indent(depth + 1)}{/snippet}`,
        )
        continue
      }
      const name = htmlNames[original] ?? (domEvent.test(original)
        ? original === "onDoubleClick" ? "ondblclick" : original.toLowerCase()
        : svgName.test(original) ? original.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`) : original)
      if (!value) props.push(name)
      else if (ts.isStringLiteral(value)) props.push(`${name}="${escape(value.text).replaceAll('"', "&quot;")}"`)
      else props.push(`${name}={${expression(value.expression)}}`)
    }
    const start = pad + "<" + [tag, ...props].join(" ")
    if (voidTag.test(tag)) return `${start} />`
    const children = childrenOf(node)
    // React's styled AccordionPanel wraps each run of text as one paragraph so it can cascade.
    // Svelte snippets are opaque to their recipient, so the example supplies those elements.
    const paragraphs = tag === "AccordionPanel"
    const inline = children.every((child) => ts.isJsxText(child) ||
      (ts.isJsxExpression(child) && child.expression && !contains(child.expression, jsx) && !ts.isArrowFunction(child.expression)))
    if (!paragraphs && !snippets.length && inline) {
      const content = children.map((child) => {
        if (ts.isJsxText(child)) return escape(text(child))
        if (emptyChild(unparen(child.expression))) return ""
        return `{${expression(child.expression)}}`
      }).join("")
      if (content.trim()) return `${start}>${content}</${tag}>`
    }
    const body = [renderNodes(children, depth + 1, paragraphs), ...snippets].filter(Boolean).join("\n")
    if (body) return `${start}>\n${body}\n${pad}</${tag}>`
    return /^[A-Z]/.test(tag) ? `${start} />` : `${start}></${tag}>`
  }

  try {
    const imports = []
    const declarations = []
    const state = new Set()
    let markup
    for (const statement of sf.statements) {
      if (ts.isImportDeclaration(statement)) {
        const module = statement.moduleSpecifier.text
        if (module !== "react") imports.push(renameImport(raw(statement), module))
      } else if (ts.isFunctionDeclaration(statement) && statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) {
        if (statement.parameters.length || !statement.body) throw new Error("default example requires props")
        for (const item of statement.body.statements) {
          if (ts.isReturnStatement(item)) {
            markup = render(item.expression, 0)
            continue
          }
          const declaration = ts.isVariableStatement(item) && item.declarationList.declarations[0]
          const initializer = declaration && declaration.initializer
          const call = initializer && ts.isCallExpression(initializer) ? initializer : null
          const callee = call && raw(call.expression).replace(/^React\./, "")
          if (callee === "useState" && declaration && ts.isArrayBindingPattern(declaration.name)) {
            const [name, setter] = declaration.name.elements.map(raw)
            const type = call.typeArguments?.map(raw).join(", ")
            const [initial] = call.arguments
            let value = initial ? expression(initial) : ""
            if (initial && (ts.isArrowFunction(initial) || ts.isFunctionExpression(initial))) value = `(${value})()`
            // React replaces arrays and objects as values. Keep them unproxied when forwarded as a prop.
            const rawState = initial && (ts.isArrayLiteralExpression(initial) || ts.isObjectLiteralExpression(initial))
            const rune = rawState ? "$state.raw" : "$state"
            declarations.push(`let ${name} = ${rune}${type ? `<${type}>` : ""}(${value})`)
            if (setter) declarations.push(
              `function ${setter}(next: typeof ${name} | ((previous: typeof ${name}) => typeof ${name})) {\n` +
              `  ${name} = typeof next === "function" ? next(${name}) : next\n}`,
            )
            state.add(name)
          } else if (callee && /^use[A-Z]/.test(callee)) {
            throw new Error(`React hook ${callee} needs a hand port`)
          } else if (initializer && ts.isIdentifier(declaration.name) &&
            !ts.isArrowFunction(initializer) && !ts.isFunctionExpression(initializer) &&
            contains(initializer, (n) => ts.isIdentifier(n) && state.has(n.text))) {
            const name = declaration.name.text
            declarations.push(`let ${name}${declaration.type ? `: ${raw(declaration.type)}` : ""} = $derived(${expression(initializer)})`)
            state.add(name)
          } else {
            declarations.push(expression(item))
          }
        }
      } else if (ts.isExportAssignment(statement)) {
        throw new Error("default export is not a function declaration")
      } else {
        declarations.push(expression(statement))
      }
    }
    if (markup === undefined) throw new Error("no returned JSX from the default example")
    const script = [lead, imports.join("\n"), declarations.join("\n\n")].filter(Boolean).join("\n\n")
    return { svelte: `<script lang="ts">\n${script}\n</script>\n\n${markup}\n`, todo: [] }
  } catch (error) {
    return { svelte: null, todo: [error.message] }
  }
}
