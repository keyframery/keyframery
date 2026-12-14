/* Exercise installed Solid source with the real SDK, including both animation engines.
   Run node scripts/frameworks/solid-ai-interactions.mjs after building the Solid registry. */
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { createRequire } from "node:module"
import { chromium } from "playwright-core"
import { installSolid } from "../../packages/labs/bin/solid.mjs"

const root = path.resolve(import.meta.dirname, "../..")
const app = path.join(root, "frameworks/test/solid")
const require = createRequire(path.join(app, "package.json"))
const { build } = await import(require.resolve("vite"))
const registry = path.resolve(process.argv[2] || path.join(root, "public/r/solid"))
const fixture = `
import { render } from "@solidjs/web"
import { createSignal } from "solid-js"
import { AgentPointer, createAgentPointer } from "./agent-pointer"
import { Approval } from "./approval"
import { Attachment, AttachmentContent, AttachmentTitle } from "./attachment"
import { Message, MessageHeader, MessageContent } from "./message"
import { MessageScroller, MessageScrollerViewport, MessageScrollerContent, MessageScrollerItem } from "./message-scroller"
import { Bubble, BubbleContent } from "./bubble"
import { CodeBlock, CodeBlockContent } from "./code-block"
import { DiffViewer, DiffViewerContent, DiffViewerViewSwitch } from "./diff-viewer"
import { Markdown } from "./markdown"
import { PromptComposer } from "./prompt-composer"
import { Questionnaire, QuestionnaireActions, QuestionnaireChoice, QuestionnaireChoices, QuestionnaireItem, QuestionnaireItems, QuestionnaireSubmit, QuestionnaireTitle } from "./questionnaire"
import { Reasoning, ReasoningContent, ReasoningTrigger } from "./reasoning"
import { ToolCall } from "./tool-call"
import { Trace, TraceLine, TraceTitle, TraceCollapsible, TraceCollapsibleTrigger, TraceCollapsibleContent } from "./trace"

function App() {
  const [body, setBody] = createSignal("**Hello**")
  const pointer = createAgentPointer()
  return <>
    <AgentPointer controller={pointer} />
    <MessageScroller>
      <MessageScrollerViewport>
        <MessageScrollerContent>
          <MessageScrollerItem value="start">
            <Message>
              <MessageHeader>Alice</MessageHeader>
              <MessageContent><Bubble><BubbleContent>Welcome</BubbleContent></Bubble></MessageContent>
            </Message>
          </MessageScrollerItem>
        </MessageScrollerContent>
      </MessageScrollerViewport>
    </MessageScroller>
    <Attachment><AttachmentContent><AttachmentTitle>report.pdf</AttachmentTitle></AttachmentContent></Attachment>
    <CodeBlock code="const first = 1" language="ts"><CodeBlockContent /></CodeBlock>
    <DiffViewer before="before" after="after"><DiffViewerViewSwitch /><DiffViewerContent /></DiffViewer>
    <button onClick={() => setBody("**Updated**")}>Stream</button>
    <Markdown streaming>{body()}</Markdown>
    <Reasoning><ReasoningTrigger /><ReasoningContent>Thinking through **ideas**</ReasoningContent></Reasoning>
    <ToolCall name="search" input={{ query: "Solid" }} output="Result" />
    <Trace>
      <TraceCollapsible>
        <TraceCollapsibleTrigger><TraceLine status="done"><TraceTitle>Ran tests</TraceTitle></TraceLine></TraceCollapsibleTrigger>
        <TraceCollapsibleContent>All passed</TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
    <Approval title="Continue?" askReason onDeny={reason => window.denied = reason} />
    <Questionnaire items={[{ name: "item", choices: ["one", "two"] }]} onSubmit={event => event.preventDefault()} onComplete={answers => window.answer = answers.item}>
      <QuestionnaireItems>
        <QuestionnaireItem name="item">
          <QuestionnaireTitle>Pick an option</QuestionnaireTitle>
          <QuestionnaireChoices>
            <QuestionnaireChoice value="one">One</QuestionnaireChoice>
            <QuestionnaireChoice value="two">Two</QuestionnaireChoice>
          </QuestionnaireChoices>
        </QuestionnaireItem>
      </QuestionnaireItems>
      <QuestionnaireActions><QuestionnaireSubmit /></QuestionnaireActions>
    </Questionnaire>
    <PromptComposer onSubmit={({ text, attachments }) => window.sent = { text, files: attachments.map(file => file.name) }} />
  </>
}
render(() => <App />, document.body)
`

