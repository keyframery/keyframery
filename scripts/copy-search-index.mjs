// After `next build`: make sure public/search-index.json (the ⌘K index, see app/api/search/route.ts) was written by
// this build. Next normally writes it while prerendering the route; if a host's build keeps the prerendered body in
// .next instead, copy it from there. Fails the build when neither exists, so search can't ship broken.
import fs from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const dest = path.join(root, "public/search-index.json")
const body = path.join(root, ".next/server/app/api/search.body")
const started = fs.statSync(path.join(root, ".next")).birthtimeMs || 0

const fresh = fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= started - 1000
if (!fresh && fs.existsSync(body)) fs.copyFileSync(body, dest)
if (!fs.existsSync(dest)) {
  console.error("search-index: public/search-index.json was not written; is app/api/search still prerendered (○)?")
  process.exit(1)
}
JSON.parse(fs.readFileSync(dest, "utf8"))
console.log(`search-index: ${Math.round(fs.statSync(dest).size / 1024)} KB in public/search-index.json`)
