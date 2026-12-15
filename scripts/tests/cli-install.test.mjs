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
