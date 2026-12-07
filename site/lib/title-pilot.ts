import pilot from "../../content/title-pilot.json"

/**
 * Component title pilot: started 7 Dec 2026, decision Wed 23 Dec 2026.
 * These component pages put "shadcn" in their title ("Animated React <Name> for shadcn & UI SDK") and ask
 * "How does the <name> animation work?" first in their FAQ. Every other component page is the control group.
 * The list lives in content/title-pilot.json so scripts/build-docs.mjs reads the same one for the FAQ.
 */
export const TITLE_PILOT: ReadonlySet<string> = new Set(pilot.slugs)
