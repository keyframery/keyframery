import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import { webExample, webTag } from "../frameworks/web-examples.mjs"
import { templatePrompt, templates } from "../../site/lib/templates.ts"
import { agentPrompt } from "../../site/lib/agent.ts"
import { webPreviewCode } from "../../site/lib/preview-code.ts"

const read = file => fs.readFileSync(file, "utf8")
const { entries } = JSON.parse(read("site/lib/catalog.generated.json"))

test("every catalog example loads its installed module through HTML", () => {
  for (const { slug } of entries) {
    const dir = fs.existsSync(`src/examples/${slug}/usage.tsx`) ? `src/examples/${slug}` : `frameworks/bench/examples/react/${slug}`
    const files = fs.readdirSync(dir).filter(file => file.endsWith(".tsx"))
    assert.ok(files.includes("usage.tsx"), slug)
    for (const file of files) {
      const { code, dynamic } = webExample(slug, file, read(dir + "/" + file))
      const context = dir + "/" + file
      assert.ok(code.includes(`/src/components/keyframery/${slug}.js`), context)
      assert.ok(code.includes("<kf-"), context)
      assert.doesNotMatch(code, /className=|<\w+[A-Z]\w*\s|from ["']react["']/, context)
      if (dynamic) assert.ok(code.includes(`example="${file.slice(0, -4)}"`), context)
    }
  }
})

test("compound markup, typed data and escaped preview values stay editable", () => {
  assert.equal(webTag("OTPInputSlot"), "kf-otp-input-slot")
  const usage = slug => webExample(slug, "usage.tsx", read(`src/examples/${slug}/usage.tsx`)).code
  assert.match(usage("tabs"), /<kf-tabs-tab value="account">Account<\/kf-tabs-tab>/)
  assert.ok(usage("avatar").includes('src="https://keyframery.com/demo/face-1.jpg"'))
  assert.match(usage("event-calendar"), /"defaultEvents": \[/)
  const example = webPreviewCode("button", { label: "</script><button>" }, 1.25)
  assert.equal(example.match(/<\/script>/g).length, 1)
  assert.ok(example.includes("--kf-speed: 1.25"))
  assert.ok(example.includes("\\u003c/script>"))
})

test("Web Components guide, template installs and saved framework choice agree", () => {
  const guide = read("content/docs/installation/web.mdx")
  assert.ok(JSON.parse(read("content/docs/installation/meta.json")).pages.includes("web"))
  assert.match(guide, /npx keyframery add tabs --web/)
  assert.match(agentPrompt(undefined, "web-components"), /--web/)
  for (const { slug } of templates) {
    const docs = read(`content/docs/templates/${slug}.mdx`)
    const command = `npx keyframery add ${slug} --web`
    assert.ok(docs.includes(command), slug)
    assert.ok(docs.includes("<kf-" + slug), slug)
    assert.ok(templatePrompt(slug, undefined, "web-components").includes(command), slug)
  }
})
