import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import test from "node:test"
import ts from "typescript"

const directory = path.resolve(import.meta.dirname, "../../src/templates/frontdesk")
const modules = new Map()

function loadTypeScript(file) {
  if (modules.has(file)) return modules.get(file)
  assert.ok(file.startsWith(directory + path.sep), `SEO must use only local data: ${file}`)
  assert.ok(file.endsWith(".ts"), `SEO must be usable without React: ${file}`)
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const exports = {}
  modules.set(file, exports)
  new Function("exports", "require", outputText)(exports, (name) =>
    loadTypeScript(path.resolve(path.dirname(file), `${name}.ts`)))
  return exports
}

const { frontdeskSeo, frontdeskSeoEntries, frontdeskPageTitle, frontdeskSitemap, frontdeskRobots, serializeFrontdeskJsonLd } =
  loadTypeScript(path.join(directory, "seo.ts"))
const { articles, posts, faqs } = loadTypeScript(path.join(directory, "data/content.ts"))
const { plans } = loadTypeScript(path.join(directory, "data/billing.ts"))
const locales = ["en", "es", "ar"]
const options = { siteUrl: "https://larkspur.example/", basePath: "/workspace/" }
const published = articles.filter(({ published }) => published)
const articlePath = ({ slug }) => `/front/help-center/${slug}`
const listPaths = ["/front", "/front/pricing", "/front/help-center"]
const publicPaths = [...listPaths, ...published.map(articlePath)]
/* Help articles are written in English only. */
const writtenIn = (input) => listPaths.includes(input) ? locales : ["en"]

