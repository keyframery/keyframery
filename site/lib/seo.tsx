/* Search and social metadata, and the structured data (JSON-LD) that search and AI engines read. */

import type { Metadata } from "next"

import { REPO, SITE, SITE_NAME, TAGLINE, url } from "./shared"

/** The maker, with the same @id as the Person on his author page, so engines see one person everywhere. */
const MAKER_PAGE = `${SITE}/authors/briyan-hingrajiya`
const MAKER = { "@type": "Person", "@id": `${MAKER_PAGE}#person`, name: "Briyan Hingrajiya", url: MAKER_PAGE, sameAs: ["https://x.com/briyan_dev", "https://github.com/BriyanPatel"] }

/** A day from frontmatter as a full timestamp (09:00 in Ahmedabad), which Google prefers to a bare date. */
export const isoTime = (day: string) => `${day}T09:00:00+05:30`
const ORG_ID = `${SITE}/#organization`
const WEBSITE_ID = `${SITE}/#website`

/** Version the URL when the cover changes so link previewers fetch the new image. */
export const SITE_IMAGE = { url: "/og/keyframery-ui-v1.png", width: 1200, height: 630, alt: "Keyframery: animated UI SDK components, with tabs, a price slider and notification switches" }

/**
 * Title, description, canonical URL and social tags for one page. A page's openGraph replaces the layout's whole,
 * so it is built complete here. `title` gets " | Keyframery" from the layout's template; `absolute` doesn't.
 */
export function pageMetadata({
  title,
  absolute,
  description,
  path,
  markdown,
  image,
  article,
  imageAlt,
}: {
  title?: string
  absolute?: string
  description: string
  path: string
  markdown?: string
  /** This page's own social image; the site image otherwise. */
  image?: string
  /** A blog post: its social card says article, with its dates, author page and tags. */
  article?: { published: string; updated?: string; authorUrl: string; tags: string[] }
  /** What the social image shows, for people who can't see it. Defaults to the page title. */
  imageAlt?: string
}): Metadata {
  const shown = absolute ?? `${title} | ${SITE_NAME}`
  const images = image ? { url: image, width: 1200, height: 630, alt: imageAlt ?? shown } : SITE_IMAGE
  const og = article
    ? { type: "article" as const, publishedTime: isoTime(article.published), modifiedTime: isoTime(article.updated ?? article.published), authors: [article.authorUrl], tags: article.tags }
    : { type: "website" as const }
  return {
    title: absolute ? { absolute } : title,
    description,
    alternates: { canonical: url(path), ...(markdown ? { types: { "text/markdown": url(markdown) } } : {}) },
    openGraph: { ...og, siteName: SITE_NAME, url: url(path), title: shown, description, images },
    twitter: { card: "summary_large_image", creator: "@briyan_dev", title: shown, description, images },
  }
}

export function JsonLd({ data }: { data: object }) {
  // "<" escaped so text in the data can't close the script tag.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
}

const graph = (...nodes: object[]) => ({ "@context": "https://schema.org", "@graph": nodes })

/** On every page: who publishes the site. */
export const siteData = () =>
  graph(
    {
      "@type": "Organization",
      "@id": ORG_ID,
      name: SITE_NAME,
      url: SITE,
      description: TAGLINE,
      logo: { "@type": "ImageObject", url: `${SITE}/apple-icon.png`, width: 180, height: 180 },
      // Profiles that are Keyframery itself, so engines tie the brand name to one entity.
      sameAs: [REPO, "https://github.com/keyframery", "https://www.npmjs.com/package/keyframery", "https://www.producthunt.com/posts/keyframery"],
      founder: MAKER,
      contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: "briyan@keyframery.com", availableLanguage: "en" },
    },
    { "@type": "WebSite", "@id": WEBSITE_ID, name: SITE_NAME, alternateName: "Keyframery UI", url: SITE, description: TAGLINE, inLanguage: "en", publisher: { "@id": ORG_ID } },
  )

/** On the home page: the project itself. */
export const projectData = (description: string) =>
  graph({
    "@type": "SoftwareSourceCode",
    "@id": `${SITE}/#software`,
    name: SITE_NAME,
    description,
    url: SITE,
    codeRepository: REPO,
    mainEntityOfPage: SITE,
    isPartOf: { "@id": WEBSITE_ID },
    programmingLanguage: "TypeScript",
    runtimePlatform: "Browser",
    license: "https://opensource.org/licenses/MIT",
    author: MAKER,
    publisher: { "@id": ORG_ID },
  })

export const faqData = (questions: { q: string; text: string }[]) =>
  graph({
    "@type": "FAQPage",
    mainEntity: questions.map(({ q, text }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text } })),
  })

/** Home > Docs > (Components >) page, for the search result's breadcrumb trail. */
export const breadcrumbData = (trail: { name: string; path: string }[]) =>
  graph({
    "@type": "BreadcrumbList",
    itemListElement: trail.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: url(t.path) })),
  })

