import { cacheLife } from "next/cache"

import { docsSearch } from "@site/lib/search"

/* ⌘K searches in the browser. The whole index is made once at build time ("use cache" lets Next prerender this
   route); scripts/copy-search-index.mjs then copies the result to public/search-index.json, a plain static file the
   search dialog downloads once when it first opens. Every keystroke after that is answered locally. */
async function searchIndex() {
  "use cache"
  cacheLife("max")
  return docsSearch.export()
}

export async function GET() {
  return Response.json(await searchIndex())
}
