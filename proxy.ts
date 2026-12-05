import { isMarkdownPreferred, rewritePath } from "fumadocs-core/negotiation"
import { type NextFetchEvent, type NextRequest, NextResponse } from "next/server"

import { docsContentRoute, docsRoute } from "@site/lib/shared"
import { classifyRequest, recordHit, requestFacts } from "@site/lib/usage"

/* Every docs page is also Markdown, for AI tools and the Keyframery skill: add .mdx (or .md) to its
   URL, or ask for it with `Accept: text/markdown`. */
const { rewrite: rewriteDocs } = rewritePath(`${docsRoute}{/*path}`, `${docsContentRoute}{/*path}/content.md`)
const { rewrite: rewriteMd } = rewritePath(`${docsRoute}{/*path}.md`, `${docsContentRoute}{/*path}/content.md`)
const { rewrite: rewriteMdx } = rewritePath(`${docsRoute}{/*path}.mdx`, `${docsContentRoute}{/*path}/content.md`)

// A blog post as Markdown: /blog/<slug>.md, or the post's URL with `Accept: text/markdown`.
const { rewrite: rewriteBlogMd } = rewritePath("/blog/:slug.md", "/llms.mdx/blog/:slug")
const { rewrite: rewriteBlog } = rewritePath("/blog/:slug", "/llms.mdx/blog/:slug")

/* proxy.ts runs in Netlify's edge functions there, which see no process.env (only the global Netlify object). */
const onNetlify = typeof (globalThis as { Netlify?: unknown }).Netlify !== "undefined"

/** The response for a request, and whether it is Markdown chosen by the `Accept` header (not by the URL). */
function route(request: NextRequest): { response: NextResponse; negotiated: boolean } {
  const path = request.nextUrl.pathname
  if (path === "/") {
    return isMarkdownPreferred(request)
      ? { response: NextResponse.rewrite(new URL("/index.md", request.nextUrl), { headers: { Vary: "Accept" } }), negotiated: true }
      : { response: NextResponse.next(), negotiated: false }
  }
  if (path.startsWith("/blog/")) {
    const suffix = rewriteBlogMd(path)
    if (suffix) return { response: NextResponse.rewrite(new URL(suffix, request.nextUrl)), negotiated: false }
    const md = path !== "/blog/rss.xml" && isMarkdownPreferred(request) && rewriteBlog(path)
    return md ? { response: NextResponse.rewrite(new URL(md, request.nextUrl), { headers: { Vary: "Accept" } }), negotiated: true } : { response: NextResponse.next(), negotiated: false }
  }
  const suffix = rewriteMdx(path) || rewriteMd(path)
  if (suffix) return { response: NextResponse.rewrite(new URL(suffix, request.nextUrl)), negotiated: false }
  if (isMarkdownPreferred(request)) {
    const docs = rewriteDocs(path)
    if (docs) return { response: NextResponse.rewrite(new URL(docs, request.nextUrl), { headers: { Vary: "Accept" } }), negotiated: true }
  }
  return { response: NextResponse.next(), negotiated: false }
}

export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { response, negotiated } = route(request)
  /* Registry downloads and agent reads load no analytics script, so they are counted here (site/lib/usage.ts).
     The docs' Manual-install code (RegistryCode) reads the same /r files with ?docs, which is not an install.
     Netlify stops the function once it has answered, so there the writes finish first (about 0.1 s);
     Vercel keeps them running after the response with waitUntil. recordHit never throws. */
  const fromDocs = request.nextUrl.searchParams.has("docs")
  const hit = fromDocs ? null : classifyRequest(request.method, request.nextUrl.pathname, negotiated)
  if (hit) {
    const facts = requestFacts(request.headers)
    const work = recordHit({ ...hit, client: facts.client }, { kind: hit.kind === "install" ? "install" : "agent", item: hit.item }, facts)
    if (onNetlify) await work
    else event.waitUntil(work)
  }
  return response
}

/* Restrict proxy execution to registry downloads, explicit agent/Markdown URLs, and requests whose
   Accept header negotiates text/markdown. Normal browser HTML and RSC navigation skips proxy completely,
   eliminating middleware invocations, Fluid compute, and extra Fast Origin Transfer on page traffic. */
export const config = {
  matcher: [
    "/r/:path*",
    "/llms.txt",
    "/llms-full.txt",
    "/index.md",
    "/auth.md",
    "/.well-known/:path*",
    "/docs/:path*.md",
    "/docs/:path*.mdx",
    "/docs.md",
    "/docs.mdx",
    "/blog/:path*.md",
    { source: "/", has: [{ type: "header", key: "accept", value: ".*[Tt][Ee][Xx][Tt]/[Mm][Aa][Rr][Kk][Dd][Oo][Ww][Nn].*" }] },
    { source: "/docs", has: [{ type: "header", key: "accept", value: ".*[Tt][Ee][Xx][Tt]/[Mm][Aa][Rr][Kk][Dd][Oo][Ww][Nn].*" }] },
    { source: "/docs/:path*", has: [{ type: "header", key: "accept", value: ".*[Tt][Ee][Xx][Tt]/[Mm][Aa][Rr][Kk][Dd][Oo][Ww][Nn].*" }] },
    { source: "/blog/:path*", has: [{ type: "header", key: "accept", value: ".*[Tt][Ee][Xx][Tt]/[Mm][Aa][Rr][Kk][Dd][Oo][Ww][Nn].*" }] },
  ],
}
