import fs from "node:fs"
import path from "node:path"

import { docsSearch } from "@site/lib/search"

/* ⌘K searches in the browser. The whole index is made once at build time (the route is static, so Next
   prerenders it) and written to public/search-index.json, a plain static file the search dialog downloads once when it
   first opens; every keystroke after that is answered locally. Writing it here, while Next builds the route, works on
   every host; scripts/copy-search-index.mjs checks it after the build. */
async function searchIndex() {
  const data = await docsSearch.export()
  if (process.env.NEXT_PHASE === "phase-production-build") {
    fs.writeFileSync(path.join(process.cwd(), "public/search-index.json"), JSON.stringify(data))
  }
  return data
}

export const dynamic = "force-static"

export async function GET() {
  return Response.json(await searchIndex())
}
