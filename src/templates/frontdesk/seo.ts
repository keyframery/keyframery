/** Metadata for the scoped Frontdesk routes. Safe to import from a server or another framework. */
import type { Language } from "./data/shared"

type SeoEntry = {
  pattern: string
  title: Record<Language, string>
  description: string
  index?: boolean
  jsonLd?: readonly Record<string, unknown>[]
}

const entries: SeoEntry[] = [
  {
    pattern: "/calendar",
    title: { en: "Calendar", es: "Calendario", ar: "التقويم" },
    description: "See your Larkspur schedule across personal, team and clinic calendars. Review appointments by month, week, day or agenda and plan upcoming events.",
  },
  {
    pattern: "/calendar/calendars/:id",
    title: { en: "Clinic & team calendars", es: "Calendarios de equipo y clínicas", ar: "تقويمات الفريق والعيادات" },
    description: "Open a single Larkspur calendar to see the appointments and meetings it contains, review availability and plan the next clinic or team event.",
  },
  {
    pattern: "/calendar/:id",
    title: { en: "Calendar event", es: "Evento del calendario", ar: "حدث التقويم" },
    description: "Review the time, location and attendees for a Larkspur event. Update the schedule or add details before your team or clinic meets.",
  },
  {
    pattern: "/tasks",
    title: { en: "Tasks", es: "Tareas", ar: "المهام" },
    description: "Organize work on Larkspur task boards. Review what is planned, in progress or ready for review, and move tasks as your team completes them.",
  },
  {
    pattern: "/tasks/todo",
    title: { en: "Todo list", es: "Lista de pendientes", ar: "قائمة المهام" },
    description: "Find the next task on your Larkspur todo list. Filter by project, status, priority or assignee, and mark finished work complete.",
  },
  {
    pattern: "/tasks/boards/:id",
    title: { en: "Task board", es: "Tablero de tareas", ar: "لوحة المهام" },
    description: "Open a Larkspur Kanban board to see the status of each task and keep work moving from the backlog through review and completion.",
  },
  {
    pattern: "/tasks/:id",
    title: { en: "Task details", es: "Detalles de la tarea", ar: "تفاصيل المهمة" },
    description: "Open a Larkspur task to review its assignees, due date, checklist, comments and attachments, or update its details as the work progresses.",
  },
  {
    pattern: "/projects",
    title: { en: "Projects", es: "Proyectos", ar: "المشاريع" },
    description: "Browse Larkspur projects by status and keep track of clinic rollouts, product updates and deadlines. Create a project to coordinate new work.",
  },
  {
    pattern: "/projects/:id",
    title: { en: "Project details", es: "Detalles del proyecto", ar: "تفاصيل المشروع" },
    description: "Follow a Larkspur project from its overview, then open its tasks, files, team or activity to see what has changed and who is involved.",
  },
  {
    pattern: "/files",
    title: { en: "Files", es: "Archivos", ar: "الملفات" },
    description: "Browse, upload and share files in the Larkspur workspace. Organize clinic materials in folders and track how much storage the team uses.",
  },
  {
    pattern: "/files/folders/:id",
    title: { en: "File folder", es: "Carpeta de archivos", ar: "مجلد الملفات" },
    description: "Open a Larkspur folder to find related files and subfolders. Browse the contents as a list or grid and add files for the rest of the team.",
  },
  {
    pattern: "/files/:id",
    title: { en: "File preview", es: "Vista previa del archivo", ar: "معاينة الملف" },
    description: "Preview a Larkspur workspace file, check its owner and sharing permissions, or download a copy when the file has content attached.",
  },
]

type SiteOptions = { siteUrl: string; basePath?: string }
type SeoOptions = SiteOptions & { lang?: Language }

const languages: Language[] = ["en", "es", "ar"]
const cleanPath = (path: string) => "/" + path.replace(/^\/+|\/+$/g, "")
const absolute = (path: string, { siteUrl, basePath = "/admin" }: SiteOptions) =>
  new URL(cleanPath(cleanPath(basePath) + cleanPath(path)), siteUrl).href

function entryFor(path: string) {
  const parts = cleanPath(path.split(/[?#]/, 1)[0]).split("/")
  return entries.find(({ pattern }) => {
    const segments = pattern.split("/")
    return segments.length === parts.length && segments.every((segment, index) =>
      segment === parts[index] || (segment.startsWith(":") && !!parts[index]),
    )
  })
}

export function frontdeskPageTitle(path: string, lang: Language = "en") {
  const entry = entryFor(path)
  return entry ? `${entry.title[lang]} · Larkspur` : undefined
}

export function frontdeskSeo(path: string, options: SeoOptions) {
  const lang = options.lang ?? "en"
  const entry = entryFor(path)
  const title = frontdeskPageTitle(path, lang) ?? "Larkspur"
  const description = entry?.description ?? "Larkspur is the workspace for clinic scheduling teams to coordinate appointments, manage their work and keep track of shared records."
  const canonical = absolute(path.split(/[?#]/, 1)[0], options)
  const alternates = Object.fromEntries(languages.map((language) => {
    const url = new URL(canonical)
    url.searchParams.set("lang", language)
    return [language, url.href]
  })) as Record<Language, string>
  return {
    title,
    description,
    robots: entry?.index ? "index, follow" : "noindex, nofollow",
    canonical,
    alternates,
    openGraph: { title, description, url: canonical, siteName: "Larkspur", type: "website" as const, locale: lang },
    jsonLd: entry?.jsonLd ?? [],
  }
}

export function frontdeskSitemap(options: SiteOptions) {
  return entries.filter(({ index, pattern }) => index && !pattern.includes(":")).map(({ pattern }) => {
    const { canonical, alternates } = frontdeskSeo(pattern, options)
    return { url: canonical, alternates: { languages: alternates } }
  })
}

/** Allow crawlers to read each page's noindex directive. Only public entries belong in the sitemap. */
export function frontdeskRobots() {
  return { rules: { userAgent: "*", allow: "/" } }
}
