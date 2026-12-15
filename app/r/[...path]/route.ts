import { decodePreset } from "@site/lib/preset"
import { fontItem, presetRegistryItem } from "@site/lib/preset-tokens"
import { SITE } from "@site/lib/shared"

/* Next serves the static components in public/r first. Presets are generated from their code
   in the same directory as each framework's components. Font items live at the root. */

const json = (body: unknown, status = 200, cache = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800") =>
  Response.json(body, { status, headers: { "Cache-Control": cache, "Access-Control-Allow-Origin": "*" } })

/* A preset's dependencies come from the server that made it, so a local site installs local items.
   Anywhere else (a preview deployment, a proxy) they point at keyframery.com. */
function origin(request: Request) {
  const url = new URL(request.url)
  return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname) ? url.origin : SITE
}

export async function GET(request: Request, context: RouteContext<"/r/[...path]">) {
  const { path } = await context.params
  const framework = path.length === 1 ? undefined : path[0]
  if (path.length > 2 || (framework !== undefined && framework !== "vue" && framework !== "svelte")) {
    return json({ error: "Not found" }, 404, "no-store")
  }
  const name = path[path.length - 1]
  const preset = name.match(/^preset-([0-9A-Za-z]+)(-motion)?\.json$/)
  if (preset) {
    const decoded = decodePreset(preset[1])
    if (decoded) return json(presetRegistryItem(decoded, origin(request), framework, !!preset[2]))
    return json({ error: `"${preset[1]}" is not a Keyframery preset code. Make one at ${SITE}/create.` }, 404, "no-store")
  }
  const font = path.length === 1 && name.match(/^font-([a-z-]+)\.json$/)
  const item = font ? fontItem(font[1]) : null
  if (item) return json(item)
  return json({ error: "Not found" }, 404, "no-store")
}
