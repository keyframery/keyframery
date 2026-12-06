import { Inter } from "next/font/google"
import { notFound } from "next/navigation"

import { frontdeskSeo } from "@/templates/frontdesk/seo"
import { TemplateView } from "@site/components/templates/template-view"
import { pageMetadata } from "@site/lib/seo"
import { SITE } from "@site/lib/shared"
import { template, templates } from "@site/lib/templates"

/* `path` is the address inside a template that has pages of its own (an admin: /templates/backroom/orders/1042).
   A one-page template (a landing page) has nothing under it. */
type Props = {
  params: Promise<{ slug: string; path?: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function templatePath(path?: string[]) {
  return path?.length ? `/${path.map(encodeURIComponent).join("/")}` : "/"
}

async function frontdeskPath(path: string, searchParams: Props["searchParams"]) {
  const entries = await searchParams
  const query = new URLSearchParams()
  for (const [name, value] of Object.entries(entries)) {
    for (const entry of value === undefined ? [] : Array.isArray(value) ? value : [value]) query.append(name, entry)
  }
  return query.size ? `${path}?${query}` : path
}

// Inter with optical sizing: the Display cut at headline sizes, as on the site's own landing page.
const display = Inter({ subsets: ["latin"], axes: ["opsz"], variable: "--font-template", display: "swap" })

/** A template, full screen, with nothing of the site around it. The docs page embeds this route. */
export default async function Page({ params, searchParams }: Props) {
  const { slug, path } = await params
  const item = template(slug)
  if (!item || (path?.length && !item.pages)) notFound()
  const address = templatePath(path)
  const initialPath = slug === "frontdesk" ? await frontdeskPath(address, searchParams) : address
  return (
    <div className={`${display.variable} flex flex-1 flex-col`} style={{ "--rnd-font": "var(--font-template)" } as React.CSSProperties}>
      <TemplateView slug={item.slug} name={item.name} path={initialPath} />
    </div>
  )
}

export function generateStaticParams() {
  return templates.map(({ slug }) => ({ slug, path: [] }))
}

export async function generateMetadata({ params, searchParams }: Props) {
  const { slug, path } = await params
  const item = template(slug)
  if (!item || (path?.length && !item.pages)) notFound()
  if (slug === "frontdesk") {
    const basePath = "/templates/frontdesk"
    const seo = frontdeskSeo(await frontdeskPath(templatePath(path), searchParams), { siteUrl: SITE, basePath })
    return {
      title: { absolute: seo.title },
      description: seo.description,
      alternates: { canonical: seo.canonical, languages: seo.alternates },
      openGraph: seo.openGraph,
      robots: { index: false, follow: true },
    }
  }
  // The template's own docs page is the one to index; this is the page it shows.
  return { ...pageMetadata({ title: `${item.name}: live preview`, description: item.description, path: `/templates/${item.slug}` }), robots: { index: false, follow: true } }
}
