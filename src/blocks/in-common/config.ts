/* Everything you change for your own product is in this file. Colours are CSS variables: see style.css. */

export type Locale = "en" | "es" | "ar"
export type Text = Record<Locale, string>
export type Row = { id: string; title: Text; date?: string; is: Record<string, string> }

export const hero = {
  /** The bar with your name and links. Set `bar` to false when your site already has a header. */
  bar: true,
  brand: "Tern",
  links: [
    { href: "#product", text: { en: "Product", es: "Producto", ar: "المنتج" } },
    { href: "#pricing", text: { en: "Pricing", es: "Precios", ar: "الأسعار" } },
    { href: "#sign-in", text: { en: "Sign in", es: "Entrar", ar: "تسجيل الدخول" } },
  ],
  first: "#start",
  second: "#pricing",

  /** The page colour: stone, butter, sky, blush, forest, cobalt, night or blackout. Stone follows your dark theme. */
  look: "stone",

  /** What is open when the page loads, as "column:value". Leave it empty to start with the whole list. */
  start: "type:bug",
}

export const words = {
  en: {
    // The headline is `title` followed by the `ending` of whatever is open
    title: "One list for", everyone: "everyone.",
    intro: "Tern keeps your team’s work in one place, from first report to release.",
    first: "Start free", second: "See pricing", menu: "Main", list: "Sample issues",
    count: "{n} of {total}", all: "All {total}.", hint: "Press any underlined detail.", showAll: "Show all {total}", show: "Show all by {column}: {value}",
  },
  es: {
    title: "Una lista para", everyone: "todo el equipo.",
    intro: "Tern reúne el trabajo de tu equipo en un solo lugar, del primer aviso al lanzamiento.",
    first: "Empezar gratis", second: "Ver precios", menu: "Principal", list: "Tareas de ejemplo",
    count: "{n} de {total}", all: "Las {total} tareas.", hint: "Pulsa un detalle subrayado.", showAll: "Ver las {total} tareas", show: "Ver todo por {column}: {value}",
  },
  ar: {
    title: "قائمة واحدة", everyone: "للجميع.",
    intro: "يجمع Tern عمل فريقك في مكان واحد، من أول بلاغ حتى الإصدار.",
    first: "ابدأ مجانًا", second: "عرض الأسعار", menu: "القائمة الرئيسية", list: "مهام للعرض",
    count: "{n} من أصل {total}", all: "كل المهام: {total}.", hint: "اضغط على أي تفصيل تحته خط.", showAll: "عرض الكل ({total})", show: "عرض الكل حسب {column}: {value}",
  },
}

/* What a visitor can press. A value opens when 2 to 6 rows share it, so choose sample rows that overlap.
   `look` is tag, text or person. The colours are --in-common-1, --in-common-2 and --in-common-3, in this order.
   A fourth column starts again at the first colour.    `ending` finishes the headline. Give every value the same ending if your headline should stay still. */
export const columns: {
  id: string; look: "tag" | "text" | "person"; name: Text; share: Text
  values: Record<string, { label: Text | string; ending: Text; color?: string }>
}[] = [
  {
    id: "type", look: "tag",
    name: { en: "type", es: "tipo", ar: "النوع" },
    share: { en: "share this type.", es: "son del mismo tipo.", ar: "من النوع نفسه." },
    values: {
      bug: { label: { en: "Bug", es: "Error", ar: "خلل" }, ending: { en: "every bug.", es: "los errores.", ar: "للأخطاء." } },
      feature: { label: { en: "Feature", es: "Función", ar: "ميزة" }, ending: { en: "every feature.", es: "las funciones.", ar: "للميزات." } },
      polish: { label: { en: "Polish", es: "Detalle", ar: "تحسين" }, ending: { en: "the polish.", es: "los detalles.", ar: "للتحسينات." } },
    },
  },
  {
    id: "priority", look: "text",
    name: { en: "priority", es: "prioridad", ar: "الأولوية" },
    share: { en: "share this priority.", es: "tienen esta prioridad.", ar: "بالأولوية نفسها." },
    values: {
      urgent: { label: { en: "Urgent", es: "Urgente", ar: "عاجلة" }, ending: { en: "right now.", es: "lo urgente.", ar: "للعاجل." } },
      high: { label: { en: "High", es: "Alta", ar: "عالية" }, ending: { en: "high priorities.", es: "lo importante.", ar: "لأهم الأولويات." } },
      medium: { label: { en: "Medium", es: "Media", ar: "متوسطة" }, ending: { en: "what can wait.", es: "lo que espera.", ar: "لما يمكن تأجيله." } },
      low: { label: { en: "Low", es: "Baja", ar: "منخفضة" }, ending: { en: "slow days.", es: "días tranquilos.", ar: "للأيام الهادئة." } },
    },
  },
  {
    id: "owner", look: "person",
    name: { en: "owner", es: "responsable", ar: "المسؤول" },
    share: { en: "share this owner.", es: "tienen el mismo responsable.", ar: "للمسؤول نفسه." },
    values: {
      mk: { label: "MK", color: "#b4552d", ending: { en: "MK’s work.", es: "lo de MK.", ar: "لعمل MK." } },
      jo: { label: "JO", color: "#2f7a5c", ending: { en: "JO’s work.", es: "lo de JO.", ar: "لعمل JO." } },
      al: { label: "AL", color: "#7a4fb0", ending: { en: "AL’s work.", es: "lo de AL.", ar: "لعمل AL." } },
      rs: { label: "RS", color: "#35659c", ending: { en: "RS’s work.", es: "lo de RS.", ar: "لعمل RS." } },
    },
  },
]

