import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import test from "node:test"
import ts from "typescript"
import { agentPrompt } from "../../site/lib/agent.ts"
import { templatePrompt, templates } from "../../site/lib/templates.ts"

const root = path.resolve(import.meta.dirname, "../..")
const read = (file) => fs.readFileSync(path.join(root, file), "utf8")
const { entries } = JSON.parse(read("site/lib/catalog.generated.json"))

test("each component has a standalone Solid usage example", () => {
  for (const { slug } of entries) {
    const code = read(`frameworks/bench/examples/solid/${slug}/usage.tsx`)
    const file = ts.createSourceFile("usage.tsx", code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
    assert.equal(file.parseDiagnostics.length, 0, slug)
    assert.ok(code.includes(`@/components/keyframery/${slug}"`), slug)
    assert.doesNotMatch(code, /\bReact\.|from ["'](?:react|@ui-sdk\/react|lucide-react|@\/demos\/)|className=/, slug)
  }
})

test("the Solid guide, agent setup and template installs agree", () => {
  const guide = read("content/docs/installation/solid.mdx")
  assert.ok(JSON.parse(read("content/docs/installation/meta.json")).pages.includes("solid"))
  const tabs = "npx shadcn@latest add https://keyframery.com/r/solid/tabs.json"
  assert.ok(guide.includes(tabs))
  assert.ok(guide.includes("npx keyframery add tabs --solid"))
  assert.ok(guide.includes("https://keyframery.com/r/solid/tabs-motion.json"))
  assert.match(guide, /@import "\.\/components\/keyframery\/keyframery\.css"/)
  const prompt = agentPrompt(undefined, "solid")
  assert.ok(prompt.includes(tabs))
  assert.doesNotMatch(prompt, /@ui-sdk\/react/)
  for (const { slug } of templates) {
    const command = `npx shadcn@latest add https://keyframery.com/r/solid/${slug}.json`
    assert.ok(read(`content/docs/templates/${slug}.mdx`).includes(command), slug)
    assert.ok(templatePrompt(slug, undefined, "solid").includes(command), slug)
    assert.ok(templatePrompt(slug).includes(`@keyframery/${slug}`), slug)
  }
})