/** On a docs page. */
export const docData = ({ path, headline, description, datePublished, dateModified, image }: { path: string; headline: string; description: string; datePublished?: string; dateModified?: string; image?: string }) =>
  graph({
    "@type": "TechArticle",
    "@id": `${url(path)}#article`,
    headline,
    description,
    url: url(path),
    mainEntityOfPage: url(path),
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
    ...(image ? { image: { "@type": "ImageObject", url: url(image), width: 1200, height: 630 } } : {}),
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    author: MAKER,
    publisher: { "@id": ORG_ID },
  })

/* ---------------------------------------------------------------- Blog and authors */

type Author = { name: string; slug: string; sameAs: string[]; role: string; bio: string; knowsAbout: string[]; image?: string; homeLocation?: string }
const authorUrl = (a: Author) => url(`/authors/${a.slug}`)
/** One Person per author, with a stable @id on their page, so every post and the profile describe the same entity. */
const person = (a: Author) => ({
  "@type": "Person",
  "@id": `${authorUrl(a)}#person`,
  name: a.name,
  url: authorUrl(a),
  sameAs: a.sameAs,
  jobTitle: a.role,
  description: a.bio,
  knowsAbout: a.knowsAbout,
  worksFor: { "@id": ORG_ID },
  ...(a.homeLocation ? { homeLocation: { "@type": "Place", name: a.homeLocation } } : {}),
  ...(a.image ? { image: `${SITE}${a.image}` } : {}),
})

/** On an author's page: the profile and who it's about. */
export const authorPageData = (a: Author, posts: { path: string; headline: string }[]) =>
  graph(
    {
      "@type": "ProfilePage",
      "@id": `${authorUrl(a)}#page`,
      url: authorUrl(a),
      name: `${a.name} | ${SITE_NAME}`,
      inLanguage: "en",
      isPartOf: { "@id": WEBSITE_ID },
      mainEntity: { "@id": `${authorUrl(a)}#person` },
      hasPart: posts.map((p) => ({ "@id": `${url(p.path)}#article` })),
    },
    person(a),
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { name: SITE_NAME, item: SITE },
        { name: "Blog", item: url("/blog") },
        { name: a.name, item: authorUrl(a) },
      ].map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
    },
  )

/** On a blog post: the article (with its dates, length and short answer), who wrote it, and where it sits. */
export const blogPostData = (p: {
  path: string
  headline: string
  description: string
  image: string
  published: string
  updated?: string
  author: Author
  words: number
  minutes: number
  tldr: string[]
  tags: string[]
  sources: { title: string; url: string }[]
  about: string[]
}) =>
  graph(
    {
      "@type": "BlogPosting",
      "@id": `${url(p.path)}#article`,
      headline: p.headline,
      description: p.description,
      abstract: p.tldr.join(" "),
      url: url(p.path),
      mainEntityOfPage: { "@type": "WebPage", "@id": url(p.path) },
      image: { "@type": "ImageObject", url: p.image, width: 1200, height: 630 },
      datePublished: isoTime(p.published),
      dateModified: isoTime(p.updated ?? p.published),
      wordCount: p.words,
      timeRequired: `PT${p.minutes}M`,
      keywords: p.tags.join(", "),
      inLanguage: "en",
      author: person(p.author),
      publisher: { "@id": ORG_ID },
      isPartOf: { "@type": "Blog", "@id": `${SITE}/blog#blog` },
      about: p.about.map((name) => ({ "@type": "Thing", name })),
      mentions: [{ "@type": "SoftwareSourceCode", "@id": `${SITE}/#software`, name: SITE_NAME, url: SITE, codeRepository: REPO }],
      ...(p.sources.length ? { citation: p.sources.map((s) => ({ "@type": "CreativeWork", name: s.title, url: s.url })) } : {}),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { name: SITE_NAME, item: SITE },
        { name: "Blog", item: url("/blog") },
        { name: p.headline, item: url(p.path) },
      ].map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
    },
  )

/** On the blog's index: the blog and its posts. */
export const blogIndexData = (posts: { path: string; headline: string; published: string; updated?: string }[]) =>
  graph(
    {
      "@type": "Blog",
      "@id": `${SITE}/blog#blog`,
      name: `${SITE_NAME} blog`,
      url: url("/blog"),
      inLanguage: "en",
      publisher: { "@id": ORG_ID },
      isPartOf: { "@id": WEBSITE_ID },
      blogPost: posts.map((p) => ({
        "@type": "BlogPosting",
        "@id": `${url(p.path)}#article`,
        headline: p.headline,
        url: url(p.path),
        datePublished: isoTime(p.published),
        dateModified: isoTime(p.updated ?? p.published),
      })),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { name: SITE_NAME, item: SITE },
        { name: "Blog", item: url("/blog") },
      ].map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
    },
  )
