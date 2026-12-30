import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import test from "node:test"
import { add, installerArgs } from "../../packages/labs/bin/add.mjs"
import { installSolid } from "../../packages/labs/bin/solid.mjs"
import { installWeb } from "../../packages/labs/bin/web.mjs"

for (const [framework, cli, directory] of [
  ["react", "shadcn", ""],
  ["vue", "shadcn-vue", "vue/"],
  ["svelte", "shadcn-svelte", "svelte/"],
]) {
  test(`Keyframery routes ${framework} CSS and Motion to its own registry`, () => {
    const flag = "--" + framework
    const base = "https://keyframery.com/r/" + directory
    assert.equal(installerArgs(["preset-k4Xa52", flag])[3], base + "preset-k4Xa52.json")
    assert.equal(installerArgs(["preset-k4Xa52", flag, "--motion"])[3], base + "preset-k4Xa52-motion.json")
    assert.deepEqual(installerArgs(["tabs", flag]), ["--yes", cli + "@latest", "add", base + "tabs.json"])
    assert.deepEqual(installerArgs([flag, "event-calendar", "tabs-motion", "--motion", "--overwrite"]), [
      "--yes", cli + "@latest", "add", base + "event-calendar-motion.json", base + "tabs-motion.json", "--overwrite",
    ])
  })
}

test("the CLI rejects ambiguous frameworks, external URLs and shell arguments", () => {
  for (const args of [["tabs"], ["--react"], ["tabs", "--react", "--vue"], ["--vue", "--unknown", "tabs"],
    ["--react", "https://example.com/a.json"], ["--vue", "../tabs"], ["--svelte", "tabs&calc"],
    ["--vue", "preset-k4Xa52/../tabs"], ["--svelte", "preset-k4Xa52&calc"], ["--react", "Tabs"]]) {
    assert.throws(() => installerArgs(args), /Usage/)
  }
})

const prefix = "src/components/keyframery/"
const item = (name, file, content = name) => ({
  name, dependencies: [], registryDependencies: [],
  files: file ? [{ target: prefix + file, content }] : [],
})

function workspace(t) {
  const cwd = process.cwd()
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "keyframery-cli-"))
  process.chdir(dir)
  t.after(() => {
    process.chdir(cwd)
    fs.rmSync(dir, { recursive: true, force: true })
  })
}

test("Solid still requires Solid 2 and rejects JS bundles and edited files", async t => {
  workspace(t)
  const install = (...args) => installSolid(["tabs", "--solid", ...args], name =>
    item(name.slice(6), "tabs.tsx"))
  await assert.rejects(install(), /Solid 2 project/)
  fs.writeFileSync("package.json", "{}")
  await assert.rejects(install(), /Install Solid 2/)
  fs.writeFileSync("package.json", JSON.stringify({ dependencies: { "solid-js": "^2.0.0", "@solidjs/web": "^2.0.0" } }))
  await assert.rejects(installSolid(["tabs", "--solid"], () => item("tabs", "tabs.js")), /Invalid Solid registry target/)
  await install()
  fs.appendFileSync(prefix + "tabs.tsx", "// local")
  await assert.rejects(install("--motion"), /Local changes/)
  await install("--motion", "--overwrite")
  assert.equal(fs.readFileSync(prefix + "tabs.tsx", "utf8"), "tabs-motion")
})

const web = "https://keyframery.com/r/web/"

