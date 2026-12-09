import { llms, loader } from "fumadocs-core/source"
import { metaSchema, pageSchema } from "fumadocs-core/source/schema"
import { defineDocs } from "fumadocs-mdx/macro"
import { z } from "zod"

import { renderDocMarkdown } from "./doc-markdown"
import { docsRoute } from "./shared"

/** A docs page's own questions: shown at the end of the page, in its FAQ structured data, in search and in llms.txt. */
export const faqSchema = z.array(z.object({ q: z.string(), a: z.string() }))

const docs = defineDocs({
  dir: "content/docs",
  docs: {
    schema: pageSchema.extend({
      /** The page's H1, when the sidebar's short `title` would be too vague on its own. */
      heading: z.string().optional(),
      /** The search-result title, when the sidebar's short `title` leaves out what people search for. */
      seoTitle: z.string().optional(),
      /** A shorter motion line for the search snippet, when `description` is too long to fit after the lead. */
      seoDescription: z.string().optional(),
      /** The first sentence of a component page's search snippet, with its keyword (content/seo-keywords.json). */
      seoLead: z.string().optional(),
      /** A component page: its slug, so the page can show the component's facts under the title. */
      component: z.string().optional(),
      /** A template page: its slug, so the page can show the live preview actions under the title. */
      template: z.string().optional(),
      faq: faqSchema.optional(),
    }),
    postprocess: { includeProcessedMarkdown: true },
  },
  meta: { schema: metaSchema },
})

export const source = loader({ baseUrl: docsRoute, source: docs.toFumadocsSource() })

export const docsLlms = llms(source, {
  renderPage: async (page) =>
    renderDocMarkdown({
      title: page.data.heading ?? page.data.title,
      url: page.url,
      description: page.data.description,
      body: await page.data.getText("processed"),
      faq: page.data.faq,
    }),
})
