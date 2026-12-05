// After `next build`: copy the prerendered ⌘K search index (app/api/search) to public/search-index.json, so it is
// served as a static file from the CDN (no function call, no ISR read) and the browser searches it locally.
import fs from "node:fs"
import path from "node:path"

const root = path.resolve(import.meta.dirname, "..")
const from = path.join(root, ".next/server/app/api/search.body")
const dest = path.join(root, "public/search-index.json")

if (!fs.existsSync(from)) {
  console.error("search-index: .next/server/app/api/search.body is missing; is app/api/search still prerendered (○)?")
  process.exit(1)
}
const body = fs.readFileSync(from, "utf8")
JSON.parse(body)
fs.writeFileSync(dest, body)
console.log(`search-index: ${Math.round(Buffer.byteLength(body) / 1024)} KB -> public/search-index.json`)
