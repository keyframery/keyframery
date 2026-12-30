import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import test from "node:test"
import { blockCategories, blocks } from "../../site/lib/blocks.ts"
import { cleanDocMarkdown } from "../../site/lib/doc-markdown.ts"

const read = file => readFileSync(join(import.meta.dirname, "../../content/docs/blocks", file), "utf8")

test("block Markdown links to each live preview, installer and source archive", () => {
  assert.ok(cleanDocMarkdown(read("index.mdx")).includes("](/docs/blocks)"))
  const groups = blockCategories.map(({ name }) => [name, blocks.filter(b => b.category === name).map(b => b.slug)])
  assert.ok(groups.every(([, slugs]) => slugs.length), "Empty category")
  assert.deepEqual(groups.flatMap(([, slugs]) => slugs), blocks.map(b => b.slug), "Keep each category together, in the order of blockCategories")
  assert.deepEqual(JSON.parse(read("meta.json")).pages, ["index", ...groups.flatMap(([name, slugs]) => [`---${name}---`, ...slugs])])
  for (const { slug } of blocks) {
    const text = cleanDocMarkdown(read(slug + ".mdx"))
    assert.doesNotMatch(text, /<Block(?:Preview|Source|Install)/)
    assert.ok(text.includes(`](/docs/blocks/${slug}#preview)`))
    const source = readFileSync(join(import.meta.dirname, "../../src/blocks", slug, "index.tsx"), "utf8")
    const component = source.match(/export default function (\w+)/)[1]
    for (const framework of ["react", "vue", "svelte", "solid", "web"]) {
      const alias = framework === "svelte" ? "$lib" : "@"
      const extension = framework === "vue" || framework === "svelte" ? "." + framework : ""
      const path = `${alias}/components/keyframery/${slug}/${component}${extension}`
      if (framework === "web") {
        assert.ok(text.includes(`/src/components/keyframery/${slug}/${component}.ts`))
        assert.ok(text.includes(`<kf-${slug}></kf-${slug}>`))
      } else assert.ok(text.includes(`import ${component} from "${path}"`), path)
      const prefix = framework === "react" ? "" : framework + "/"
      for (const suffix of ["", "-motion"]) {
        const name = slug + suffix
        const registry = `https://keyframery.com/r/${prefix}block-${name}.json`
        const archive = `https://keyframery.com/r/blocks/${framework}/${name}.tar.gz`
        assert.ok(text.includes(`](${registry})`), registry)
        assert.ok(text.includes(`](${archive})`), archive)
      }
    }
  }
})