function routePatterns() {
  const read = (file) => fs.readFileSync(path.join(directory, file), "utf8")
  const appFiles = Array.from(read("app-routes.ts").matchAll(/from "\.\/(.+)"/g), ([, file]) => `${file}.tsx`)
  const patterns = new Set()
  /* Pages may keep a path in a constant: their own first, else one exported from a sibling file. */
  const constants = new Map()
  for (const file of fs.readdirSync(directory).filter((name) => name.endsWith(".tsx"))) {
    for (const [, name, value] of read(file).matchAll(/\bexport const (\w+) = "(\/[^"]*)"/g)) constants.set(name, value)
  }
  for (const file of appFiles) {
    const source = read(file)
    for (const [, pattern] of source.matchAll(/\b(?:placeholder\(|pattern:\s*)"(\/[^"]*)"/g)) patterns.add(pattern)
    const local = new Map(Array.from(source.matchAll(/\bconst (\w+) = "(\/[^"]*)"/g), ([, name, value]) => [name, value]))
    for (const [, name, rest = ""] of source.matchAll(/\bpattern:\s*(?:(\w+)\b|`\$\{(\w+)\}([^`]*)`)/g).map(([, bare, inner, tail]) => [, bare ?? inner, tail])) {
      const base = local.get(name) ?? constants.get(name)
      if (base) patterns.add(base + rest)
    }
    for (const [, pattern] of read(file).matchAll(/\brecords\("(\/[^"]*)"/g)) {
      patterns.add(pattern)
      patterns.add(`${pattern}/:id`)
    }
  }

  const routes = read("routes.tsx")
  const foundations = routes.slice(0, routes.indexOf("export const routes:"))
  for (const [, pattern] of foundations.matchAll(/(?:to:\s*|\[)"(\/[^"]*)"/g)) patterns.add(pattern)
  for (const [, pattern] of routes.matchAll(/pattern:\s*"(\/[^"]*)"/g)) patterns.add(pattern)
  const errorArray = read("errors.tsx").match(/errorCodes = (\[[^\]]+\])/)[1]
  for (const code of JSON.parse(errorArray)) patterns.add(`/errors/${code}`)
  return patterns
}

test("Frontdesk metadata covers every route and respects the length and indexability limits", () => {
  const patterns = routePatterns()
  assert.ok(patterns.size >= 80)
  for (const pattern of patterns) assert.ok(Object.hasOwn(frontdeskSeoEntries, pattern), pattern)
  for (const pattern of Object.keys(frontdeskSeoEntries)) assert.ok(patterns.has(pattern), pattern)

  for (const pattern of patterns) {
    const input = pattern === "/front/help-center/:id" ? articlePath(published[0]) : pattern.replace(":id", "example-id")
    for (const lang of locales) {
      const meta = frontdeskSeo(input, { ...options, lang })
      assert.ok(meta.title.length > 0 && meta.title.length <= 60, `${input} ${lang} title: ${meta.title.length}`)
      assert.ok(meta.description.length >= 120 && meta.description.length <= 160, `${input} ${lang} description: ${meta.description.length}`)
      assert.equal(meta.title, frontdeskPageTitle(input, lang))
      assert.ok(meta.title.endsWith(" · Larkspur"), meta.title)
      assert.equal(meta.openGraph.url, meta.canonical)
      assert.equal(meta.openGraph.title, meta.title)
      const robots = publicPaths.includes(input) ? "index, follow" : input === "/front/checkout" ? "noindex, follow" : "noindex, nofollow"
      assert.equal(meta.robots, robots, input)
    }
  }

  assert.equal(frontdeskPageTitle("/missing", "en"), undefined)
  for (const input of ["/missing", "/front/unknown", "/front/help-center/missing", "/front/help-center/%FF"]) {
    const meta = frontdeskSeo(input, options)
    assert.equal(meta.title, "Page not found · Larkspur")
    assert.equal(meta.robots, "noindex, nofollow")
    assert.deepEqual(meta.jsonLd, [])
  }
})

test("Frontdesk sitemap lists each public language URL with reciprocal alternate links", () => {
  const entries = frontdeskSitemap(options)
  assert.equal(entries.length, listPaths.length * locales.length + published.length)
  assert.equal(new Set(entries.map(({ url }) => url)).size, entries.length)
  for (const input of publicPaths) {
    const written = writtenIn(input)
    for (const lang of locales) {
      const meta = frontdeskSeo(input, { ...options, lang })
      assert.deepEqual(Object.keys(meta.alternates).sort(), [...written, "x-default"].sort(), input)
      assert.equal(meta.alternates["x-default"], meta.alternates.en)
      assert.equal(meta.canonical, meta.alternates[written.includes(lang) ? lang : "en"])
      const entry = entries.find(({ url }) => url === meta.canonical)
      assert.deepEqual(entry.alternates.languages, meta.alternates)

      for (const [alternateLang, url] of Object.entries(meta.alternates)) {
        const parsed = new URL(url)
        assert.equal(parsed.origin, "https://larkspur.example")
        assert.equal(parsed.pathname, `/workspace${input}`)
        assert.equal(parsed.searchParams.get("lang"), alternateLang === "en" || alternateLang === "x-default" ? null : alternateLang)
      }
    }
  }
  assert.deepEqual(frontdeskRobots().rules, { userAgent: "*", allow: "/" })
  assert.equal(frontdeskSeo("/", { ...options, basePath: "" }).canonical, "https://larkspur.example/")
  assert.equal(frontdeskSeo("/", options).canonical, "https://larkspur.example/workspace")

  const alias = `/front/help-center/${published[0].id}/?q=calendar&lang=ar#details`
  const meta = frontdeskSeo(alias, options)
  assert.equal(meta.canonical, `https://larkspur.example/workspace${articlePath(published[0])}`)
  assert.equal(frontdeskSeo("/front/checkout?plan=growth&interval=yearly", options).canonical, "https://larkspur.example/workspace/front/checkout")
  assert.equal(frontdeskSeo("/front?lang=unsupported", options).canonical, "https://larkspur.example/workspace/front")
})

function validateOffer(offer) {
  assert.equal(offer["@type"], "Offer")
  assert.equal(offer.priceCurrency, "USD")
  assert.equal(offer.availability, "https://schema.org/InStock")
  assert.match(offer.priceValidUntil, /^\d{4}-\d{2}-\d{2}$/)
  assert.ok(Date.parse(offer.priceValidUntil) > Date.parse("2026-12-31"))
  const url = new URL(offer.url)
  const plan = plans.find(({ id }) => url.searchParams.get("plan") === id)
  const interval = url.searchParams.get("interval")
  assert.ok(plan && (interval === "monthly" || interval === "yearly"))
  assert.equal(offer.price, (interval === "monthly" ? plan.price : plan.yearlyPrice) / 100)
}

function validateBlock(block) {
  assert.equal(block["@context"], "https://schema.org")
  switch (block["@type"]) {
    case "Organization":
      assert.ok(block.name && new URL(block.url) && new URL(block["@id"]))
      break
    case "WebSite":
      assert.ok(block.name && new URL(block.url) && block.inLanguage)
      break
    case "SoftwareApplication":
      assert.ok(block.name && block.applicationCategory && block.operatingSystem)
      validateOffer(block.offers)
      break
    case "Product":
      assert.ok(block.name && block.description && block.brand.name)
      assert.equal(block.offers.length, plans.length * 2)
      block.offers.forEach(validateOffer)
      break
    case "FAQPage":
      assert.equal(block.mainEntity.length, faqs.length)
      for (const [i, question] of block.mainEntity.entries()) {
        assert.equal(question["@type"], "Question")
        assert.equal(question.name, faqs[i].question)
        assert.equal(question.acceptedAnswer["@type"], "Answer")
        assert.equal(question.acceptedAnswer.text, faqs[i].answer)
      }
      break
    case "Article":
      assert.ok(block.headline && block.description && block.author.name && new URL(block.mainEntityOfPage))
      assert.ok(!Number.isNaN(Date.parse(block.dateModified)))
      if ("datePublished" in block) assert.ok(!Number.isNaN(Date.parse(block.datePublished)))
      break
    case "BreadcrumbList":
      assert.ok(block.itemListElement.length >= 2)
      for (const [i, item] of block.itemListElement.entries()) {
        assert.equal(item["@type"], "ListItem")
        assert.equal(item.position, i + 1)
        assert.ok(item.name && new URL(item.item))
      }
      break
    default:
      assert.fail(`Unexpected JSON-LD type: ${block["@type"]}`)
  }
}

test("Every emitted Frontdesk JSON-LD block parses and has its type’s fields", () => {
  const expected = {
    "/front": ["Organization", "WebSite", "SoftwareApplication"],
    "/front/pricing": ["Product"],
    "/front/help-center": ["FAQPage"],
  }
  for (const lang of locales) {
    const patterns = Object.keys(frontdeskSeoEntries).map((pattern) => pattern.replace(":id", "unknown"))
    const paths = new Set([
      ...patterns, ...publicPaths, ...published.map(({ id }) => `/help-center/${id}`),
      ...posts.map(({ id }) => `/team/blog/${id}`),
    ])
    for (const input of paths) {
      const meta = frontdeskSeo(input, { ...options, lang })
      const blocks = meta.jsonLd.map((block) => JSON.parse(serializeFrontdeskJsonLd(block)))
      // Structured data only on indexable pages: the in-app FAQ, help articles and blog posts are noindex.
      const article = published.some((entry) => input === articlePath(entry))
      assert.equal(blocks.length > 0, meta.robots === "index, follow", input)
      for (const block of blocks) {
        if (block["@type"] === "Article") assert.ok(!("datePublished" in block), "help articles have no createdAt")
        assert.ok(!("image" in block), "no image unless one is passed")
      }
      assert.deepEqual(blocks.map((block) => block["@type"]), article ? ["Article", "BreadcrumbList"] : expected[input] ?? [])
      blocks.forEach(validateBlock)
    }
  }

  const image = "https://larkspur.example/og.png"
  for (const input of ["/front", "/front/pricing", articlePath(published[0])]) {
    const typed = frontdeskSeo(input, { ...options, image }).jsonLd.filter((block) => ["SoftwareApplication", "Product", "Article"].includes(block["@type"]))
    assert.equal(typed.length, 1, input)
    assert.equal(typed[0].image, image)
  }
  // An article with a first-published date carries it as datePublished (the sample data has none).
  const index = articles.indexOf(published[0])
  const original = articles[index]
  articles[index] = { ...original, createdAt: "2026-03-02T09:00:00.000Z" }
  try {
    assert.equal(frontdeskSeo(articlePath(original), options).jsonLd[0].datePublished, "2026-03-02T09:00:00.000Z")
  } finally {
    articles[index] = original
  }

  const malicious = { headline: "</script><script>alert(1)</script>" }
  const serialized = serializeFrontdeskJsonLd(malicious)
  assert.ok(!serialized.includes("<"))
  assert.deepEqual(JSON.parse(serialized), malicious)
})
