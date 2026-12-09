/* Every lab, newest first. /labs lists them, the sitemap indexes them, and each has its own page at /labs/<slug>.
   Adding a lab: an entry here, its page at app/(home)/labs/<slug>/page.tsx, its command in packages/labs. */

export type Lab = {
  slug: string
  /** Short name, as in "Labs · Guitar". */
  name: string
  /** The promise, one sentence. */
  title: string
  /** What it is, one or two sentences. */
  line: string
  /** The one line that hands it to an AI. */
  run: string
  /** When it came out (YYYY-MM-DD). */
  added: string
  /** A transparent render of the thing itself, shown on the lab's card. */
  image: { src: string; width: number; height: number; alt: string }
}

export const LABS: Lab[] = [
  {
    slug: "guitar",
    name: "Guitar",
    title: "Give your AI a guitar.",
    line: "A real-sounding guitar that Claude, Cursor or any MCP client can play, tune and hear. It listens to what it played and tells the AI.",
    run: "npx keyframery guitar",
    added: "2026-12-09",
    image: { src: "/labs/guitar/look/spruce.webp", width: 3280, height: 1340, alt: "A steel-string acoustic guitar with a spruce top, seen from above" },
  },
]

export const labPath = (lab: Lab) => `/labs/${lab.slug}`

export const labDate = (lab: Lab) =>
  new Date(`${lab.added}T00:00:00Z`).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
