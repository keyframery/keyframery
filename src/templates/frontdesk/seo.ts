/* Search metadata for Frontdesk routes. Pure TypeScript, no React, so the Vue and Svelte ports reuse it.
   Private screens stay out of search (noindex). Published blog posts also carry Article + BreadcrumbList data. */

import { posts, type Post } from "./data/content"
import type { Language } from "./data/shared"
import { team } from "./data/workspace"

const languages = ["en", "es", "ar"] as const
const locale = { en: "en_US", es: "es_ES", ar: "ar_SA" }
const languageIndex = { en: 0, es: 1, ar: 2 } as const

type Localized = readonly [english: string, spanish: string, arabic: string]
type SeoEntry = readonly [title: Localized, description: string | Localized]

/** Title (60 characters or fewer) and description (120-160) for each route, written for people. */
export const frontdeskSeoEntries = {
  "/team/hiring": [["Hiring", "Contratación", "التوظيف"], "Review open jobs and candidate progress, check which teams are hiring, and keep track of upcoming interviews in your Larkspur workspace."],
  "/team/hiring/new": [["Create job", "Crear vacante", "إنشاء وظيفة"], "Prepare a Larkspur job opening with its responsibilities, location, employment type, and hiring manager before adding it to the workspace."],
  "/team/hiring/:id": [["Job", "Vacante", "وظيفة"], "Review a job’s description, hiring team, and candidates, and follow the Larkspur recruiting pipeline from application through offer."],
  "/team/hiring/:id/edit": [["Edit job", "Editar vacante", "تحرير الوظيفة"], "Update a Larkspur job’s responsibilities, location, status, or hiring manager and review the opening before saving it to the workspace."],
  "/team/hiring/candidates/:id": [["Candidate", "Candidato", "مرشح"], "Review a candidate’s application, stage, contact details, and interview notes as part of the hiring process in your Larkspur workspace."],
  "/team/blog": [["Blog", "Blog", "المدوّنة"], "Review published posts, upcoming announcements, and editorial drafts, and manage articles about scheduling and clinic operations in Larkspur."],
  "/team/blog/new": [["Create post", "Crear publicación", "إنشاء منشور"], "Write a Larkspur update or guide, add an excerpt and tags, and prepare the article for review, publication, or scheduling in your workspace."],
  "/team/blog/:id": [["Post", "Publicación", "منشور"], "Read a Larkspur blog post about scheduling software or practice operations and check its author, topic, and current publishing status."],
  "/team/blog/:id/edit": [["Edit post", "Editar publicación", "تحرير المنشور"], "Update the title, excerpt, tags, and body of a Larkspur blog post, then review the article before saving it or changing its publishing status."],
  "/team/feed": [["Feed", "Novedades", "آخر المستجدات"], "Catch up on what your Larkspur team has shared, follow updates from coworkers, and see recent changes across the workspace in one place."],
  "/team/feed/:id": [["Feed entry", "Novedad", "مستجد"], "Read a team update and its replies, review related information, and follow the conversation with coworkers in the Larkspur workspace."],
  "/profiles/user": [["User profile", "Perfil de usuario", "ملف المستخدم"], "See how your name, role, contact details, and recent activity appear to others when they open your user profile in the Larkspur workspace."],
  "/profiles/user/:id": [["User profile", "Perfil de usuario", "ملف المستخدم"], "Get to know a teammate by checking their role, team, contact details, and recent contributions to work in the shared Larkspur workspace."],
  "/profiles/company": [["Company profile", "Perfil de empresa", "ملف الشركة"], "Review the organization behind your Larkspur workspace, including company details, contact information, and the teams working together."],
  "/profiles/company/:id": [["Company profile", "Perfil de empresa", "ملف الشركة"], "Get an overview of a clinic or care network, including its key contacts and workspace information, before coordinating work in Larkspur."],
  "/profiles/team": [["Team profile", "Perfil del equipo", "ملف الفريق"], "Meet the people in the Larkspur workspace, find teammates by role or department, and see how the team works across the organization."],
  "/wizards/onboarding": [["Onboarding", "Configuración inicial", "الإعداد الأولي"], "Set up a Larkspur workspace by inviting your team, connecting calendars, importing clinic contacts, and choosing the right plan for your practice."],
  "/dashboards/projects": [["Projects dashboard", "Panel de proyectos", "لوحة المشاريع"], "Review project status, deadlines, team workload, and remaining work across the clinic rollouts and internal projects in your Larkspur workspace."],
  "/dashboards/files": [["Files dashboard", "Panel de archivos", "لوحة الملفات"], "See how storage is used across your Larkspur workspace, find the most recently added files, and review documents shared with teammates."],
} as const satisfies Record<string, SeoEntry>

type RoutePattern = keyof typeof frontdeskSeoEntries
type SeoOptions = { siteUrl: string; basePath: string; lang?: Language }
type JsonLd = Record<string, unknown>
type PathInfo = { pathname: string; query: URLSearchParams; pattern?: RoutePattern; post?: Post }

const missing: SeoEntry = [["Page not found", "Página no encontrada", "الصفحة غير موجودة"], "The page you were looking for could not be found. Check the address or go back to the Larkspur workspace to continue where you left off."]

const dynamicPatterns = (Object.keys(frontdeskSeoEntries) as RoutePattern[])
  .filter((pattern) => pattern.includes("/:"))
  .map((pattern) => ({ pattern, segments: pattern.split("/") }))

export function frontdeskLanguage(value?: string | null): Language {
  return value === "es" || value === "ar" ? value : "en"
}

