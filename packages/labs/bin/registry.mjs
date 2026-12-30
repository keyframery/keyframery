import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { createHash } from "node:crypto"

const registry = "https://keyframery.com/r/"
const prefix = "src/components/keyframery/"
const hash = content => createHash("sha256").update(content).digest("hex")
const read = file => fs.readFileSync(file, "utf8")

// A registry response may only supply source under the component directory. In particular
// neither dependency URLs nor file targets can redirect the installer to another origin/root.
function validateTarget(target, framework) {
  if (typeof target !== "string" || !target.startsWith(prefix) || !framework.extension.test(target) ||
      !target.split("/").every(part => /^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(part))) {
    throw new Error(`Invalid ${framework.name} registry target: ${target}`)
  }
  for (let file = target; file !== "."; file = path.dirname(file)) {
    if (fs.lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error(`Refusing to write through symlink ${file}`)
  }
}

async function fetchItem(name) {
  const response = await fetch(registry + name + ".json", { redirect: "error" })
  if (!response.ok) throw new Error(`Could not load ${name} (HTTP ${response.status}).`)
  return response.json()
}

export async function installRegistry(framework, args, load = fetchItem) {
  const flag = "--" + framework.slug
  const base = registry + framework.slug + "/"
  const names = args.filter(arg => !arg.startsWith("--"))
  if (args.filter(arg => arg === flag).length !== 1 || !names.length || args.some(arg => arg.startsWith("--") && ![flag, "--motion", "--overwrite", "--no-install"].includes(arg))) {
    throw new Error(`Usage: npx keyframery add <component...> ${flag} [--motion] [--overwrite] [--no-install]`)
  }
  const project = fs.existsSync("package.json") ? JSON.parse(read("package.json")) : null
  const installed = project && { ...project.dependencies, ...project.devDependencies }
  framework.checkProject?.(installed)
  const files = new Map()
  const deps = new Set()
  const queue = new Set(names.map(name => args.includes("--motion") && !name.endsWith("-motion") && !name.startsWith("preset-") ? name + "-motion" : name))
  for (const name of queue) {
    if (/^preset-[A-Za-z0-9]+$/.test(name)) {
      const preset = await load(name)
      const css = preset.meta?.solidCss
      if (!css || typeof css !== "string") throw new Error("This preset has no stylesheet.")
      files.set(prefix + "preset.css", framework.preset?.(css) ?? css)
      queue.add("styles")
      continue
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) throw new Error(`Invalid component name: ${name}`)
    const item = await load(framework.slug + "/" + name)
    if (item.name !== name) throw new Error(`Unexpected registry item for ${name}`)
    for (const url of item.registryDependencies) {
      if (!url.startsWith(base) || !url.endsWith(".json")) throw new Error("Invalid registry dependency.")
      queue.add(url.slice(base.length, -5))
    }
    for (const dep of item.dependencies) {
      const pkg = dep.slice(0, dep.lastIndexOf("@"))
      const version = dep.slice(dep.lastIndexOf("@") + 1)
      if (!framework.dependency.test(pkg) || !/^[~^]?\d+\.\d+\.\d+(?:-[a-z0-9.]+)?$/.test(version)) {
        throw new Error(`Invalid registry package: ${dep}`)
      }
      if (installed?.[pkg] !== version) deps.add(dep)
    }
    for (const { target, content } of item.files) {
      validateTarget(target, framework)
      if (typeof content !== "string") throw new Error(`Missing file content for ${target}`)
      if (files.has(target) && files.get(target) !== content) throw new Error(`Conflicting versions of ${target}. Choose one engine per install.`)
      files.set(target, content)
    }
  }

  // Remember only hashes, so a later engine switch can replace untouched files safely.
  const manifest = prefix + ".keyframery.json"
  if (!files.size) throw new Error("No installation files in the selected registry items.")
  if (fs.lstatSync(manifest, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error("Invalid installation manifest.")
  const hashes = fs.existsSync(manifest) ? JSON.parse(read(manifest)) : {}
  for (const [file, content] of files) {
    validateTarget(file, framework)
    if (!fs.existsSync(file) || args.includes("--overwrite")) continue
    const current = read(file)
    if (content !== current && hashes[file] !== hash(current)) throw new Error(`Local changes in ${file}. Review them before running with --overwrite.`)
  }
  if (deps.size) {
    const manager = fs.existsSync("pnpm-lock.yaml") ? "pnpm" : fs.existsSync("yarn.lock") ? "yarn" : fs.existsSync("bun.lock") ? "bun" : "npm"
    const command = [manager === "npm" ? "install" : "add", ...deps]
    if (args.includes("--no-install")) console.log([manager, ...command].join(" "))
    else {
      const result = spawnSync(manager, command, { stdio: "inherit", shell: process.platform === "win32" })
      if (result.status !== 0) throw result.error ?? new Error(`${manager} failed to install dependencies.`)
    }
  }
  for (const [file, content] of files) {
    validateTarget(file, framework)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, content)
    hashes[file] = hash(content)
  }
  fs.writeFileSync(manifest, JSON.stringify(hashes, null, 2) + "\n")
  console.log(`Installed ${files.size} ${files.size === 1 ? "file" : "files"}.`)
  if (files.has(prefix + "keyframery.css")) console.log(framework.guidance)
  if (files.has(prefix + "preset.css")) console.log("Load src/components/keyframery/preset.css after keyframery.css.")
}
