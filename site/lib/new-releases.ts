import "server-only"

import product from "../../content/product.json"

const expiresBySlug: Readonly<Record<string, string>> = product.new
const buildDay = new Date().toISOString().slice(0, 10)

/** Expiry is inclusive in UTC. Set it to 30 days after release for a typical entry. */
export function isNewRelease(slug: string, day = buildDay): boolean {
  return Object.hasOwn(expiresBySlug, slug) && expiresBySlug[slug] >= day
}

export function isNewDocsPage(url: string, day = buildDay): boolean {
  const collection = /^\/docs\/(interactions|blocks)\/?$/.exec(url)?.[1]
  if (collection) return isNewRelease(collection, day)
  const slug = /^\/docs\/(?:components|templates)\/([^/]+)\/?$/.exec(url)?.[1]
  return slug !== undefined && isNewRelease(slug, day)
}
