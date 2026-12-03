import { ComponentBrowser } from "@site/components/docs/component-browser"
import { entries, groups } from "@site/lib/catalog"
import { isNewRelease } from "@site/lib/new-releases"

/** Every component, with a searchable index and categories from the actual catalog. */
export function ComponentGrid() {
  const index = entries.map((entry) => isNewRelease(entry.slug) ? { ...entry, newRelease: true } : entry)
  return <ComponentBrowser entries={index} groups={groups.map(({ group }) => group)} />
}
