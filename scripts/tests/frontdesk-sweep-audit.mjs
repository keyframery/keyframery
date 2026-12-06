// Classify the browser inventory. Pass the raw JSON path and, for a baseline, the snapshot root.
import fs from "node:fs"
import path from "node:path"
import ts from "typescript"

const input = process.argv[2]
const snapshot = process.argv[3] ?? process.cwd()
const app = "src/templates/frontdesk"
if (!input) throw new Error("Pass the raw JSON path from frontdesk-sweep.mjs")
const original = JSON.parse(fs.readFileSync(input, "utf8"))
const normalize = (text) => text.replace(/\s+/g, " ").trim()
const samples = new Map()
const modules = new Map()

function load(file) {
  if (modules.has(file)) return modules.get(file)
  const result = {}
  modules.set(file, result)
  const source = fs.readFileSync(path.join(snapshot, file), "utf8")
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  new Function("exports", "require", outputText)(result, (name) =>
    load(path.join(path.dirname(file), name + ".ts")))
  return result
}
function addSamples(subject, source) {
  if (typeof subject === "string" && subject.trim()) {
    samples.set(normalize(subject), source)
    if (/^data:text\/(?:plain|csv),/.test(subject)) {
      try {
        samples.set(normalize(decodeURIComponent(subject.slice(subject.indexOf(",") + 1))), source)
      } catch { /* A raw asset may use its own encoding. */ }
    }
    if (/<\w[^>]*>/.test(subject)) {
      samples.set(normalize(subject.replace(/<[^>]+>/g, " ")), source)
      for (const fragment of subject.split(/<[^>]+>/).map(normalize).filter(Boolean)) samples.set(fragment, source)
    }
  } else if (subject && typeof subject === "object") {
    for (const value of Object.values(subject)) addSamples(value, source)
  }
}
// The dimensions in analytics are interface categories. Record bodies, names and titles are sample data.
for (const name of ["apps", "billing", "content", "crm", "shared", "support", "workspace"]) {
  const source = `${app}/data/${name}.ts`
  addSamples(load(source), source)
}