async function install(dir, suffix) {
  const original = process.cwd()
  try {
    process.chdir(dir)
    fs.copyFileSync(path.join(app, "package.json"), "package.json")
    const slugs = [...fixture.matchAll(/from "\.\/([a-z-]+)"/g)].map(match => match[1])
    assert.equal(slugs.length, 14)
    const flags = suffix ? ["--motion"] : []
    await installSolid([...slugs, "--solid", "--no-install", ...flags], name =>
      JSON.parse(fs.readFileSync(path.join(registry, path.basename(name) + ".json"), "utf8")),
    )
  } finally {
    process.chdir(original)
  }
  const entry = path.join(dir, "src/components/keyframery/check.tsx")
  fs.writeFileSync(entry, fixture)
  return entry
}

async function exercise(page, suffix) {
  const errors = []
  page.on("pageerror", error => { errors.push(error.message); console.error(error) })
  page.setDefaultTimeout(4000)
  const dir = fs.mkdtempSync(path.join(app, "ai-check-"))
  try {
    const entry = await install(dir, suffix)
    const [result] = await build({
      root: app,
      configFile: path.join(app, "vite.config.ts"),
      define: { "process.env.NODE_ENV": JSON.stringify("production") },

      logLevel: "error",
      build: { write: false, lib: { entry, formats: ["iife"], name: "Check" } },
    })
    await page.addScriptTag({ content: result.output[0].code })
    await page.locator("[data-slot=message-scroller-item][data-history]").waitFor()
    for (const slot of ["bubble", "reasoning", "trace", "tool-call"]) {
      const part = page.locator(slot === "bubble" ? "[data-slot=bubble]" : `[data-slot=${slot}] [data-slot=collapsible-trigger]`)
      assert.equal(await part.getAttribute("data-kf-engine"), suffix ? "motion" : null, slot)
    }
    for (const value of ["Welcome", "report.pdf", "const first = 1", "before", "after"]) {
      assert.ok((await page.locator("body").innerText()).includes(value), value)
    }
    await page.getByText("Split", { exact: true }).click()
    await page.locator('[data-slot=diff-viewer-body][data-view="split"] [data-slot=diff-viewer-cell]').first().waitFor()
    await page.getByText("Stream", { exact: true }).click()
    await page.getByText("Updated", { exact: true }).waitFor()
    for (const [slot, text] of [["reasoning", "ideas"], ["tool-call", "Result"], ["trace", "All passed"]]) {
      await page.locator(`[data-slot=${slot}] [data-slot=collapsible-trigger]`).click()
      await page.getByText(text, { exact: true }).waitFor()
    }
    await page.locator("[data-action=deny]").click()
    const reason = page.getByLabel("Why not? (optional)")
    await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Why not? (optional)")
    await reason.fill("Wrong account")
    await reason.press("Control+Enter")
    await page.waitForFunction(() => window.denied === "Wrong account")
    await page.getByText("One", { exact: true }).click()
    await page.getByText("Submit", { exact: true }).click()
    await page.waitForFunction(() => window.answer === "one")
    await page.locator('input[type="file"]').setInputFiles({ name: "sample.txt", mimeType: "text/plain", buffer: Buffer.from("hello") })
    await page.getByText("sample.txt", { exact: true }).waitFor()
    const field = page.locator("[data-slot=prompt-composer] textarea")
    await field.fill("Hello world")
    await field.press("Enter")
    await page.waitForFunction(() => window.sent)
    assert.deepEqual(await page.evaluate(() => window.sent), { text: "Hello world", files: ["sample.txt"] })
    assert.equal(await field.inputValue(), "")
    assert.deepEqual(errors, [])
    console.log(`Solid AI ${suffix ? "Motion" : "CSS"}: 14 installed components and interaction checks passed`)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
    await page.close()
  }
}

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" })
try {
  for (const suffix of ["", "-motion"]) await exercise(await browser.newPage(), suffix)
} finally {
  await browser.close()
}