test("the Web Components CLI installs browser modules, shared chunks and a preset without a package.json", async t => {
  workspace(t)
  const modules = {
    "all-motion": { ...item("all-motion"), registryDependencies: [web + "tabs-motion.json"] },
    "tabs-motion": {
      ...item("tabs-motion", "tabs.js"), registryDependencies: [web + "styles.json"],
      files: [...item("tabs-motion", "tabs.js").files, ...item("chunk", "chunks/core-aZ_35.js").files],
    },
    "round-motion": { ...item("round-motion", "round.js"), registryDependencies: [web + "styles.json"] },
    styles: item("styles", "keyframery.css"),
  }
  const loaded = []
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.redirect, "error")
    loaded.push(url)
    if (url === "https://keyframery.com/r/preset-k4Xa52.json") {
      return Response.json({ meta: { solidCss: "@theme inline { --font-sans: system-ui; }" } })
    }
    assert.ok(url.startsWith(web))
    return Response.json(modules[url.slice(web.length, -5)])
  })
  await add(["all", "round-motion", "preset-k4Xa52", "--web", "--motion"])
  assert.equal(loaded.filter(url => url === web + "styles.json").length, 1)
  assert.equal(fs.readFileSync(prefix + "tabs.js", "utf8"), "tabs-motion")
  assert.equal(fs.readFileSync(prefix + "chunks/core-aZ_35.js", "utf8"), "chunk")
  assert.equal(fs.readFileSync(prefix + "round.js", "utf8"), "round-motion")
  assert.equal(fs.readFileSync(prefix + "preset.css", "utf8"), ":root { --font-sans: system-ui; }")
  assert.equal(fs.existsSync("package.json"), false)
})

test("web blocks and interactions can print dependencies and switch engines without losing local edits", async t => {
  workspace(t)
  const log = t.mock.method(console, "log", () => {})
  const load = name => {
    const slug = name.slice(4)
    const target = slug.startsWith("block-waitlist") ? "waitlist/Waitlist.ts" : "orbit-copy/OrbitCopy.ts"
    return {
      ...item(slug, target),
      dependencies: ["@ui-sdk/core@0.1.0-beta.24", "@ui-sdk/web@0.1.0-beta.24", "motion@^14.14.0"],
    }
  }
  const args = ["block-waitlist", "orbit-copy", "--web", "--no-install"]
  await installWeb(args, load)
  assert.deepEqual(log.mock.calls[0].arguments, ["npm install @ui-sdk/core@0.1.0-beta.24 @ui-sdk/web@0.1.0-beta.24 motion@^14.14.0"])
  const file = prefix + "waitlist/Waitlist.ts"
  await installWeb([...args, "--motion"], load)
  assert.equal(fs.readFileSync(file, "utf8"), "block-waitlist-motion")
  fs.appendFileSync(file, "// local")
  await assert.rejects(installWeb(args, load), /Local changes/)
  assert.equal(fs.readFileSync(prefix + "orbit-copy/OrbitCopy.ts", "utf8"), "orbit-copy-motion")
  await installWeb([...args, "--overwrite"], load)
  assert.equal(fs.readFileSync(file, "utf8"), "block-waitlist")
})

test("web installs reject unsafe names, foreign registries, packages and symlinks before writing", async t => {
  workspace(t)
  for (const args of [["--web"], ["tabs", "--solid", "--web"], ["tabs", "--web", "--unknown"], ["../tabs", "--web"]]) {
    await assert.rejects(add(args), /Usage|Invalid component name/)
  }
  const install = data => installWeb(["tabs", "--web", "--no-install"], () => ({ ...item("tabs", "tabs.js"), ...data }))
  await assert.rejects(install({ registryDependencies: ["https://keyframery.com/r/solid/styles.json"] }), /Invalid registry dependency/)
  await assert.rejects(install({ dependencies: ["@ui-sdk/react@0.1.0-beta.24"] }), /Invalid registry package/)
  await assert.rejects(install({ dependencies: ["motion@1.2.3&calc"] }), /Invalid registry package/)
  await assert.rejects(install(item("tabs", "../tabs.js")), /Invalid Web Components registry target/)
  await assert.rejects(install(item("tabs", "tabs.tsx")), /Invalid Web Components registry target/)
  fs.mkdirSync("other")
  fs.symlinkSync("other", "src", "dir")
  await assert.rejects(install({}), /Refusing to write through symlink/)
  assert.deepEqual(fs.readdirSync("other"), [])
})
