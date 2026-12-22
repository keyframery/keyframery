import "../article.css"

import { Accordion, AccordionItem, AccordionHeader, AccordionTrigger, AccordionPanel } from "@/components/ui/accordion"
import { findNeighbour } from "fumadocs-core/page-tree"
import { DocsBody, DocsDescription, DocsPage, DocsTitle, MarkdownCopyButton, ViewOptionsPopover } from "fumadocs-ui/layouts/docs/page"
import { createRelativeLink } from "fumadocs-ui/mdx"
import { ArrowLeft, ArrowRight, LayoutGrid, Terminal } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { NewBadge } from "@site/components/docs/new-badge"
import { PageChips } from "@site/components/docs/page-chips"
import { TemplateActions } from "@site/components/templates/template-actions"
import { entries, entry } from "@site/lib/catalog"
import { getMDXComponents } from "@site/components/mdx"
import { firstPublished, lastChanged } from "@site/lib/dates"
import { getDocsNavigation } from "@site/lib/docs-navigation"
import { isNewDocsPage } from "@site/lib/new-releases"
import { breadcrumbData, docData, faqData, JsonLd, pageMetadata } from "@site/lib/seo"
import { getPageMarkdownUrl, gitConfig, url } from "@site/lib/shared"
import { source } from "@site/lib/source"
import { template as findTemplate } from "@site/lib/templates"
import { TITLE_PILOT } from "@site/lib/title-pilot"

type Props = { params: Promise<{ slug?: string[] }> }

/** `code` in a FAQ answer, as inline code. */
function inline(text: string) {
  return text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))
}