function allSources(dir) {
  return fs.readdirSync(path.join(dir.startsWith(app) ? snapshot : process.cwd(), dir), { withFileTypes: true }).flatMap((entry) => {
    const name = path.join(dir, entry.name)
    if (entry.isDirectory()) return allSources(name)
    return /\.tsx?$/.test(entry.name) ? [name] : []
  })
}
const sourceTexts = new Map()
const literals = new Map()
const spanish = new Set()
const arabic = new Set()
for (const file of [...allSources(app), ...allSources("src/components")]) {
  const current = path.join(file.startsWith(app) ? snapshot : process.cwd(), file)
  const text = fs.readFileSync(current, "utf8")
  sourceTexts.set(file, text)
  const parsed = ts.createSourceFile(current, text, ts.ScriptTarget.Latest, true)
  const dictionary = /(?:i18n|-strings|store-messages|seo)\.ts$/.test(file)
  function visit(node) {
    if (ts.isPropertyAssignment(node)) {
      if (ts.isObjectLiteralExpression(node.initializer) && (node.name.getText(parsed) === "es" || node.name.getText(parsed) === "ar")) {
        const target = node.name.getText(parsed) === "es" ? spanish : arabic
        for (const entry of node.initializer.properties) {
          if (ts.isPropertyAssignment(entry) && ts.isStringLiteral(entry.initializer)) target.add(normalize(entry.initializer.text))
        }
      }
      const values = ts.isArrayLiteralExpression(node.initializer) ? node.initializer.elements : []
      if (values.length === 2 && values.every(ts.isStringLiteral) && (dictionary || /[\u0620-\u065f]/.test(values[1].text))) {
        spanish.add(normalize(values[0].text))
        arabic.add(normalize(values[1].text))
      }
      if (values.length === 2 && ts.isArrayLiteralExpression(values[0])) {
        const localized = values[0].elements
        if (localized.length === 3 && localized.every(ts.isStringLiteral)) {
          spanish.add(normalize(localized[1].text))
          arabic.add(normalize(localized[2].text))
        }
      }
    }
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isJsxText(node)) {
      const text = normalize(node.text)
      if (text) {
        const files = literals.get(text) ?? new Set()
        files.add(file)
        literals.set(text, files)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(parsed)
}

const fragmentSamples = [...samples].filter(([key]) => key.length > 24)
const previewNames = new Set([
  "Jamie Morgan", "Northside Clinic", "Daniel Roy", "Dr. Ana Ruiz", "Dr. Omar Haddad", "Eli Park",
  "Grace Liu", "Hana Sato", "Lena Moreau", "Maya Brooks", "Noor Aziz", "Priya Nair", "Ruth Adler", "Tomás Vidal", "Sam Okafor", "Sweep sample deal",
])
const sdkTokens = /^(?:[A-Z]{2,4}|[A-Z]+\d+|(?:[A-Z]?[a-z]+)\/\S+|\S+@\S+|(?:https?:\/\/|\/|#|@)\S+|[^ ]+\.(?:pdf|png|jpg|csv|txt|docx|pptx|zip|xlsx)|(?:Tab|Esc|Enter|Shift|Control|Alt|Space|Chrome|Safari|Firefox|Figma|Slack|Google|Microsoft|GitHub|SSO|OIDC|SAML|OAuth|SMS|PDF|CSV|HTML|JSON|UTC|Larkspur|Keyframery|Visa|Mastercard|Amex|Apple|Outlook))(?:\b(?=\s*[·+×])|$)/
const uiPrefixes = /^(?:Actions for |Search by |Select every row|Select row |Sort by |Move (?:card|column|event) |Go to (?:date|day|page) |Previous |Next |More events|Clear |Choose date|No results|Dismiss|Close|Data points|Column options|Select all)/i
const localizedUnit = /^[\p{Number}\s\p{Cf}.,٬٫−+()-]+(?:US\$|USD|KB|MB|GB|TB)$/u
const weakTokens = /^(?:\S+\.[a-z]{2,}|[A-Z]{2,3}|[a-f0-9]{8,})$/u
const sampleMatches = new Map()
function sampleSource(text) {
  if (samples.has(text)) return samples.get(text)
  if (text.length <= 12) return
  if (!sampleMatches.has(text)) sampleMatches.set(text, fragmentSamples.find(([value]) => value.includes(text))?.[1])
  return sampleMatches.get(text)
}
function sourceOf(row) {
  const rendered = row.source.replace(/:\d+$/, "")
  const literal = [...(literals.get(row.text) ?? [])]
  if (rendered.startsWith("src/") && sourceTexts.get(rendered)?.includes(row.text)) return rendered
  if (row.pattern.startsWith("/calendar")) {
    if (/^(?:Previous period|Next period|Go to date)$/.test(row.text)) return "src/components/core/event-calendar.ts"
    if (/^(?:New event|Today|Month|Week|Day|Agenda|Calendars|All day|Calendar view|Save event|Edit event|Delete event|No events scheduled|Change start|Change end|More actions)$/.test(row.text)) return "src/components/ui/event-calendar.tsx"
  }
  if (/^\d+ (?:word|character)s?$/.test(row.text)) return "src/components/ui/rich-text-editor.tsx"
  if (/^\d+ cards?$| cards$|^Move (?:task|deal|candidate)-\d+ /.test(row.text)) return "src/components/core/kanban.ts"
  if (/^Choose date(?:,|$)|^(?:Previous|Next) month$/.test(row.text)) return "node_modules/@ui-sdk/core/dist/components/calendar/calendar-api.js"
  if (/^Select (?:#\d+ |[A-Z][a-z]+ )/.test(row.text) && row.kind === "aria-label" && !rendered.startsWith("src/")) return "src/components/ui/data-table.tsx"
  if (/^\d+ results?$/.test(row.text)) return "node_modules/@ui-sdk/core/dist/foundation/lists/listbox-search.js"
  if (/^Search by /.test(row.text)) return "src/components/core/data-table.ts"
  if (/^(?:Actions for |Select every row on this page|Clear search|Clear filters)/.test(row.text) && (row.slot?.includes("table") || !rendered.startsWith("src/"))) {
    return "src/components/ui/data-table.tsx"
  }
  if (row.pattern === "/dashboards/analytics") {
    if (/^(?:Desktop|Mobile|Tablet)[: ]/.test(row.text)) return "src/components/core/chart.ts"
    if (/^(?:Direct|Organic|Referral|Paid search|Email|Social|Other|Desktop|Mobile|Tablet|Australia|Canada|Germany|United Kingdom)$/.test(row.text)) return `${app}/data/analytics.ts`
  }
  if (literal.length === 1) return literal[0]
  if (row.kind !== "text" && row.kind !== "document title") {
    const component = literal.find((file) => file.startsWith("src/components/"))
    if (component) return component
  }
  if (rendered.startsWith("src/")) return rendered
  return literal.find((file) => file.startsWith(app)) ?? literal[0] ?? ""
}
function reasonFor(row, locale) {
  const text = row.text
  const literal = literals.has(text)
  const reason = sampleSource(text.replace(/^\s*·\s*/, ""))
  if (locale === "es" && spanish.has(text)) return "Spanish interface"
  if (/^(?:English|Español|العربية)$/.test(text)) return "language endonym"
  if (/^©\s*[\p{Number}]+\s+(?:Larkspur(?: Scheduling, Inc\.)?|Keyframery)$/u.test(text)) return "copyright and brand"
  if (/^(?:[\p{L}\p{M}.'’-]+\s+){1,3}[\p{L}\p{M}.'’-]+(?:, (?:[\p{L}\p{M}.'’-]+\s+){1,3}[\p{L}\p{M}.'’-]+)+$/u.test(text) &&
      text.split(", ").every((name) => samples.has(name))) return "sample names"
  if (locale === "ar" && arabic.has(text)) return "Arabic interface"
  if (reason && !uiPrefixes.test(text)) return "sample data"
  if (text.includes(" · ") && text.split(" · ").every((part) => samples.has(part) || localizedUnit.test(part))) return "sample record fields"
  if (previewNames.has(text) || (text.endsWith(" · Larkspur") && samples.has(text.slice(0, -" · Larkspur".length)))) return "sample preview or record title"
  if (/^\d+ [\p{L} .'-]+, [\p{L} ,.'’-]+\d{5}(?:, United States)?$/u.test(text) ||
      /^[\p{L} .'-]+, [A-Z]{2}(?:,? \d{5})?$/u.test(text)) return "sample address"
  if (/^(?:America\/New York|New York|\d{2}:\d{2}–\d{2}:\d{2} UTC|INV-\d+|larkspur-2026|larkspur\.example › blog ›)$/.test(text)) return "time zone, demo value or record identifier"
  if (localizedUnit.test(text)) return "localized number with a standard currency or unit"
  if (/^(?:Agenda|Blog|CRM|Chat|Email|Error \d{3}|Plan|Subtotal|Total)$/u.test(text) && locale === "es") return "Spanish interface"
  if (sdkTokens.test(text) && !uiPrefixes.test(text)) return "brand, identifier or shortcut"
  if (/^(?:Africa|America|Asia|Atlantic|Australia|Europe|Pacific)\/[\p{L}_ -]+$/u.test(text)) return "time-zone identifier"
  if (weakTokens.test(text)) return "brand, identifier or shortcut"
  if (/^\S+ - \S+ \(\d+(?::\d+)?\)/.test(text)) return "record time or identifier"
  if (!row.source && row.tag === "div" && /^(?:\d+ results?|\d+ rows? selected|Selection cleared)$/.test(text)) return "shared live announcement"
  if (locale === "ar" && /[\u0620-\u065f]/.test(text) && !uiPrefixes.test(text)) return "Arabic interface with a Latin token"
  if (locale === "es" && !row.locales.includes("ar") && !literal && !uiPrefixes.test(text)) return "Spanish interface with an interpolated value"
  return "review"
}

const deduplicated = new Map()
const numbers = []
for (const raw of original.rows) {
  if (raw.kind === "ASCII digits" || raw.kind === "mixed digits") {
    numbers.push(raw)
    continue
  }
  for (const locale of raw.locales) {
    if (locale !== "ar" && locale !== "es") continue
    const reason = reasonFor(raw, locale)
    const source = reason === "sample data" ? sampleSource(raw.text.replace(/^\s*·\s*/, "")) : sourceOf(raw)
    const key = JSON.stringify([raw.pattern, raw.text, reason])
    const found = deduplicated.get(key) ?? {
      route: raw.pattern, string: raw.text, reason, locales: [], sources: [], surfaces: [], attributes: [],
    }
    if (!found.locales.includes(locale)) found.locales.push(locale)
    if (source && !found.sources.includes(source)) found.sources.push(source)
    if (!found.attributes.includes(raw.kind)) found.attributes.push(raw.kind)
    for (const state of raw.states) {
      if (!found.surfaces.includes(state)) found.surfaces.push(state)
    }
    deduplicated.set(key, found)
  }
}

const all = [...deduplicated.values()]
const review = all.filter(({ reason }) => reason === "review")
const limitations = all.filter(({ reason }) => reason === "shared live announcement")
const remaining = all.filter(({ reason }) => reason !== "review" && reason !== "shared live announcement")
const prefix = input.replace(/(?:-raw|-partial[^.]*)?\.json$/, "")
fs.writeFileSync(prefix + "-review.json", JSON.stringify({ review, remaining, limitations, numbers }, null, 2) + "\n")
const clean = (text) => text.replaceAll("\t", " ")
function writeList(suffix, rows) {
  const header = "Route\tString\tSource file\tLocale\tAttribute"
  const lines = rows.map((row) => [row.route, row.string, row.sources.join(" | "), row.locales.join(", "), row.attributes.join(", ")].map(clean).join("\t"))
  fs.writeFileSync(prefix + suffix, [header, ...lines].join("\n") + "\n")
}
writeList("-review.tsv", review)
writeList("-shared-live.tsv", limitations)
console.log(`${review.length} candidates for review, ${remaining.length} data/locale entries, ${limitations.length} shared live announcements, ${numbers.length} numeric candidates`)
