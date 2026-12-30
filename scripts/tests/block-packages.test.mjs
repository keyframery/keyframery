import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { basename, join } from "node:path"
import test from "node:test"
import { gunzipSync } from "node:zlib"
import { registryItemSchema } from "shadcn/schema"
import { blocks } from "../../site/lib/blocks.ts"
import { buildInteractions } from "../build-interactions.mjs"

const json = path => JSON.parse(readFileSync(path, "utf8"))

test("block downloads and registry items contain the same standalone framework sources", t => {
  const registry = mkdtempSync(join(tmpdir(), "keyframery-blocks-"))
  t.after(() => rmSync(registry, { recursive: true, force: true }))
  assert.equal(new Set(blocks.map(block => block.slug)).size, blocks.length)
  buildInteractions(registry, blocks, "blocks")
  for (const { slug } of blocks) for (const framework of ["react", "vue", "svelte", "solid", "web"]) {
    for (const suffix of ["", "-motion"]) {
      const name = slug + suffix
      const path = join(registry, "blocks", framework, name)
      const { files, dependencies, assets } = json(path + ".json")
      const archive = gunzipSync(readFileSync(path + ".tar.gz"))
      const item = registryItemSchema.parse(json(join(registry, framework === "react" ? "" : framework, "block-" + name + ".json")))
      assert.equal(item.type, "registry:block")
      assert.equal(item.name, "block-" + name)
      if (framework === "solid") {
        assert.deepEqual(item.dependencies, dependencies.filter(dep => !/^(solid-js|@solidjs\/web)@/.test(dep)))
        assert.deepEqual(item.registryDependencies, ["https://keyframery.com/r/solid/styles.json"])
      } else assert.deepEqual(item.dependencies, dependencies)
      assert.ok(dependencies.some(d => d.startsWith("@ui-sdk/" + framework + "@")))
      assert.equal(dependencies.some(d => d.startsWith("motion@")), Boolean(suffix))
      if (framework === "web") {
        assert.ok(files[0].content.includes(`const tag = "kf-${slug}"`))
        assert.match(files[0].content, /from "@ui-sdk\/web"/)
        assert.ok(archive.includes(`<kf-${slug}></kf-${slug}>`))
      } else assert.match(files[0].content, new RegExp("@ui-sdk/" + framework + "/primitive"))
      assert.match(files.find(f => f.name === "core.ts").content, /from ["']\.\/engine["']/)
      assert.equal(files.find(f => f.name === "engine.ts").content.includes('from "motion"'), Boolean(suffix))
      assert.deepEqual(item.files.map(f => basename(f.path)), files.map(f => f.name))
      for (const url of assets) assert.ok(archive.includes(slug + "/public" + url), url)
      for (const [index, file] of files.entries()) {
        // The installer embeds images where the download points at its own copy
        assert.equal(item.files[index].content.replace(/data:image\/\w+;base64,[\w+/=]+/g, "IMAGE"), assets.reduce((text, url) => text.replaceAll(url, "IMAGE"), file.content))
        assert.ok(archive.includes(slug + "/" + file.name) && archive.includes(file.content), path + "/" + file.name)
      }
    }
  }
})
