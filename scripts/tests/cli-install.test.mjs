import assert from "node:assert/strict"
import test from "node:test"
import { installerArgs } from "../../packages/labs/bin/add.mjs"

for (const [framework, cli, directory] of [
  ["react", "shadcn", ""],
  ["vue", "shadcn-vue", "vue/"],
  ["svelte", "shadcn-svelte", "svelte/"],
]) {
  test(`Keyframery routes ${framework} CSS and Motion to its own registry`, () => {
    const flag = "--" + framework
    const base = "https://keyframery.com/r/" + directory
    assert.deepEqual(installerArgs(["tabs", flag]), ["--yes", cli + "@latest", "add", base + "tabs.json"])
    assert.deepEqual(installerArgs([flag, "event-calendar", "tabs-motion", "--motion", "--overwrite"]), [
      "--yes", cli + "@latest", "add", base + "event-calendar-motion.json", base + "tabs-motion.json", "--overwrite",
    ])
  })
}

test("the CLI rejects ambiguous frameworks, external URLs and shell arguments", () => {
  for (const args of [["tabs"], ["--react"], ["tabs", "--react", "--vue"], ["--vue", "--unknown", "tabs"],
    ["--react", "https://example.com/a.json"], ["--vue", "../tabs"], ["--svelte", "tabs&calc"]]) {
    assert.throws(() => installerArgs(args), /Usage/)
  }
})
