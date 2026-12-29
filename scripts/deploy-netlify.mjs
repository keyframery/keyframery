// Deploys keyframery.com's Netlify copy from this machine: node scripts/deploy-netlify.mjs [--prod] "message"
//
// Netlify's CLI does not pass the site's settings into a local build, and Netlify's edge functions (where
// proxy.ts runs there) get no settings at run time, so next.config.ts writes DATABASE_URL into the server code
// on Netlify builds. This loads .env.netlify (git-ignored, the same values as Netlify's settings) for the build.
import fs from "node:fs"
import path from "node:path"
import { spawn } from "node:child_process"

/* The CLI takes the nearest folder with a .git directory as the project. A git worktree has a .git file, so one
   inside another checkout deploys that checkout's old functions, and every page answers 502. */
if (!fs.statSync(".git").isDirectory()) {
  for (let dir = path.dirname(process.cwd()); dir !== path.dirname(dir); dir = path.dirname(dir)) {
    if (fs.statSync(path.join(dir, ".git"), { throwIfNoEntry: false })?.isDirectory()) {
      console.error(`This worktree is inside ${dir}, which Netlify's CLI would deploy instead. Move it out: git worktree move <this folder> /private/tmp/<name>`)
      process.exit(1)
    }
  }
}

const env = { ...process.env, NETLIFY: "true" }
for (const line of fs.readFileSync(".env.netlify", "utf8").split("\n").filter(Boolean)) {
  const i = line.indexOf("=")
  env[line.slice(0, i)] = line.slice(i + 1)
}
const args = process.argv.slice(2)
const prod = args.includes("--prod")
const message = args.filter((a) => a !== "--prod").join(" ") || "keyframery.com"
const cli = ["-y", "netlify-cli@27.20.1", "deploy", ...(prod ? ["--prod"] : ["--context", "deploy-preview"]), "--message", message]

/* The CLI trusts the functions this build bundled for two minutes, and uploads 200 MB of prerendered pages
   before it reads them. Past that it bundles them again without the Next.js plugin's settings. Keep this
   build's manifest fresh while a slow connection uploads. */
const started = Date.now()
const manifestFile = ".netlify/functions/manifest.json"
const keepFresh = setInterval(() => {
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"))
    if (manifest.timestamp < started) return // an earlier build's
    fs.writeFileSync(manifestFile + ".tmp", JSON.stringify({ ...manifest, timestamp: Date.now() }))
    fs.renameSync(manifestFile + ".tmp", manifestFile)
  } catch {
    // Not written yet.
  }
}, 20_000)

const child = spawn("npx", cli, { env, stdio: "inherit" })
child.on("error", (error) => {
  console.error(error)
  process.exit(1)
})
child.on("exit", (code) => {
  clearInterval(keepFresh)
  process.exit(code ?? 1)
})
