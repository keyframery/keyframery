import { peopleTitles } from "./people-titles"

type Language = "en" | "es" | "ar"
type SeoLocation = { siteUrl: string; basePath?: string }
type SeoOptions = SeoLocation & { lang?: Language }
type JsonLd = Record<string, unknown>
type SeoEntry = {
  pattern: string
  title: keyof typeof peopleTitles
  description: string
}

const entries: SeoEntry[] = [
  { pattern: "/team/users", title: "Users", description: "Find teammates and review their roles, departments and account status in the Larkspur workspace. Switch between a directory table and profile cards." },
  { pattern: "/team/users/new", title: "Create user", description: "Add a teammate to the Larkspur workspace and set their account details, department and access role so they can get started with the right tools." },
  { pattern: "/team/users/:id/edit", title: "Edit user", description: "Update a teammate’s contact information, department and account details in Larkspur. Review their current workspace access before saving changes." },
  { pattern: "/team/users/:id", title: "User", description: "Review a teammate’s account information, security status, recent activity and effective workspace permissions in one place in the Larkspur directory." },
  { pattern: "/team/roles", title: "Roles & permissions", description: "See the roles in your Larkspur workspace, find out who holds each one and create or duplicate roles to give teammates access to the work they need." },
  { pattern: "/team/roles/:id", title: "Role", description: "Review a Larkspur role’s read and write permissions for each workspace area. Manage the people assigned to the role and update its access rules." },
  { pattern: "/billing/invoices", title: "Invoices", description: "Find invoices by client or payment status, review paid and outstanding totals, and open each record to follow up on billing in your Larkspur workspace." },
  { pattern: "/billing/invoices/new", title: "Create invoice", description: "Build an invoice for a Larkspur client. Choose the billing contact, add line items, tax and discounts, and review the total before saving a draft." },
  { pattern: "/billing/invoices/:id/edit", title: "Edit invoice", description: "Revise the client, line items, due date, tax or discount on a Larkspur invoice and check the updated total before saving your billing changes." },
  { pattern: "/billing/invoices/:id/preview", title: "Invoice preview", description: "Review the customer-facing copy of a Larkspur invoice, including payment details and itemized charges. Print a copy or download the document as a PDF." },
  { pattern: "/billing/invoices/:id", title: "Invoice", description: "Review invoice totals, line items and payment status. Send a draft, record payment or open the printable copy from your Larkspur billing workspace." },
  { pattern: "/billing/subscriptions", title: "Subscriptions", description: "Review customer plans, renewals and subscription status across your Larkspur workspace, with current monthly recurring revenue and a plan breakdown." },
  { pattern: "/billing/subscriptions/:id", title: "Subscription", description: "Review a customer’s Larkspur plan, billing interval, renewal date and recurring revenue. Preview how a plan or status change affects monthly revenue." },
  { pattern: "/support/tickets", title: "Tickets", description: "Triage the Larkspur support queue by status, priority, channel, assignee and response deadline. Open a ticket to see its conversation and next steps." },
  { pattern: "/support/tickets/:id", title: "Ticket", description: "Read the customer conversation and team notes for a Larkspur ticket. Draft a reply, assign an owner or update the case as the team makes progress." },
  { pattern: "/dashboards/support", title: "Support dashboard", description: "Track the Larkspur support queue, first response time, service commitments and customer satisfaction. Explore volume by channel and find cases to triage." },
]

function routePath(path: string) {
  return `/${path.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, "")}`
}

function frontdeskSeoEntry(path: string) {
  const parts = routePath(path).split("/")
  return entries.find(({ pattern }) => {
    const segments = pattern.split("/")
    return segments.length === parts.length && segments.every((segment, index) => segment.startsWith(":") || segment === parts[index])
  })
}

export function frontdeskSeoTitle(path: string, lang: Language) {
  const title = frontdeskSeoEntry(path)?.title
  if (!title) return undefined
  const label = lang === "en" ? title : peopleTitles[title][lang === "es" ? 0 : 1]
  return `${label} · Larkspur`
}

export function frontdeskSeo(path: string, { siteUrl, basePath = "/admin", lang = "en" }: SeoOptions) {
  const cleanPath = routePath(path)
  const base = routePath(basePath)
  const entry = frontdeskSeoEntry(cleanPath)
  const title = frontdeskSeoTitle(cleanPath, lang) ?? "Frontdesk · Larkspur"
  const description = entry?.description ?? "Manage the Larkspur workspace, from clinic customer records and billing to support conversations, team access and day-to-day collaboration."
  const address = `${base === "/" ? "" : base}${cleanPath === "/" ? "" : cleanPath}` || "/"
  const url = (language: Language) => new URL(`${address}${language === "en" ? "" : `?lang=${language}`}`, siteUrl).href
  const canonical = url(lang)
  const alternates = { en: url("en"), es: url("es"), ar: url("ar") }
  const jsonLd: JsonLd[] = []
  return {
    title,
    description,
    robots: "noindex, nofollow",
    canonical,
    alternates,
    openGraph: { type: "website" as const, title, description, url: canonical, siteName: "Larkspur", locale: lang },
    jsonLd,
  }
}

export function frontdeskSitemap(_location: SeoLocation): { url: string; alternates: { languages: Record<Language, string> } }[] {
  return []
}

export function frontdeskRobots() {
  // Allow crawlers to read the noindex directive on private pages.
  return { rules: { userAgent: "*", allow: "/" } }
}
