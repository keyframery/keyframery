import ts from "typescript"

export function webTag(name) {
  return "kf-" + name.replace(/([a-z\d])([A-Z])/g, "$1-$2").replace(/([A-Z])([A-Z][a-z])/g, "$1-$2").toLowerCase()
}

// Copied examples run on the consumer's origin, away from our demo assets.
export function hostedAssets(source) {
  return source.replace(/(["'`])\/demo\//g, "$1https://keyframery.com/demo/")
}

// Prefer editable HTML. Examples with logic, render functions or data models
// load their original implementation on demand through the example attribute.
export function webExample(slug, file, source) {
  const sf = ts.createSourceFile(file, hostedAssets(source), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const allowed = new Set()
  const constants = new Map()
  const props = {}
  // Keep data editable without evaluating source code during the build.
  function literal(n) {
    if (ts.isSatisfiesExpression(n) || ts.isAsExpression(n)) return literal(n.expression)
    if (ts.isStringLiteralLike(n)) return n.text
    if (ts.isNumericLiteral(n)) return Number(n.text)
    if (n.kind === ts.SyntaxKind.TrueKeyword || n.kind === ts.SyntaxKind.FalseKeyword) return n.kind === ts.SyntaxKind.TrueKeyword
    if (ts.isIdentifier(n)) return constants.get(n.text)
    if (ts.isArrayLiteralExpression(n)) {
      const items = n.elements.map(literal)
      if (!items.includes(undefined)) return items
    }
    if (ts.isObjectLiteralExpression(n)) {
      const entries = []
      for (const field of n.properties) {
        if (!ts.isPropertyAssignment(field) || !field.name.text) return
        const value = literal(field.initializer)
        if (value === undefined) return
        entries.push([field.name.text, value])
      }
      return Object.fromEntries(entries)
    }
  }
  for (const stmt of sf.statements) {
    if (ts.isVariableStatement(stmt) && stmt.declarationList.flags & ts.NodeFlags.Const) {
      for (const decl of stmt.declarationList.declarations) {
        if (decl.initializer) constants.set(decl.name.getText(sf), literal(decl.initializer))
      }
    }
    if (!ts.isImportDeclaration(stmt) || stmt.moduleSpecifier.text !== "@/components/ui/" + slug) continue
    for (const binding of stmt.importClause.namedBindings.elements) allowed.add(binding.name.text)
  }
  const fn = sf.statements.find(n => ts.isFunctionDeclaration(n) && n.modifiers?.some(m => m.kind === ts.SyntaxKind.DefaultKeyword))
  let body = fn?.body?.statements.find(ts.isReturnStatement)?.expression
  while (body && ts.isParenthesizedExpression(body)) body = body.expression
  let dynamic = !body
  function markup(n) {
    if (ts.isJsxText(n)) return n.getFullText(sf)
    if (ts.isJsxExpression(n) && n.expression && ts.isStringLiteralLike(n.expression)) {
      return n.expression.text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    }
    if (!ts.isJsxElement(n) && !ts.isJsxSelfClosingElement(n)) {
      dynamic = true
      return ""
    }
    const open = ts.isJsxElement(n) ? n.openingElement : n
    const name = open.tagName.getText(sf)
    if (!allowed.has(name) && !/^[a-z]+$/.test(name)) dynamic = true
    const tag = allowed.has(name) ? webTag(name) : name
    const attrs = []
    for (const a of open.attributes.properties) {
      if (!ts.isJsxAttribute(a)) { dynamic = true; continue }
      const key = a.name.getText(sf).replace(/^className$/, "class").replace(/^htmlFor$/, "for").replace(/[A-Z]/g, l => "-" + l.toLowerCase())
      if (!a.initializer) attrs.push(key)
      else if (ts.isStringLiteral(a.initializer)) attrs.push(key + '="' + a.initializer.text.replaceAll('"', "&quot;") + '"')
      else if (a.initializer.expression && ts.isNumericLiteral(a.initializer.expression)) attrs.push(key + '="' + a.initializer.expression.text + '"')
      else {
        const value = a.initializer.expression && literal(a.initializer.expression)
        if (value === undefined) dynamic = true
        else if (typeof value === "string" || typeof value === "boolean") {
          attrs.push(key + '="' + String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("\n", "&#10;") + '"')
        } else if (n === body && tag === "kf-" + slug) props[a.name.getText(sf)] = value
        else dynamic = true
      }
    }
    const start = "<" + [tag, ...attrs].join(" ") + ">"
    if (["br", "hr", "input", "img"].includes(tag)) return start
    const children = ts.isJsxElement(n) ? n.children.map(markup).join("") : ""
    return start + children + "</" + tag + ">"
  }
  const html = body ? markup(body) : ""
  const example = file.replace(/\.tsx$/, "")
  const element = dynamic ? `<kf-${slug} example="${example}"></kf-${slug}>` : html.replace(/^    /gm, "")
  const entry = `/src/components/keyframery/${slug}.js`
  if (!dynamic && Object.keys(props).length) {
    const data = JSON.stringify(props, null, 2).replaceAll("<", "\\u003c").replaceAll("\n", "\n  ")
    return { dynamic, element, code: `${element}
<script type="module">
  import "${entry}"
  document.querySelector("kf-${slug}").props = ${data}
</script>` }
  }
  return { dynamic, element, code: `<script type="module" src="${entry}"></script>\n${element}` }
}
