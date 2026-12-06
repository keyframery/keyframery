// Metadata for the template's own routes. The Keyframery preview has a separate robots policy.
import type { Language } from "./data/shared"

type LocaleCopy = { title: string; description: string }
type SeoEntry = Record<Language, LocaleCopy> & {
  public?: boolean
  jsonLd?: (url: string) => Record<string, unknown>[]
}
type SeoOptions = { siteUrl: string; basePath: string; lang?: Language }

const entries: Record<string, SeoEntry> = {
  "/mail": {
    en: { title: "Mail", description: "Organize clinic email in the Larkspur workspace. Search conversations, track unread messages, apply labels, and manage drafts and attachments." },
    es: { title: "Correo", description: "Organiza el correo de las clínicas en Larkspur. Busca conversaciones, revisa mensajes sin leer, aplica etiquetas y gestiona borradores y adjuntos." },
    ar: { title: "البريد", description: "نظّم بريد العيادات في مساحة عمل لاركسبور. ابحث في المحادثات، وتابع الرسائل غير المقروءة، وأضف تصنيفات، وأدر المسودات والمرفقات من مكان واحد." },
  },
  "/mail/:id": {
    en: { title: "Mail thread", description: "Review a clinic email conversation in Larkspur, download its attachments, and respond or forward the message from the same workspace inbox." },
    es: { title: "Conversación de correo", description: "Revisa una conversación con una clínica en Larkspur, descarga los adjuntos y responde o reenvía el mensaje desde la bandeja de entrada." },
    ar: { title: "محادثة بريدية", description: "راجع محادثة بريدية مع إحدى العيادات في لاركسبور، ونزّل المرفقات، وأرسل ردًا أو أعد توجيه الرسالة من صندوق الوارد في مساحة العمل نفسها." },
  },
  "/chat": {
    en: { title: "Chat", description: "Find team channels and direct messages in the Larkspur workspace. Catch up on unread discussions and find the right conversation for a clinic handoff." },
    es: { title: "Chat", description: "Encuentra los canales del equipo y los mensajes directos en Larkspur. Ponte al día con los mensajes sin leer y coordina los relevos de las clínicas." },
    ar: { title: "الدردشة", description: "اعثر على قنوات الفريق والرسائل المباشرة في مساحة عمل لاركسبور. تابع المحادثات غير المقروءة واعثر على النقاش المناسب لتنسيق العمل مع العيادات." },
  },
  "/chat/channels/:id": {
    en: { title: "Channel", description: "Coordinate clinic work in a Larkspur team channel. Read and reply to messages, follow discussion threads, share files, and see who is in the channel." },
    es: { title: "Canal", description: "Coordina el trabajo de las clínicas en un canal de Larkspur. Lee y responde mensajes, sigue hilos, comparte archivos y consulta la lista de miembros." },
    ar: { title: "قناة", description: "نسّق عمل العيادات في قناة فريق لاركسبور. اقرأ الرسائل ورد عليها، وتابع سلاسل النقاش، وشارك الملفات، واطّلع على أعضاء القناة في مساحة العمل." },
  },
  "/chat/dm/:id": {
    en: { title: "Direct message", description: "Open a direct conversation with a teammate in Larkspur. Share files, start a thread, react to messages, and search the conversation for details." },
    es: { title: "Mensaje directo", description: "Abre una conversación directa con alguien del equipo en Larkspur. Comparte archivos, inicia hilos, reacciona a mensajes y busca detalles en el chat." },
    ar: { title: "رسالة مباشرة", description: "افتح محادثة مباشرة مع زميل في لاركسبور. شارك الملفات، وابدأ سلسلة نقاش، وأضف التفاعلات إلى الرسائل، وابحث عن التفاصيل في سجل المحادثة." },
  },
  "/notes": {
    en: { title: "Notes", description: "Browse team documents in the Larkspur workspace. Find clinic handoffs, checklists, and release notes by title, tag, or a phrase in the document." },
    es: { title: "Notas", description: "Explora los documentos del equipo en Larkspur. Busca relevos de clínicas, listas de tareas y notas de versiones por título, etiqueta o frase." },
    ar: { title: "الملاحظات", description: "تصفّح مستندات الفريق في مساحة عمل لاركسبور. اعثر على ملاحظات تسليم العيادات وقوائم المراجعة وملاحظات الإصدارات حسب العنوان أو الوسم أو محتوى المستند." },
  },
  "/notes/:id": {
    en: { title: "Document", description: "Read and edit a workspace document in Larkspur. Format clinic handoff notes and checklists using the rich text editor and see when changes are saved." },
    es: { title: "Documento", description: "Lee y edita un documento de Larkspur. Da formato a las notas de relevo y las listas de tareas con el editor y comprueba cuándo se guardan los cambios." },
    ar: { title: "مستند", description: "اقرأ مستندًا في مساحة عمل لاركسبور وحرّره. نسّق ملاحظات تسليم العيادات وقوائم المراجعة باستخدام محرر النصوص المنسقة وتابع حالة حفظ التغييرات." },
  },
}