export default async function Page(props: Props) {
  const params = await props.params
  const page = source.getPage(params.slug)
  if (!page) notFound()

  const MDX = page.data.body
  const markdownUrl = getPageMarkdownUrl(page).url
  const heading = page.data.heading ?? page.data.title
  const intro = page.url === "/docs"
  const faq = page.data.faq ?? []
  const collection = page.slugs[0] === "interactions" ? "Interactions" : page.slugs[0] === "blocks" ? "Blocks" : undefined
  const demoSlug = collection ? page.slugs[1] : undefined
  const sections = page.data.component || demoSlug
    ? [{ title: "Preview", url: "#preview", depth: 2 }, { title: "Customize", url: "#customize", depth: 2 }, ...page.data.toc]
    : page.url === "/docs/components"
      ? [{ title: "Browse components", url: "#browse", depth: 2 }, ...page.data.toc]
      : page.data.toc
  const toc = faq.length ? [...sections, { title: "Questions", url: "#questions", depth: 2 }] : sections
  const { previous, next } = findNeighbour(getDocsNavigation(), page.url)
  const component = page.data.component
  const current = component ? entry(component) : undefined
  const template = page.data.template ? findTemplate(page.data.template) : undefined
  const related = current ? entries.filter((candidate) => candidate.slug !== current.slug && candidate.group === current.group).slice(0, 3) : []
  // Component pages are generated from the component's source, so "edit this page" points there.
  const githubPath = component
    ? `src/components/ui/${component}.tsx`
    : template
      ? `src/templates/${template.slug}/${template.slug}.tsx`
      : page.path === "installation/svelte.mdx" ? "content/framework-guides/svelte.mdx" : `content/docs/${page.path}`
  const parent = page.slugs.length > 1 ? source.getPage(page.slugs.slice(0, -1)) : undefined
  const pages = [
    { item: previous, label: "Previous", Icon: ArrowLeft },
    { item: next, label: "Next", Icon: ArrowRight },
  ]
  const title = intro ? "Get started with Keyframery" : template || (component && !page.data.seoLead) ? page.data.title : heading
  const split = component || template || collection || page.url === "/docs/components" || page.url === "/docs/templates"
  return (
    <DocsPage toc={toc} full={page.data.full} data-component={component} className={component || template || collection ? "max-w-none" : undefined} breadcrumb={{ enabled: false }} footer={{ enabled: false }}>
      <JsonLd data={docData({ path: page.url, headline: heading, description: page.data.description ?? "", datePublished: firstPublished(page.url), dateModified: lastChanged(page.url), image: `/og/docs/${[...page.slugs, "image.png"].join("/")}` })} />
      <JsonLd
        data={breadcrumbData([
          { name: "Keyframery", path: "/" },
          { name: "Docs", path: "/docs" },
          ...(component ? [{ name: "Components", path: "/docs/components" }] : []),
          ...(template ? [{ name: "Templates", path: "/docs/templates" }] : []),
          ...(collection && parent ? [{ name: collection, path: parent.url }] : []),
          ...(page.url !== "/docs" ? [{ name: page.data.title, path: page.url }] : []),
        ])}
      />
      {faq.length > 0 && <JsonLd data={faqData(faq.map(({ q, a }) => ({ q, text: a.replaceAll("`", "") })))} />}
      <header className="kf-article-header">
        <div className="kf-article-tools">
          <nav className="kf-article-path" aria-label="Breadcrumb">
            {intro ? <Link href="/">Keyframery</Link> : <Link href="/docs">Docs</Link>}
            {parent && (
              <Link href={parent.url}>{component ? "Components" : template ? "Templates" : collection ?? parent.data.title}</Link>
            )}
            <span aria-current="page">{page.data.title}</span>
          </nav>
          <div className="kf-article-actions">
            <div>
              <MarkdownCopyButton markdownUrl={markdownUrl} title="Copy Markdown" />
              <ViewOptionsPopover title="Open page options" markdownUrl={markdownUrl} githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/${githubPath}`} />
            </div>
            <div>
              {pages.map(({ item, label, Icon }) => item && (
                <Link
                  key={label}
                  href={item.url}
                  aria-label={`${label}: ${typeof item.name === "string" ? item.name : ""}`.trim()}
                  title={typeof item.name === "string" ? item.name : label}
                >
                  <Icon aria-hidden className="size-3.5" />
                </Link>
              ))}
            </div>
          </div>
        </div>
        <div className="kf-article-summary" data-split={split ? "" : undefined}>
          <div>
            <div className="kf-article-title">
              <DocsTitle>{title}</DocsTitle>
              {isNewDocsPage(page.url) && <NewBadge size="regular" />}
              {template && <span className="kf-article-price">{template.price}</span>}
            </div>
            {(component || demoSlug) && <PageChips slug={component ?? demoSlug!} block={collection === "Blocks"} />}
            {template && <div className="mt-4"><TemplateActions slug={template.slug} /></div>}
          </div>
          <DocsDescription>{page.data.description}</DocsDescription>
        </div>
        {intro && (
          <nav aria-label="Get started" className="kf-doc-start">
            <Link href="/docs/installation"><Terminal aria-hidden className="size-4" />Installation</Link>
            <Link href="/docs/components"><LayoutGrid aria-hidden className="size-4" />Browse components</Link>
          </nav>
        )}
        {template && (
          <ul aria-label="At a glance" className="kf-article-facts">
            {Array.from(new Set([template.kind, ...template.facts.slice(1)])).map((fact) => <li key={fact}>{fact}</li>)}
          </ul>
        )}
      </header>
      <DocsBody className="kf-article-body">
        <MDX components={getMDXComponents({ a: createRelativeLink(source, page) })} />
        {faq.length > 0 && (
          <section aria-labelledby="questions" className="kf-article-faq">
            <h2 id="questions">Questions</h2>
            <Accordion className="not-prose" multiple>
              {faq.map(({ q, a }) => (
                <AccordionItem key={q} value={q}>
                  <AccordionHeader><AccordionTrigger>{q}</AccordionTrigger></AccordionHeader>
                  <AccordionPanel keepMounted><p>{inline(a)}</p></AccordionPanel>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        )}
        {related.length > 0 && (
          <section aria-labelledby="related-components" className="not-prose kf-article-related">
            <div>
              <h2 id="related-components">More in {current?.group}</h2>
              <Link href="/docs/components">All components <ArrowRight aria-hidden className="size-3.5" /></Link>
            </div>
            <div>
              {related.map((candidate) => (
                <Link key={candidate.slug} href={`/docs/components/${candidate.slug}`}>
                  <strong>{candidate.name} <ArrowRight aria-hidden className="size-4" /></strong>
                  <span>{candidate.description}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </DocsBody>
      <nav aria-label="Documentation pages" className="kf-article-pager">
        {pages.map(({ item, label, Icon }) => item && (
          <Link key={label} href={item.url} rel={label === "Previous" ? "prev" : "next"}>
            <span><Icon aria-hidden className="size-3.5" />{label}</span>
            <strong>{item.name}</strong>
            {item.description && <span>{item.description}</span>}
          </Link>
        ))}
      </nav>
    </DocsPage>
  )
}

export function generateStaticParams() {
  return source.generateParams()
}

/**
 * Google shows about 60 characters of a title, " | Keyframery" included.
 * Pages in the title pilot (site/lib/title-pilot.ts) name shadcn as well: "for shadcn & UI SDK", or "for shadcn"
 * when the component isn't built on UI SDK.
 */
function componentTitle(name: string, forSdk: string, slug: string) {
  const audience = TITLE_PILOT.has(slug) ? (forSdk ? " for shadcn & UI SDK" : " for shadcn") : forSdk
  const full = `Animated React ${name}${audience}`
  return full.length + " | Keyframery".length <= 60 ? full : `Animated ${name}${audience}`
}

/**
 * "<Name> component for Vercel's UI SDK, animated in plain CSS." plus the page's motion line, kept under
 * 160 characters. A long motion line is cut at its last full sentence or clause that fits, never mid-word.
 */
function componentDescription(name: string, forSdk: string, motion: string, seoLead?: string) {
  const lead = seoLead ?? (forSdk ? `${name} component for Vercel's UI SDK, animated in plain CSS.` : `Animated React ${name.toLowerCase()} component, in plain CSS.`)
  const max = 160
  let text = `${lead} ${motion}`.trim()
  const install = " Install it with one shadcn command."
  if (text.length + install.length <= max) return text + install
  if (text.length <= max) return text
  const room = text.slice(0, max - 1)
  const stop = Math.max(room.lastIndexOf(". "), room.lastIndexOf(", "), room.lastIndexOf("; "))
  if (stop > lead.length + 40) return room.slice(0, stop).replace(/[,;]$/, "") + "."
  text = room.slice(0, room.lastIndexOf(" ")).replace(/[,;:]$/, "")
  return `${text}…`
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const page = source.getPage(params.slug)
  if (!page) notFound()
  const component = page.data.component
  // "for UI SDK" when the component wraps a UI SDK part or is defined on UI SDK's core.
  const built = component ? entry(component) : undefined
  const forSdk = built?.sdk || built?.core ? " for UI SDK" : ""
  const metadata = pageMetadata({
    // Component pages lead with what people search for: an animated <component> for UI SDK.
    // "React" next to "UI SDK": several other products are also called a UI SDK.
    title: page.data.seoTitle ?? (component ? componentTitle(page.data.title, forSdk, component) : page.data.title),
    description: component ? componentDescription(page.data.title, forSdk, page.data.seoDescription ?? page.data.description ?? "", page.data.seoLead) : (page.data.description ?? ""),
    path: page.url,
    image: `/og/docs/${[...page.slugs, "image.png"].join("/")}`,
  })
  // The same page as Markdown, for AI tools that look for it.
  return { ...metadata, alternates: { ...metadata.alternates, types: { "text/markdown": `${url(page.url)}.mdx` } } }
}
