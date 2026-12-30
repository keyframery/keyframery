import { entries } from "@site/lib/catalog"
import { SITE } from "@site/lib/shared"
import { allPosts } from "@site/lib/blog"
import { docsLlms } from "@site/lib/source"

export const revalidate = false

const HEADER = `# Keyframery

> Keyframery is an MIT-licensed library of ${entries.length} UI SDK components for React, Vue, Svelte, Solid and Web Components. The default build uses plain CSS. The optional Motion build keeps the same parts and props. Five motion styles are available. Subtle is the default, followed by Calm, Springy, Snappy and Playful. Agent view shows the labels, state and actions exposed by each component through UI SDK.

## Start here

- [UI SDK component map](${SITE}/docs/ui-sdk.mdx)
- [Using UI SDK with shadcn/ui](${SITE}/blog/ui-sdk-with-shadcn.md)
- [Install for React](${SITE}/docs/installation.mdx) with shadcn
- [Install for Vue](${SITE}/docs/installation/vue.mdx) with shadcn-vue
- [Install for Svelte](${SITE}/docs/installation/svelte.mdx) with shadcn-svelte
- [Install for Solid](${SITE}/docs/installation/solid.mdx) with npx shadcn@latest add https://keyframery.com/r/solid/tabs.json
- [Install Web Components](${SITE}/docs/installation/web.mdx) with npx keyframery add tabs --web
- [Inspect a component with Agent view](${SITE}/docs/agent-view.mdx)
- [Choose CSS or Motion](${SITE}/docs/motion-engine.mdx)

## Resources

- Full docs in one file: ${SITE}/llms-full.txt
- Every docs page is also Markdown: add .mdx to its URL (or send Accept: text/markdown)
- Home page as Markdown: ${SITE}/index.md
- Skill for coding agents: ${SITE}/.well-known/agent-skills/keyframery/SKILL.md (in Claude Code: /plugin marketplace add keyframery/keyframery)
- Theme builder: ${SITE}/create (a preset installs with npx shadcn add @keyframery/preset-<code>; docs: ${SITE}/docs/presets.mdx)
- Registry index: ${SITE}/r/registry.json
- Source: https://github.com/keyframery/keyframery`

/** Fumadocs' index lists sections as bold bullets with site-relative links. llms.txt expects "##" sections and absolute links to the Markdown versions. */
function normalize(index: string) {
  return index
    .replace(/^# .*\n/, "")
    .replace(/^- \*\*(.+?)\*\*$/gm, "## $1\n")
    .replace(/\]\((\/docs[^)]*)\)/g, (_, path: string) => `](${SITE}${path}.mdx)`)
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

export async function GET() {
  const blog = `## Blog\n\n${allPosts().map((p) => `- [${p.data.title}](${SITE}${p.url}.md): ${p.data.description}`).join("\n")}`
  return new Response(`${HEADER}\n\n${normalize(await docsLlms.index())}\n\n${blog}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
