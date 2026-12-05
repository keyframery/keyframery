// Emits public/llms-full.txt at build time so the multi-megabyte full-docs bundle is served from
// Vercel's static CDN asset layer (0 ISR reads, 0 Runtime Cache reads, 0 Fast Origin Transfer).
import fs from "node:fs"
import path from "node:path"

import { renderDocMarkdown } from "../site/lib/doc-markdown.ts"

const root = path.resolve(import.meta.dirname, "..")
const dest = path.join(root, "public/llms-full.txt")

function parseMdx(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (!match) return { data: {}, body: raw }
  const data = {}
  const lines = match[1].split(/\r?\n/)
  const scalar = (s) => {
    const t = s.trim()
    if (t.startsWith('"') && t.endsWith('"')) {
      try { return JSON.parse(t) } catch { return t.slice(1, -1) }
    }
    if (t.startsWith("'") && t.endsWith("'")) return t.slice(1, -1).replaceAll("''", "'")
    return t
  }
  for (let i = 0; i < lines.length; ) {
    const m = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i])
    if (!m) { i++; continue }
    const [, key, rest] = m
    if (rest.trim()) { data[key] = scalar(rest); i++; continue }
    const arr = []
    i++
    while (i < lines.length && (/^\s+/.test(lines[i]) || !lines[i].trim())) {
      const l = lines[i]
      if (!l.trim()) { i++; continue }
      const item = /^\s+-\s+([A-Za-z0-9_-]+):\s*(.*)$/.exec(l)
      if (item) {
        const obj = { [item[1]]: scalar(item[2]) }
        i++
        while (i < lines.length && /^\s{4,}([A-Za-z0-9_-]+):\s*(.*)$/.test(lines[i])) {
          const sub = /^\s{4,}([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i])
          obj[sub[1]] = scalar(sub[2])
          i++
        }
        arr.push(obj)
      } else {
        i++
      }
    }
    data[key] = arr
  }
  return { data, body: match[2] }
}

function walkMdx(dir, prefix = []) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkMdx(full, [...prefix, entry.name]))
    else if (entry.name.endsWith(".mdx") || entry.name.endsWith(".md")) {
      const stem = entry.name.replace(/\.mdx?$/, "")
      const slugs = stem === "index" ? prefix : [...prefix, stem]
      const { data, body } = parseMdx(fs.readFileSync(full, "utf8"))
      out.push({ slugs, url: slugs.length ? `/docs/${slugs.join("/")}` : "/docs", data, body })
    }
  }
  return out
}

/* Sidebar order, read from the meta.json files the same way Fumadocs builds the page tree: "---x---" is a
   separator, "...folder" inlines a folder's pages, "..." is every page not listed yet (A-Z), a folder name puts the
   folder's index page first and then its own pages. Pages no meta.json reaches go last, as the old route did. */
function sidebarOrder(dir, prefix = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  const names = entries
    .map((e) => (e.isDirectory() ? e.name : e.name.replace(/\.mdx?$/, "")))
    .filter((n, i) => entries[i].isDirectory() || /\.mdx?$/.test(entries[i].name))
    .sort((a, b) => a.localeCompare(b))
  const isDir = (n) => entries.some((e) => e.isDirectory() && e.name === n)
  const metaPath = path.join(dir, "meta.json")
  const listed = fs.existsSync(metaPath) ? (JSON.parse(fs.readFileSync(metaPath, "utf8")).pages ?? ["..."]) : ["index", "..."]
  const out = []
  const seen = new Set()
  const add = (name) => {
    if (seen.has(name) || !names.includes(name)) return
    seen.add(name)
    if (!isDir(name)) out.push(name === "index" ? prefix : [...prefix, name])
    else out.push(...sidebarOrder(path.join(dir, name), [...prefix, name]))
  }
  if (!listed.includes("index")) add("index")
  for (const item of listed) {
    if (/^---.*---$/.test(item)) continue
    if (item === "...") names.forEach(add)
    else if (item.startsWith("...")) {
      const name = item.slice(3)
      if (seen.has(name) || !isDir(name)) continue
      seen.add(name)
      out.push(...sidebarOrder(path.join(dir, name), [...prefix, name]))
    } else add(item)
  }
  return out
}

const rank = new Map(sidebarOrder(path.join(root, "content/docs")).map((slugs, i) => [slugs.join("/"), i]))
const byRank = (a, b) => (rank.get(a.slugs.join("/")) ?? Infinity) - (rank.get(b.slugs.join("/")) ?? Infinity)

const docs = walkMdx(path.join(root, "content/docs")).sort(byRank).map((page) =>
  renderDocMarkdown({
    title: page.data.heading || page.data.title || page.slugs.at(-1) || "Docs",
    url: page.url,
    description: page.data.description,
    body: page.body,
    faq: Array.isArray(page.data.faq) ? page.data.faq : undefined,
  }),
)

const content = docs.join("\n\n")
if (!fs.existsSync(dest) || fs.readFileSync(dest, "utf8") !== content) fs.writeFileSync(dest, content)
console.log(`llms-full: ${docs.length} pages (${Math.round(Buffer.byteLength(content) / 1024)} KB) -> public/llms-full.txt`)
