import type { Language } from "./data/shared"

type Site = { siteUrl: string; basePath: string }
type SeoOptions = Site & { lang: Language }
type Entry = {
  title: Record<Language, string>
  description: string
  public?: boolean
  jsonLd?: Record<string, unknown>[]
}

const languages = ["en", "es", "ar"] as const
const locales: Record<Language, string> = { en: "en_US", es: "es_ES", ar: "ar" }
const entry = (en: string, es: string, ar: string, description: string): Entry => ({
  title: { en, es, ar }, description,
})

const entries: Record<string, Entry> = {
  "/crm/contacts": entry("Contacts", "Contactos", "جهات الاتصال",
    "Find clinic contacts, keep their account details current, and export filtered or selected contacts from the Larkspur sales workspace."),
  "/crm/contacts/:id": entry("Contact", "Contacto", "جهة اتصال",
    "Review a clinic contact's profile, sales conversations, deals, notes, tasks and email history in one place before your next follow-up."),
  "/crm/companies": entry("Companies", "Empresas", "الشركات",
    "Find the clinics and care networks in your Larkspur workspace by name, specialty or status, and see who owns each customer relationship."),
  "/crm/companies/:id": entry("Company", "Empresa", "شركة",
    "Review a clinic's profile, contact people, sales opportunities and recent customer activity together before planning your next conversation."),
  "/crm/deals": entry("Deals", "Negocios", "الصفقات",
    "Track Larkspur sales opportunities from discovery to close. Review deal value, compare stages and move opportunities through the pipeline."),
  "/crm/deals/:id": entry("Deal", "Negocio", "صفقة",
    "Review a sales opportunity's stage, expected close date, contacts, products and recent activity. Record the outcome when the deal closes."),
  "/crm/leads": entry("Leads", "Clientes potenciales", "العملاء المحتملون",
    "Find incoming clinic leads, see how they heard about Larkspur and track each inquiry from its first conversation through qualification."),
  "/crm/leads/:id": entry("Lead", "Cliente potencial", "عميل محتمل",
    "Review an individual clinic inquiry, qualify the lead and convert it to a contact and sales opportunity when the clinic is ready to proceed."),
  "/crm/activities": entry("Activities", "Actividades", "الأنشطة",
    "Review sales calls, meetings and notes across the Larkspur workspace. Log an interaction and connect it to the right clinic, contact or deal."),
  "/crm/activities/:id": entry("Activity", "Actividad", "نشاط",
    "Read a sales call, meeting or note in full, including who logged it, when it happened and which clinic, contact or deal it relates to."),
  "/wizards/deal": entry("Create deal", "Crear negocio", "إنشاء صفقة",
    "Create a sales opportunity step by step. Choose the clinic and owner, add the proposed products and review the deal before saving it."),
}

const fallback = entry("Workspace", "Espacio de trabajo", "مساحة العمل",
  "Frontdesk is the Larkspur workspace for managing clinic relationships, sales opportunities and the day-to-day work of a software team.")

function routePath(path: string) {
  return `/${path.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, "")}`
}

function lookup(path: string) {
  if (Object.hasOwn(entries, path)) return entries[path]
  const detail = path.replace(/\/[^/]+$/, "/:id")
  if (Object.hasOwn(entries, detail)) return entries[detail]
}

function address(path: string, { siteUrl, basePath }: Site, lang: Language) {
  const base = basePath.replace(/^\/+|\/+$/g, "")
  const url = new URL(`${base ? `/${base}` : ""}${path === "/" ? "" : path}` || "/", siteUrl)
  if (lang !== "en") url.searchParams.set("lang", lang)
  return url.toString()
}

function titleOf(entry: Entry, lang: Language) {
  return `${entry.title[lang]} · Larkspur`
}

/** Returns a title for routes with metadata, leaving other routes to the shell. */
export function frontdeskPageTitle(path: string, lang: Language) {
  const entry = lookup(routePath(path))
  return entry ? titleOf(entry, lang) : undefined
}

export function frontdeskSeo(path: string, options: SeoOptions) {
  const route = routePath(path)
  const entry = lookup(route) ?? fallback
  const { lang } = options
  const title = titleOf(entry, lang)
  const { description } = entry
  const canonical = address(route, options, lang)
  const alternateFor = (language: Language) => address(route, options, language)
  return {
    title,
    description,
    robots: entry.public ? "index, follow" : "noindex, nofollow",
    canonical,
    alternates: { en: alternateFor("en"), es: alternateFor("es"), ar: alternateFor("ar") },
    openGraph: { type: "website" as const, title, description, url: canonical, locale: locales[lang] },
    jsonLd: entry.jsonLd ?? [],
  }
}

/** Sitemap entries only include public routes. */
export function frontdeskSitemap(options: Site) {
  return Object.entries(entries)
    .filter(([path, entry]) => entry.public && !path.includes("/:"))
    .map(([path]) => ({ url: address(path, options, "en"), alternates: { languages: frontdeskSeo(path, { ...options, lang: "en" }).alternates } }))
}

/** Allow crawlers to receive each page's robots metadata. */
export function frontdeskRobots() {
  return { rules: { userAgent: "*", allow: "/" } }
}
