import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { basename, join, resolve } from "node:path"
import test from "node:test"
import { gunzipSync } from "node:zlib"
import { registryItemSchema } from "shadcn/schema"
import { installerArgs } from "../../packages/labs/bin/add.mjs"
import { interactionTarget } from "../../site/lib/interaction-code.ts"
import { interactions } from "../../site/lib/interactions.ts"
import { buildInteractions } from "../build-interactions.mjs"

const root = resolve(import.meta.dirname, "../..")
const json = file => JSON.parse(readFileSync(file, "utf8"))
const motionVersion = json(join(root, "node_modules/motion/package.json")).version

test("standalone downloads and installer items match the docs for both engines", async t => {
  const registry = mkdtempSync(join(tmpdir(), "keyframery-interactions-"))
  t.after(() => rmSync(registry, { recursive: true, force: true }))
  buildInteractions(registry)
  const out = join(registry, "interactions")
  for (const [framework, ext] of Object.entries({ react: "tsx", vue: "vue", solid: "tsx", svelte: "svelte", web: "ts" })) {
    await t.test(framework, () => {
      for (const { slug } of interactions) for (const motion of [false, true]) {
        const name = slug + (motion ? "-motion" : "")
        const path = join(out, framework, name)
        const { files, assets, dependencies } = json(path + ".json")
        const item = registryItemSchema.parse(json(join(out, "install", framework, name + ".json")))
        const catalog = framework === "solid" || framework === "web"
          ? framework + "/" + name + ".json"
          : new URL(installerArgs([slug, "--" + framework, ...(motion ? ["--motion"] : [])])[3]).pathname.slice("/r/".length)
        const named = registryItemSchema.parse(json(join(registry, catalog)))
        if (framework === "solid") {
          assert.deepEqual(named.files, item.files)
          assert.deepEqual(named.registryDependencies, ["https://keyframery.com/r/solid/styles.json"])
          assert.deepEqual(named.dependencies, dependencies.filter(dep => dep.startsWith("@ui-sdk/") || dep.startsWith("motion@")))
        } else assert.deepEqual(named, item)
        const archive = gunzipSync(readFileSync(path + ".tar.gz"))
        const source = Object.fromEntries(files.map(file => [file.name, file.content]))
        const target = interactionTarget("https://keyframery.com", slug, framework === "web" ? "Web Components" : framework[0].toUpperCase() + framework.slice(1))
        const install = motion ? target.motion : target
        const cli = { vue: "shadcn-vue", svelte: "shadcn-svelte" }[framework] ?? "shadcn"
        assert.equal(install.command, framework === "web"
          ? "npx keyframery add " + slug + " --web" + (motion ? " --motion" : "")
          : "npx " + cli + "@latest add https://keyframery.com/r/interactions/install/" + framework + "/" + name + ".json")
        if (framework === "web") {
          assert.ok(archive.includes(`<kf-${slug}></kf-${slug}>`))
          assert.match(files[0].content, /import \{ createParts \} from "@ui-sdk\/web"/)
          assert.doesNotMatch(files[0].content, /react|innerHTML/)
          assert.ok(item.files.every(file => file.target === target.root + basename(file.path)))
        }
        assert.deepEqual(install.files.toSorted(), Object.keys(source).sort())
        assert.equal(item.name, name)
        assert.deepEqual(item.dependencies, dependencies)
        assert.ok(dependencies.some(dep => dep.startsWith("@ui-sdk/" + framework + "@")))
        assert.equal(dependencies.includes("motion@" + motionVersion), motion)
        assert.match(files[0].name, new RegExp("^[A-Z]\\w*\\." + ext + "$"))
        assert.match(source["core.ts"], /from "\.\/engine"/)
        assert.match(source["engine.ts"], /export const motion: MotionDriver \| undefined/)
        assert.doesNotMatch(source["engine.ts"], /from "\.\/engine"/)
        assert.equal(source["engine.ts"].includes('from "motion"'), motion)
        assert.equal(Boolean(source["tokens.ts"] && source["spring.ts"]), motion)
        assert.match(source["style.css"], /@import "\.\/tokens\.css"/)
        assert.match(source["tokens.css"], /\[data-motion="springy"\]/)
        if (slug === "signal-square") assert.ok(source["qr.ts"])

        assert.deepEqual(item.files.map(file => basename(file.path)), Object.keys(source))
        for (const file of item.files) {
          const target = file.target ?? file.path
          assert.ok(target.endsWith("keyframery/" + slug + "/" + basename(file.path)), target)
          assert.ok(!file.content.includes("/demo/"), name + " requires external assets")
          assert.ok(archive.includes(slug + "/" + basename(file.path)), file.path)
          assert.ok(archive.includes(source[basename(file.path)]), file.path)
        }
        for (const url of assets) {
          const bytes = readFileSync(join(root, "public", url))
          assert.ok(archive.includes(slug + "/public" + url) && archive.includes(bytes), url)
          assert.ok(item.files.some(file => file.content.includes(bytes.toString("base64"))), url)
        }
        if (slug === "ribbon-gallery" || slug === "variable-wave") {
          const credit = slug === "ribbon-gallery" ? "Geological Survey" : "SIL Open Font License"
          assert.ok(assets.length > 0 && archive.includes(credit))
          const core = item.files.find(file => basename(file.path) === "core.ts").content
          assert.ok(core.indexOf(credit) > core.indexOf('from "./engine"'), "Keep credits after shadcn's import rewrite")
        }
      }
    })
  }
})