/* Your rows, in groups. Eight to fourteen rows look best. Each key in `is` is a column `id`, and its value
   is a key in the `values` of that column. `date` is YYYY-MM-DD. `fill` is how full the round mark is, from 0 to 1. */
export const groups: { name: Text; color: string; fill: number; rows: Row[] }[] = [
  { name: { en: "In progress", es: "En curso", ar: "قيد التنفيذ" }, color: "#d9a514", fill: 0.5, rows: [
    { id: "TRN-218", date: "2026-12-30", is: { type: "bug", priority: "high", owner: "mk" },
      title: { en: "Search results jump when a filter is removed", es: "La búsqueda salta al quitar un filtro", ar: "تقفز نتائج البحث عند إزالة عامل تصفية" } },
    { id: "TRN-214", date: "2027-01-04", is: { type: "feature", priority: "medium", owner: "jo" },
      title: { en: "Export a project as CSV", es: "Exportar un proyecto en CSV", ar: "تصدير مشروع بصيغة CSV" } },
    { id: "TRN-209", date: "2027-01-06", is: { type: "polish", priority: "low", owner: "al" },
      title: { en: "Keep the sidebar width between visits", es: "Recordar el ancho de la barra lateral", ar: "الاحتفاظ بعرض الشريط الجانبي" } },
    { id: "TRN-207", date: "2027-01-06", is: { type: "feature", priority: "medium", owner: "mk" },
      title: { en: "Show who moved an issue and when", es: "Mostrar quién movió una tarea y cuándo", ar: "إظهار من نقل المهمة ومتى" } },
  ] },
  { name: { en: "Todo", es: "Pendiente", ar: "للتنفيذ" }, color: "#8d9396", fill: 0, rows: [
    { id: "TRN-221", date: "2027-01-08", is: { type: "bug", priority: "high", owner: "jo" },
      title: { en: "Email replies lose their line breaks", es: "Las respuestas pierden los saltos de línea", ar: "تفقد ردود البريد فواصل الأسطر" } },
    { id: "TRN-220", date: "2027-01-09", is: { type: "feature", priority: "low", owner: "rs" },
      title: { en: "Add a shortcut for changing the assignee", es: "Atajo para cambiar de responsable", ar: "إضافة اختصار لتغيير المسؤول" } },
    { id: "TRN-216", date: "2027-01-09", is: { type: "bug", priority: "urgent", owner: "al" },
      title: { en: "Slow first load on large teams", es: "Primera carga lenta en equipos grandes", ar: "بطء التحميل الأول للفرق الكبيرة" } },
    { id: "TRN-211", date: "2027-01-12", is: { type: "feature", priority: "medium", owner: "rs" },
      title: { en: "Let guests comment on shared issues", es: "Permitir comentarios de invitados", ar: "السماح للضيوف بالتعليق" } },
    { id: "TRN-203", date: "2027-01-14", is: { type: "polish", priority: "low", owner: "mk" },
      title: { en: "Dark theme for printed reports", es: "Tema oscuro para informes impresos", ar: "مظهر داكن للتقارير المطبوعة" } },
  ] },
  { name: { en: "Done", es: "Hecho", ar: "مكتمل" }, color: "#5b5bd0", fill: 1, rows: [
    { id: "TRN-201", date: "2026-12-22", is: { type: "feature", priority: "high", owner: "al" },
      title: { en: "Two people can edit the same description", es: "Dos personas editan la misma descripción", ar: "يمكن لشخصين تعديل الوصف نفسه" } },
    { id: "TRN-198", date: "2026-12-21", is: { type: "polish", priority: "low", owner: "jo" },
      title: { en: "Remember the last used filter", es: "Recordar el último filtro usado", ar: "تذكّر آخر عامل تصفية" } },
    { id: "TRN-196", date: "2026-12-19", is: { type: "bug", priority: "medium", owner: "rs" },
      title: { en: "Wrong count in the inbox badge", es: "Número erróneo en la bandeja", ar: "عدد خاطئ في شارة الوارد" } },
  ] },
]