const fallback = {
  en: { title: "Workspace", description: "Manage the Larkspur clinic scheduling workspace, from customer conversations and onboarding to team coordination and workspace administration." },
  es: { title: "Espacio de trabajo", description: "Gestiona el espacio de Larkspur para clínicas, desde las conversaciones con clientes y la incorporación hasta la coordinación y la administración." },
  ar: { title: "مساحة العمل", description: "أدر مساحة عمل لاركسبور لتنسيق مواعيد العيادات، بدءًا من محادثات العملاء وإعداد العيادات الجديدة وصولًا إلى تنسيق الفريق وإدارة مساحة العمل." },
}

const languages = ["en", "es", "ar"] as const

function routePath(path: string) {
  return path.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/"
}

function entryFor(path: string) {
  const key = routePath(path)
  if (Object.hasOwn(entries, key)) return entries[key]
  const parts = key.split("/")
  return Object.entries(entries).find(([pattern]) => {
    const segments = pattern.split("/")
    return segments.length === parts.length && segments.every((segment, index) =>
      segment.startsWith(":") ? !!parts[index] : segment === parts[index])
  })?.[1]
}

function entryTitle(copy: LocaleCopy) {
  return `${copy.title} · Larkspur`
}

export function frontdeskSeoTitle(path: string, language: Language) {
  const entry = entryFor(path)
  return entry && entryTitle(entry[language])
}

function localizedUrl(path: string, { siteUrl, basePath }: Omit<SeoOptions, "lang">, language: Language) {
  const base = basePath.replace(/^\/+|\/+$/g, "")
  const url = new URL(`/${[base, routePath(path).replace(/^\/+/, "")].filter(Boolean).join("/")}`, siteUrl)
  if (language !== "en") url.searchParams.set("lang", language)
  return url.href
}

export function frontdeskSeo(path: string, { siteUrl, basePath, lang = "en" }: SeoOptions) {
  const entry = entryFor(path)
  const copy = (entry ?? fallback)[lang]
  const title = entryTitle(copy)
  const { description } = copy
  const alternates = Object.fromEntries(languages.map((language) => [
    language, localizedUrl(path, { siteUrl, basePath }, language),
  ])) as Record<Language, string>
  const canonical = alternates[lang]
  return {
    title, description, canonical, alternates,
    robots: entry?.public ? "index, follow" : "noindex, nofollow",
    openGraph: { title, description, url: canonical, siteName: "Larkspur", type: "website" as const, locale: lang },
    jsonLd: entry?.jsonLd?.(canonical) ?? [],
  }
}

export function frontdeskSitemap(options: Omit<SeoOptions, "lang">) {
  return Object.entries(entries).flatMap(([path, entry]) => {
    if (!entry.public || path.split("/").some((segment) => segment.startsWith(":"))) return []
    const { canonical, alternates } = frontdeskSeo(path, options)
    return [{ url: canonical, alternates: { languages: alternates } }]
  })
}

export function frontdeskRobots() {
  // Crawlers need access to each route's metadata to observe noindex.
  return { rules: { userAgent: "*", allow: "/" } }
}
