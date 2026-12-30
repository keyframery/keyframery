// Generate editable native element calls from the same portable JSX as the other
// frameworks. Dynamic text stays text, including user input and pasted URLs.
import { readFileSync } from "node:fs"
import ts from "typescript"

export const sceneRenderer = readFileSync(new URL("./scene-web.ts", import.meta.url), "utf8")

export function webScene(tree, root, attrName) {
  const raw = node => node.getText(tree)
  const unwrap = node => ts.isParenthesizedExpression(node) ? unwrap(node.expression) : node
  const definition = tree.statements.find(ts.isVariableStatement).declarationList.declarations[0].initializer
  const [primitive, parts] = definition.arguments
  const tags = new Map(parts.properties.map(prop => [prop.name.text, prop.initializer.text]))
  const tag = root.openingElement.attributes.properties.find(attr => attr.name.text === "className").initializer.text
  const slot = root.children.find(ts.isJsxExpression).expression
  const setup = tree.statements.filter(ts.isImportDeclaration).map(raw).join("\n")
    .replace('import { createParts } from "@ui-sdk/react/primitive"', 'import { createParts } from "@ui-sdk/web"\nimport type { StateOf } from "@ui-sdk/core"\nimport { scene, element } from "./view"')
  let list = 0

  function render(node, depth) {
    node = unwrap(node)
    const pad = "  ".repeat(depth)
    if (ts.isJsxText(node)) {
      const text = node.getFullText(tree).replace(/^\s*\n\s*|\s*\n\s*$/g, "")
      return text ? JSON.stringify(text) : ""
    }
    if (ts.isJsxExpression(node)) {
      if (!node.expression) return ""
      const value = unwrap(node.expression)
      if (!ts.isCallExpression(value) || value.expression.name?.text !== "map") return raw(value)
      const [fn] = value.arguments
      const args = fn.parameters.map(raw).join(", ")
      return `...${raw(value.expression.expression)}.map((${args}) =>\n${pad}  ${render(fn.body, depth + 1)}\n${pad})`
    }
    const open = ts.isJsxElement(node) ? node.openingElement : node
    const name = raw(open.tagName)
    const part = name[0].toLowerCase() + name.slice(1)
    const native = /^[A-Z]/.test(name) && tags.get(part)
    if (!native && /^[A-Z]/.test(name)) throw new Error(`${tree.fileName}: missing SDK slot ${name}`)
    const props = native ? [`part: "${part}"`] : []
    for (const attr of open.attributes.properties) {
      const key = attrName(raw(attr.name))
      const init = attr.initializer
      const value = !init ? "true" : ts.isStringLiteral(init) ? raw(init) : raw(init.expression)
      // A parent can have two lists whose keys overlap, e.g. map houses and trees.
      props.push(key === "key" ? `key: "${++list}:" + ${value}` : `"${key}": ${value}`)
    }
    const children = node.children?.map(child => render(child, depth + 1)).filter(Boolean)
    const content = children?.length ? ",\n" + children.map(child => pad + "  " + child).join(",\n") + "\n" + pad : ""
    return `element("${native || name}", { ${props.join(", ")} }${content})`
  }

  return `${setup}

const tag = "${tag}"
const render = scene<StateOf<typeof ${raw(primitive)}, "root">>((${raw(slot.parameters[0])}) =>
  ${render(slot.body, 1)}
)

if (typeof customElements !== "undefined" && !customElements.get(tag)) {
  createParts(${raw(primitive)}, { root: { tag, display: "block", render } })
}

export default tag
`
}