function pathInfo(path: string): PathInfo {
  const [address, query = ""] = path.split("#", 1)[0].split("?", 2)
  const pathname = `/${address.replace(/^\/+|\/+$/g, "")}`
  const params = new URLSearchParams(query)
  if (Object.hasOwn(frontdeskSeoEntries, pathname)) return { pathname, pattern: pathname as RoutePattern, query: params }

  const segments = pathname.split("/")
  const dynamic = dynamicPatterns.find(({ segments: route }) => route.length === segments.length &&
    route.every((part, i) => part.startsWith(":") ? !!segments[i] : part === segments[i]))
  if (!dynamic) return { pathname, query: params }

  if (dynamic.pattern === "/team/blog/:id") {
    let id: string
    try {
      id = decodeURIComponent(segments[dynamic.segments.indexOf(":id")])
    } catch {
      return { pathname, query: params }
    }
    const post = posts.find((entry) => entry.status === "published" && (entry.id === id || entry.slug === id))
    return { pathname: post ? `/team/blog/${encodeURIComponent(post.id)}` : pathname, pattern: dynamic.pattern, post, query: params }
  }
  return { pathname, pattern: dynamic.pattern, query: params }
}

function localized(value: string | Localized, lang: Language) {
  return typeof value === "string" ? value : value[languageIndex[lang]]
}

const entryFor = (info: PathInfo): SeoEntry => info.pattern ? frontdeskSeoEntries[info.pattern] : missing
const brand = (label: string) => `${label} · Larkspur`

function titleFor(info: PathInfo, lang: Language) {
  return brand(info.post?.title ?? localized(entryFor(info)[0], lang))
}

/** The document title for a path: the same string the server sends, so client navigation keeps them in step.
    Unknown paths return undefined and the shell keeps its own title. */
export function frontdeskPageTitle(path: string, lang?: Language) {
  const info = pathInfo(path)
  if (!info.pattern) return undefined
  return titleFor(info, lang ?? frontdeskLanguage(info.query.get("lang")))
}

function siteAddress({ siteUrl, basePath }: Omit<SeoOptions, "lang">, path: string, lang: Language) {
  const base = basePath.replace(/^\/+|\/+$/g, "")
  const normalized = `${base ? `/${base}` : ""}${path === "/" ? "" : path}` || "/"
  const url = new URL(new URL(siteUrl).origin)
  url.pathname = normalized
  if (lang !== "en") url.searchParams.set("lang", lang)
  return url.toString()
}

type Alternates = Record<Language, string> & { "x-default": string }

/** The page's address in each language, plus x-default (English) for every other visitor. */
function languageAddresses(path: string, options: Omit<SeoOptions, "lang">): Alternates {
  const en = siteAddress(options, path, "en")
  return { en, es: siteAddress(options, path, "es"), ar: siteAddress(options, path, "ar"), "x-default": en }
}

const schema = (type: string, properties: JsonLd): JsonLd => ({ "@context": "https://schema.org", "@type": type, ...properties })

/** A published post is an Article, with a breadcrumb back to the blog. */
function structuredData(info: PathInfo, options: SeoOptions & { lang: Language }, canonical: string): JsonLd[] {
  const { post } = info
  if (!post) return []
  const url = (path: string) => siteAddress(options, path, options.lang)
  const organization = { "@type": "Organization", name: "Larkspur", url: url("/") }
  const author = team.find(({ id }) => id === post.authorId)
  return [
    schema("Article", {
      headline: post.title, description: post.excerpt, url: canonical, mainEntityOfPage: canonical,
      dateModified: post.updatedAt, ...(post.publishedAt ? { datePublished: post.publishedAt } : {}),
      keywords: post.tags.join(", ") || undefined,
      author: author ? { "@type": "Person", name: author.name } : organization,
      publisher: organization, inLanguage: "en",
    }),
    schema("BreadcrumbList", {
      itemListElement: [
        { "@type": "ListItem", position: 1, name: localized(frontdeskSeoEntries["/team/blog"][0], options.lang), item: url("/team/blog") },
        { "@type": "ListItem", position: 2, name: post.title, item: canonical },
      ],
    }),
  ]
}

/** Everything a page's head needs. Every route here is part of the signed-in app, so all of them are noindex, nofollow. */
export function frontdeskSeo(path: string, options: SeoOptions) {
  const info = pathInfo(path)
  const lang = options.lang ?? frontdeskLanguage(info.query.get("lang"))
  const title = titleFor(info, lang)
  const description = info.post?.excerpt && info.post.excerpt.length >= 120 ? info.post.excerpt : localized(entryFor(info)[1], lang)
  const alternates = languageAddresses(info.pathname, options)
  const canonical = alternates[lang]
  const type = info.post ? "article" as const : "website" as const
  return {
    title,
    description,
    robots: "noindex, nofollow",
    canonical,
    alternates,
    openGraph: {
      title, description, url: canonical, siteName: "Larkspur", locale: locale[lang],
      alternateLocale: languages.filter((language) => language !== lang).map((language) => locale[language]), type,
    },
    jsonLd: structuredData(info, { ...options, lang }, canonical),
  }
}

export function serializeFrontdeskJsonLd(block: JsonLd) {
  return JSON.stringify(block).replace(/</g, "\\u003c")
}

/** Only public pages belong in a sitemap; none of these routes are public, so this list stays empty here. */
export function frontdeskSitemap(_options: Omit<SeoOptions, "lang">): { url: string; lastModified?: string; alternates: { languages: Alternates } }[] {
  return []
}

/** Crawlers must be able to read per-page noindex metadata. Protect private data with auth. */
export function frontdeskRobots() {
  return { rules: { userAgent: "*", allow: "/" } }
}
