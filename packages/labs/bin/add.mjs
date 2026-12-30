import { spawnSync } from "node:child_process"
import { installSolid } from "./solid.mjs"
import { installWeb } from "./web.mjs"

const installers = new Map([
  ["--react", ["shadcn", ""]],
  ["--vue", ["shadcn-vue", "vue/"]],
  ["--svelte", ["shadcn-svelte", "svelte/"]],
])
const usage = "Usage: npx keyframery add <component...> (--react | --vue | --svelte | --solid | --web) [--motion] [--overwrite]"

// Use each framework's installer for aliases, local conventions and file conflict prompts.
export function installerArgs(args) {
  const frameworks = args.filter(arg => installers.has(arg))
  const names = args.filter(arg => !arg.startsWith("--"))
  if (frameworks.length !== 1 || !names.length ||
      args.some(arg => arg.startsWith("--") && !installers.has(arg) && !["--motion", "--overwrite"].includes(arg))) {
    throw new Error(usage)
  }
  const [cli, directory] = installers.get(frameworks[0])
  const urls = names.map(name => {
    const valid = name.startsWith("preset-") ? /^preset-k[0-9A-Za-z]+(-motion)?$/ : /^[a-z0-9]+(-[a-z0-9]+)*$/
    if (!valid.test(name)) throw new Error("Invalid component name. " + usage)
    const suffix = args.includes("--motion") && !name.endsWith("-motion") ? "-motion" : ""
    return `https://keyframery.com/r/${directory}${name}${suffix}.json`
  })
  return ["--yes", cli + "@latest", "add", ...urls, ...(args.includes("--overwrite") ? ["--overwrite"] : [])]
}

export async function add(args) {
  if (args.includes("--web")) return installWeb(args)
  if (args.includes("--solid")) return installSolid(args)
  const result = spawnSync("npx", installerArgs(args), { stdio: "inherit", shell: process.platform === "win32" })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error("Component installation did not complete.")
}
