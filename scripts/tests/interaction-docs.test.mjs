import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import test from "node:test"
import { cleanDocMarkdown } from "../../site/lib/doc-markdown.ts"
import { interactionExample } from "../../site/lib/interaction-code.ts"
import { interactions, interactionPath } from "../../site/lib/interactions.ts"
import { encode, limit } from "../../src/interactions/signal-square/qr.ts"

const read = file => readFileSync(join(import.meta.dirname, "../../content/docs/interactions", file), "utf8")

test("interaction gallery, sidebar, usage examples and text exports stay in sync", () => {
  const { pages } = JSON.parse(read("meta.json"))
  assert.deepEqual(pages, ["index", ...interactions.map(item => item.slug)])
  assert.ok(cleanDocMarkdown(read("index.mdx")).includes("](/docs/interactions)"))
  for (const { slug, title } of interactions) {
    const body = read(slug + ".mdx")
    const text = cleanDocMarkdown(body)
    assert.ok(body.includes("title: " + title + "\n"))
    assert.ok(text.includes("](" + interactionPath(slug) + "#preview)"))
    assert.doesNotMatch(text, /<Interaction(?:Preview|Source|Install)/)
    for (const name of ["React", "Vue", "Svelte", "Solid", "Web Components"]) {
      const { lang, code } = interactionExample(slug, name)
      const tab = body.split('<Tab value="' + name + '"')[1].split("</Tab>")[0]
      assert.ok(tab.includes("```" + lang + "\n" + code + "\n```"), slug + " " + name)
      for (const suffix of ["", "-motion"]) {
        const item = (name === "Web Components" ? "web" : name.toLowerCase()) + "/" + slug + suffix
        assert.ok(text.includes("/r/interactions/install/" + item + ".json)"))
        assert.ok(text.includes("/r/interactions/" + item + ".tar.gz)"))
      }
    }
  }
})

test("Signal Square switches QR versions at byte boundaries and rejects oversized content", () => {
  const sizes = [53, 78, 106, 134, 154, 192, 230, 271]
  let previous = 0
  for (const [index, length] of sizes.entries()) {
    for (const bytes of [previous + 1, length]) {
      const { cells, side } = encode("x".repeat(bytes))
      assert.equal(side, 29 + index * 4)
      assert.equal(cells.length, side * side)
      assert.ok(cells.every(bit => bit === 0 || bit === 1))
      // Three intact finder patterns and their one-module separators.
      for (const [x, y] of [[3, 3], [side - 4, 3], [3, side - 4]]) {
        for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
          if (x + dx < 0 || y + dy < 0 || x + dx >= side || y + dy >= side) continue
          const ring = Math.max(Math.abs(dx), Math.abs(dy))
          assert.equal(cells[(y + dy) * side + x + dx], Number(ring < 2 || ring === 3))
        }
      }
    }
    previous = length
  }
  assert.equal(limit, previous)
  assert.throws(() => encode("x".repeat(limit + 1)), RangeError)
  assert.throws(() => encode("é".repeat(Math.ceil(limit / 2))), RangeError)
})
