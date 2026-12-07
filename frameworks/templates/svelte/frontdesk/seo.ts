import { plans } from "./data/billing"
import { articles, faqs, posts, type HelpArticle, type Post } from "./data/content"
import { team } from "./data/workspace"
import type { Language } from "./data/shared"

const languages = ["en", "es", "ar"] as const
const locale = { en: "en_US", es: "es_ES", ar: "ar_SA" }
const languageIndex = { en: 0, es: 1, ar: 2 } as const

type Localized = readonly [english: string, spanish: string, arabic: string]
type SeoEntry = readonly [title: Localized, description: string | Localized]

/** Keys are the same patterns as the client router. This table also runs in server and framework ports. */
export const frontdeskSeoEntries = {
  "/": [["Overview", "Resumen", "نظرة عامة"], "See what needs attention in the Larkspur workspace today, from meetings and tasks to the latest sales, recurring revenue, and support activity."],
  "/dashboards/analytics": [["Analytics", "Analítica", "التحليلات"], "Understand how clinics find Larkspur and get started with reports on traffic, sign-ups, activation, conversion, device usage, and retention."],
  "/dashboards/sales": [["CRM / Sales", "CRM / Ventas", "المبيعات وإدارة العملاء"], "Review the Larkspur sales pipeline by stage and owner, check win rates, and see upcoming activities and forecasted revenue in one view."],
  "/dashboards/revenue": [["Revenue", "Ingresos", "الإيرادات"], "Track Larkspur subscription revenue, churn, expansion, and cash flow alongside open invoices and the plans your customers use most."],
  "/dashboards/projects": [["Projects dashboard", "Panel de proyectos", "لوحة المشاريع"], "Review project status, deadlines, team workload, and remaining work across the clinic rollouts and internal projects in your Larkspur workspace."],
  "/dashboards/support": [["Support dashboard", "Panel de soporte", "لوحة الدعم"], "Monitor open tickets, first response times, service targets, and customer satisfaction across the channels your Larkspur support team covers."],
  "/dashboards/files": [["Files dashboard", "Panel de archivos", "لوحة الملفات"], "See how storage is used across your Larkspur workspace, find the most recently added files, and review documents shared with teammates."],
  "/mail": [["Mail", "Correo", "البريد"], "Read and organize conversations with clinics in the shared Larkspur inbox, find messages by folder or label, and follow up with your team."],
  "/mail/:id": [["Mail thread", "Conversación de correo", "محادثة بريدية"], "Read the message history, review attachments, and reply to or forward a conversation from the shared inbox in your Larkspur workspace."],
  "/chat": [["Chat", "Chat", "الدردشة"], "Catch up on team conversations, open a direct message, and find updates and attachments in the shared channels of your Larkspur workspace."],
  "/chat/channels/:id": [["Channel", "Canal", "قناة"], "Read channel updates, reply in threads, and find the people and files involved in a team conversation in your Larkspur workspace."],
  "/chat/dm/:id": [["Direct message", "Mensaje directo", "رسالة مباشرة"], "Continue a direct conversation, see its replies and attachments, and coordinate privately with a teammate in your Larkspur workspace."],
  "/calendar": [["Calendar", "Calendario", "التقويم"], "See upcoming meetings and clinic appointments by month, week, day, or agenda, and coordinate availability across shared Larkspur calendars."],
  "/calendar/:id": [["Event", "Evento", "حدث"], "Review the time, participants, and notes for a scheduled event and make updates to the shared calendar in your Larkspur workspace."],
  "/calendar/calendars/:id": [["Calendar", "Calendario", "التقويم"], "View appointments and upcoming events for one shared calendar, and check the availability it contributes to your Larkspur workspace."],
  "/tasks": [["Tasks", "Tareas", "المهام"], "Organize the work on your Larkspur team’s boards, check what is due next, and follow clinic rollouts and internal work as they progress."],
  "/tasks/todo": [["Todo", "Pendientes", "قائمة المهام"], "Find the tasks assigned to you, filter the work that is due or still open, and update each item as you work through your Larkspur list."],
  "/tasks/:id": [["Task", "Tarea", "مهمة"], "Review a task’s owner, deadline, checklist, comments, and attachments to see what needs to happen next in your Larkspur workspace."],
  "/tasks/boards/:id": [["Board", "Tablero", "لوحة"], "Follow work by stage in a Larkspur task board, see who owns the next steps, and keep the team up to date when work changes status."],
  "/projects": [["Projects", "Proyectos", "المشاريع"], "Browse clinic rollouts and internal initiatives, see which projects are active, and find the work and people behind each project in Larkspur."],
  "/projects/:id": [["Project", "Proyecto", "مشروع"], "Review a Larkspur project’s scope, progress, upcoming tasks, files, and team, and see the latest updates in its activity history."],
  "/files": [["Files", "Archivos", "الملفات"], "Find and organize shared workspace documents, browse folders, and review storage usage and recent uploads in the Larkspur file manager."],
  "/files/:id": [["File", "Archivo", "ملف"], "Preview a file or check its type, size, and sharing details, and find where it is stored in the team’s shared Larkspur workspace."],
  "/files/folders/:id": [["Folder", "Carpeta", "مجلد"], "Browse the documents and subfolders in a shared Larkspur folder and organize the materials your teammates need for their work."],
  "/notes": [["Notes", "Notas", "الملاحظات"], "Find team notes and documents, search for earlier decisions, and open shared references used to coordinate work in the Larkspur workspace."],
  "/notes/:id": [["Document", "Documento", "مستند"], "Read or update a shared Larkspur document, organize the team’s notes, and keep the details of decisions and handoffs in one place."],
  "/crm/contacts": [["Contacts", "Contactos", "جهات الاتصال"], "Find clinic contacts, keep their account details current, and export filtered or selected contacts from the Larkspur sales workspace."],
  "/crm/contacts/:id": [["Contact", "Contacto", "جهة اتصال"], "Review a clinic contact's profile, sales conversations, deals, notes, tasks and email history in one place before your next follow-up."],
  "/crm/companies": [["Companies", "Empresas", "الشركات"], "Find the clinics and care networks in your Larkspur workspace by name, specialty or status, and see who owns each customer relationship."],
  "/crm/companies/:id": [["Company", "Empresa", "شركة"], "Review a clinic's profile, contact people, sales opportunities and recent customer activity together before planning your next conversation."],
  "/crm/deals": [["Deals", "Negocios", "الصفقات"], "Track Larkspur sales opportunities from discovery to close. Review deal value, compare stages and move opportunities through the pipeline."],
  "/crm/deals/:id": [["Deal", "Negocio", "صفقة"], "Review a sales opportunity's stage, expected close date, contacts, products and recent activity. Record the outcome when the deal closes."],
  "/crm/leads": [["Leads", "Clientes potenciales", "العملاء المحتملون"], "Find incoming clinic leads, see how they heard about Larkspur and track each inquiry from its first conversation through qualification."],
  "/crm/leads/:id": [["Lead", "Cliente potencial", "عميل محتمل"], "Review an individual clinic inquiry, qualify the lead and convert it to a contact and sales opportunity when the clinic is ready to proceed."],
  "/crm/activities": [["Activities", "Actividades", "الأنشطة"], "Review sales calls, meetings and notes across the Larkspur workspace. Log an interaction and connect it to the right clinic, contact or deal."],
  "/crm/activities/:id": [["Activity", "Actividad", "نشاط"], "Read a sales call, meeting or note in full, including who logged it, when it happened and which clinic, contact or deal it relates to."],
  "/billing/invoices": [["Invoices", "Facturas", "الفواتير"], "Review invoices across customer accounts, filter by payment status, and see which balances are due or overdue in your Larkspur workspace."],
  "/billing/invoices/new": [["Create invoice", "Crear factura", "إنشاء فاتورة"], "Prepare a clinic invoice with line items, taxes, discounts, and payment terms, and review the total before saving it to your Larkspur records."],
  "/billing/invoices/:id": [["Invoice", "Factura", "فاتورة"], "Review a customer invoice, its itemized charges, and payment status, and find the actions available to your Larkspur billing team."],
  "/billing/invoices/:id/edit": [["Edit invoice", "Editar factura", "تحرير الفاتورة"], "Update the charges, due date, and billing details on a Larkspur invoice, and check the recalculated balance before saving your changes."],
  "/billing/invoices/:id/preview": [["Invoice preview", "Vista previa de factura", "معاينة الفاتورة"], "Check how a Larkspur invoice will appear to a customer, including the itemized charges, payment terms, billing address, and total due."],
  "/billing/subscriptions": [["Subscriptions", "Suscripciones", "الاشتراكات"], "Review customer subscriptions, compare plans and billing cycles, and see how changes affect recurring revenue across your Larkspur accounts."],
  "/billing/subscriptions/:id": [["Subscription", "Suscripción", "اشتراك"], "Review a customer’s Larkspur plan, seats, renewal date, and recurring revenue, and check the available plan and subscription actions."],
  "/support/tickets": [["Tickets", "Solicitudes", "التذاكر"], "Triage clinic support requests by status, priority, assignee, and response target, then open a conversation from the Larkspur queue."],
  "/support/tickets/:id": [["Ticket", "Solicitud", "تذكرة"], "Review the customer conversation and internal notes for a Larkspur ticket, see its current owner, and check the next response deadline."],
  "/help-center": [["Help center", "Centro de ayuda", "مركز المساعدة"], "Find practical guides for setting up your clinic, managing schedules, and handling billing, or send a question to the Larkspur support team."],
  "/help-center/:id": [["Article", "Artículo", "مقال"], "Read a step-by-step Larkspur guide, find related topics in the help center, and send feedback on whether the instructions answered your question."],
  "/team/users": [["Users", "Usuarios", "المستخدمون"], "Find the people in your Larkspur workspace, review roles and account status, and open a teammate’s profile or manage their access."],
  "/team/users/new": [["Create user", "Crear usuario", "إنشاء مستخدم"], "Add a teammate to the Larkspur workspace, enter their contact and work details, and choose the role they need to get started with the team."],
  "/team/users/:id": [["User", "Usuario", "مستخدم"], "Review a teammate’s profile, access, security information, and recent activity to understand how their account is used in Larkspur."],
  "/team/users/:id/edit": [["Edit user", "Editar usuario", "تحرير المستخدم"], "Update a teammate’s profile and account details, then review their role and workspace access before saving changes in Larkspur."],
  "/team/roles": [["Roles", "Roles", "الأدوار"], "Review the roles available in your Larkspur workspace, check which teammates use each role, and compare their permissions across apps."],
  "/team/roles/:id": [["Role", "Rol", "دور"], "See what a Larkspur role can read or change, review the people assigned to it, and adjust permissions as your team’s needs change."],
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
  "/wizards/deal": [["Create deal", "Crear negocio", "إنشاء صفقة"], "Create a sales opportunity step by step. Choose the clinic and owner, add the proposed products and review the deal before saving it."],
  "/wizards/onboarding": [["Onboarding", "Configuración inicial", "الإعداد الأولي"], "Set up a Larkspur workspace by inviting your team, connecting calendars, importing clinic contacts, and choosing the right plan for your practice."],
  "/settings": [["Settings", "Ajustes", "الإعدادات"], "Manage your profile and workspace preferences, check billing and security settings, and choose how Larkspur fits the way your team works."],
  "/settings/profile": [["Profile", "Perfil", "الملف الشخصي"], "Update your name, profile photo, contact information, and timezone so teammates can recognize and reach you in the Larkspur workspace."],
  "/settings/security": [["Security", "Seguridad", "الأمان"], "Change your password, set up two-step verification, review active sessions, and check recent security events for your Larkspur account."],
  "/settings/billing": [["Billing & plans", "Facturación y planes", "الفوترة والخطط"], "Review your Larkspur workspace plan and billing history, manage payment methods, and download the receipts you need for your records."],
  "/settings/notifications": [["Notifications", "Notificaciones", "الإشعارات"], "Choose which workspace activity and product updates to receive by email or inside Larkspur, and adjust notification preferences by topic."],
  "/settings/connections": [["Connections", "Conexiones", "عمليات الربط"], "Review the services connected to your Larkspur workspace and manage integrations that keep clinic schedules and team updates in sync."],
  "/settings/api-keys": [["API keys", "Claves de API", "مفاتيح الواجهة البرمجية"], "Create scoped keys for approved Larkspur integrations, review which keys are active, and revoke access when a connection is retired."],
  "/settings/appearance": [["Appearance", "Apariencia", "المظهر"], "Choose a theme, layout, language, reading direction, and motion preferences for the way your Larkspur workspace looks on this device."],
  "/settings/team": [["Team & members", "Equipo y miembros", "الفريق والأعضاء"], "Invite teammates, review workspace membership, and import a list of people to help your team get started together in the Larkspur workspace."],
  "/settings/data-export": [["Data export", "Exportar datos", "تصدير البيانات"], "Download a copy of the Larkspur workspace records you can access so you can review, archive, or move them using your team’s tools."],
  "/notifications": [["Notifications", "Notificaciones", "الإشعارات"], "Catch up on recent changes to deals, support tickets, and team activity, open the related records, and mark updates as read in Larkspur."],
  "/pricing": [["Pricing", "Precios", "الأسعار"], "Compare Larkspur plans by price, billing cycle, seats, and capabilities so you can choose a plan that fits your clinic or network."],
  "/checkout": [["Checkout", "Pago", "الدفع"], "Review your selected Larkspur workspace plan, confirm the billing interval and order total, and complete the sample checkout with a demo card."],
  "/faq": [["FAQ", "Preguntas frecuentes", "الأسئلة الشائعة"], "Find answers to common Larkspur questions about adding clinic locations, connecting calendars, choosing a plan, and working with your team."],
  "/sign-in": [["Sign in", "Iniciar sesión", "تسجيل الدخول"], "Sign in to your Larkspur workspace to manage your account, coordinate clinic scheduling, and pick up work with your team from where you left off."],
  "/sign-up": [["Sign up", "Crear cuenta", "إنشاء حساب"], "Create a Larkspur account and verify your email to get started with a scheduling workspace for your clinic, practice team, or care network."],
  "/two-step": [["Two-step code", "Código de verificación", "رمز التحقق بخطوتين"], "Enter the verification code for your Larkspur account to finish signing in and return to the workspace you were trying to access."],
  "/verify": [["Two-step code", "Código de verificación", "رمز التحقق بخطوتين"], "Confirm the verification code for your Larkspur account to finish the second sign-in step and return to your clinic’s workspace."],
  "/forgot-password": [["Forgot password", "Recuperar contraseña", "نسيت كلمة المرور"], "Request a password reset for your Larkspur account using the email address you normally use to sign in to your team’s workspace."],
  "/reset-password": [["Reset password", "Restablecer contraseña", "إعادة تعيين كلمة المرور"], "Set a replacement password for your Larkspur account after opening the recovery link, then return to sign in with your updated details."],
  "/verify-email": [["Verify email", "Verificar correo", "التحقق من البريد"], "Confirm your email address to finish setting up a Larkspur account and make sure your team can reach the right person in the workspace."],
  "/lock-screen": [["Lock screen", "Bloquear pantalla", "قفل الشاشة"], "Unlock the current Larkspur session to return to the workspace page you were using before the screen was locked on this device."],
  "/signed-out": [["Signed out", "Sesión cerrada", "تم تسجيل الخروج"], "Your Larkspur session has ended on this device. Sign in again to return to your account and pick up work with the rest of your team."],
  "/errors/401": [["Error 401", "Error 401", "خطأ ٤٠١"], "Sign in to continue to a Larkspur page that requires an account, or return to the workspace to check that you are using the right address."],
  "/errors/403": [["Error 403", "Error 403", "خطأ ٤٠٣"], "This Larkspur page requires a different workspace permission. Ask an administrator about your access or return to a page you can open."],
  "/errors/404": [["Error 404", "Error 404", "خطأ ٤٠٤"], "The requested Larkspur page could not be found. Check the address, return to the workspace, or browse the help center to find what you need."],
  "/errors/500": [["Error 500", "Error 500", "خطأ ٥٠٠"], "Larkspur ran into a problem while loading this page. Try the request again or return to the workspace to continue with another task."],
  "/errors/503": [["Error 503", "Error 503", "خطأ ٥٠٣"], "This part of Larkspur is temporarily unavailable. Wait a moment before trying the page again, or return to the rest of the workspace."],
  "/coming-soon": [["Coming soon", "Próximamente", "قريبًا"], "See what the Larkspur team is preparing for clinics and follow updates as the next set of tools for scheduling and shared work takes shape."],
  "/maintenance": [["Maintenance", "Mantenimiento", "الصيانة"], "Check the status of scheduled Larkspur maintenance and see when you can return to the workspace to continue managing your clinic’s work."],
  "/terms": [["Terms", "Condiciones", "الشروط"], "Read the Larkspur workspace terms to understand the conditions for using the service and your responsibilities when managing a clinic account."],
  "/timeline": [["Timeline", "Cronología", "الجدول الزمني"], "Browse Larkspur releases in order, review recent improvements to scheduling and shared work, and see what changed in each workspace update."],
  "/front": [
    ["Clinic scheduling software", "Agenda para clínicas", "برنامج جدولة العيادات"],
    ["Bring online booking, shared calendars, and appointment reminders into one workspace with Larkspur scheduling software for clinics and care networks.",
      "Reúne las reservas en línea, los calendarios compartidos y los recordatorios de citas en Larkspur, una agenda para clínicas y redes de atención.",
      "اجمع الحجز عبر الإنترنت والتقويمات المشتركة وتذكيرات المواعيد في مساحة عمل واحدة مع برنامج Larkspur لجدولة المواعيد للعيادات وشبكات الرعاية."],
  ],
  "/front/pricing": [
    ["Clinic scheduling plans and pricing", "Planes y precios para clínicas", "خطط وأسعار جدولة العيادات"],
    ["Compare monthly and annual Larkspur plans, including team seats, storage, and booking tools for single clinics and multi-location care networks.",
      "Compara los planes mensuales y anuales de Larkspur por plazas, almacenamiento y herramientas de reservas para clínicas y redes con varias sedes.",
      "قارن خطط Larkspur الشهرية والسنوية حسب عدد المستخدمين وسعة التخزين وأدوات الحجز المناسبة للعيادات المستقلة وشبكات الرعاية متعددة المواقع."],
  ],
  "/front/help-center": [
    ["Help center for clinic teams", "Centro de ayuda para clínicas", "مركز مساعدة فرق العيادات"],
    ["Learn to set up a clinic, share booking links, connect calendars, and manage billing with Larkspur’s help articles and frequently asked questions.",
      "Aprende a configurar tu clínica, compartir enlaces de reservas, conectar calendarios y gestionar la facturación con los artículos y respuestas de Larkspur.",
      "تعرّف على إعداد عيادتك ومشاركة روابط الحجز وربط التقويمات وإدارة الفوترة من خلال مقالات مركز مساعدة Larkspur وإجابات الأسئلة الشائعة."],
  ],
  "/front/help-center/:id": [
    ["Help article", "Artículo de ayuda", "مقال مساعدة"],
    ["Follow practical instructions for your clinic in the Larkspur help center, and browse related guides on scheduling, team access, and account settings.",
      "Sigue las instrucciones del centro de ayuda de Larkspur y consulta otras guías para tu clínica sobre citas, acceso del equipo y ajustes de la cuenta.",
      "اتبع الإرشادات العملية لعيادتك في مركز مساعدة Larkspur واطّلع على الأدلة ذات الصلة بشأن جدولة المواعيد وإدارة وصول الفريق وإعدادات الحساب."],
  ],
  "/front/checkout": [
    ["Clinic scheduling checkout", "Pago de tu plan para clínicas", "إتمام طلب جدولة العيادات"],
    ["Review your clinic’s Larkspur plan, billing frequency, and order total, then try the demo checkout for your new scheduling workspace.",
      "Revisa el plan de Larkspur de tu clínica, la frecuencia de facturación y el importe total antes de probar el pago de demostración de tu agenda.",
      "راجع خطة Larkspur التي اخترتها لعيادتك ودورة الفوترة وإجمالي الطلب، ثم جرّب عملية الدفع التجريبية لمساحة عملك الجديدة المخصصة لجدولة المواعيد."],
  ],
} as const satisfies Record<string, SeoEntry>

type RoutePattern = keyof typeof frontdeskSeoEntries
const dynamicPatterns = (Object.keys(frontdeskSeoEntries) as RoutePattern[])
  .filter((pattern) => pattern.includes("/:"))
  .map((pattern) => ({ pattern, segments: pattern.split("/") }))

const missing: SeoEntry = [
  ["Page not found", "Página no encontrada", "الصفحة غير موجودة"],
  frontdeskSeoEntries["/errors/404"][1],
]

const helpArticleDescriptions: Record<string, string> = {
  "set-up-your-clinic": "Set up your first clinic in Larkspur with the right timezone and booking calendars, then test how staff and patients see available appointments.",
  "invite-your-team": "Invite your front desk team to Larkspur, choose permissions for each person, and check their access before they start scheduling appointments.",
  "create-a-booking-link": "Create and test a Larkspur booking link by choosing a clinic location, appointment type, booking window, and confirmation details for patients.",
  "connect-a-calendar": "Connect an external calendar to Larkspur to keep staff and room availability in sync, then test the events that should block appointment times.",
  "update-reminders": "Choose when Larkspur sends appointment reminders, update the details patients need before a visit, and test the message before publishing it.",
  "change-your-plan": "Compare billing intervals, seats, and features before changing your clinic’s Larkspur plan, and check how the new total appears at checkout.",
  "download-an-invoice": "Find an invoice in Larkspur, check its payment status, billing date, and charges, then save a copy for your clinic’s finance records.",
  "two-step-verification": "Add an authenticator to your Larkspur account so sign-in requires a one-time code, and check that you can access your workspace with it enabled.",
}

type SeoOptions = {
  siteUrl: string
  basePath: string
  lang?: Language
  /** An absolute URL of your product's image (a screenshot or a social card). Product, SoftwareApplication and Article
      structured data carry it; without one the field is left out rather than pointing at a picture that isn't yours. */
  image?: string
}
type JsonLd = Record<string, unknown>
type PathInfo = {
  pathname: string
  query: URLSearchParams
  pattern?: RoutePattern
  helpArticle?: HelpArticle
  post?: Post
}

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

  let id: string
  try {
    id = decodeURIComponent(segments[dynamic.segments.indexOf(":id")])
  } catch {
    return { pathname, query: params }
  }

  const { pattern } = dynamic
  if (pattern === "/front/help-center/:id" || pattern === "/help-center/:id") {
    const helpArticle = articles.find((article) => article.published && (article.id === id || article.slug === id))
    const isPublic = pattern.startsWith("/front/")
    const canonical = helpArticle
      ? `${isPublic ? "/front" : ""}/help-center/${encodeURIComponent(isPublic ? helpArticle.slug : helpArticle.id)}`
      : pathname
    return { pathname: canonical, pattern, helpArticle, query: params }
  }
  if (pattern === "/team/blog/:id") {
    const post = posts.find((entry) => entry.status === "published" && (entry.id === id || entry.slug === id))
    return { pathname: post ? `/team/blog/${encodeURIComponent(post.id)}` : pathname, pattern, post, query: params }
  }
  return { pathname, pattern, query: params }
}

function localized<T extends string>(value: T | Localized, lang: Language) {
  return typeof value === "string" ? value : value[languageIndex[lang]]
}

function publicPattern(pattern?: RoutePattern) {
  return pattern === "/front" || !!pattern?.startsWith("/front/")
}

/* Help articles are written in English only, so they have no Spanish or Arabic address in hreflang or the sitemap. */
const englishOnly = new Set<RoutePattern>(["/front/help-center/:id"])

/* Checkout is public so links to it work, but a payment form is no search result: it stays out of the index and the sitemap. */
const unlisted = new Set<RoutePattern>(["/front/checkout"])

function indexable({ pattern, helpArticle }: PathInfo) {
  return publicPattern(pattern) && !unlisted.has(pattern!) && (pattern !== "/front/help-center/:id" || !!helpArticle)
}

function entryFor(info: PathInfo) {
  return info.pattern && (info.pattern !== "/front/help-center/:id" || info.helpArticle)
    ? frontdeskSeoEntries[info.pattern]
    : missing
}

const brand = (label: string) => `${label} · Larkspur`

function titleFor(info: PathInfo, lang: Language) {
  const [title] = entryFor(info)
  return brand(info.helpArticle?.title ?? info.post?.title ?? localized(title, lang))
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

type Alternates = Partial<Record<Language, string>> & { en: string; "x-default": string }

/** The page's address in each language it is written in, plus x-default (English) for every other visitor. */
function languageAddresses(path: string, options: Omit<SeoOptions, "lang">, written: readonly Language[] = languages): Alternates {
  const en = siteAddress(options, path, "en")
  const alternates: Alternates = { en, "x-default": en }
  for (const lang of written) alternates[lang] = siteAddress(options, path, lang)
  return alternates
}

/* Offers need an end date for their price; a constant, so the markup does not change on every build. */
const PRICE_VALID_UNTIL = "2027-12-31"

const schema = (type: string, properties: JsonLd): JsonLd => ({ "@context": "https://schema.org", "@type": type, ...properties })

function breadcrumbs(crumbs: { name: string; url: string }[]) {
  return schema("BreadcrumbList", {
    itemListElement: crumbs.map(({ name, url }, index) => ({ "@type": "ListItem", position: index + 1, name, item: url })),
  })
}

function offer(plan: (typeof plans)[number], yearly: boolean, url: (path: string) => string) {
  const checkout = new URL(url("/front/checkout"))
  checkout.searchParams.set("plan", plan.id)
  checkout.searchParams.set("interval", yearly ? "yearly" : "monthly")
  return {
    "@type": "Offer",
    name: `Larkspur ${plan.name} (${yearly ? "annual" : "monthly"})`,
    price: (yearly ? plan.yearlyPrice : plan.price) / 100,
    priceCurrency: "USD",
    priceValidUntil: PRICE_VALID_UNTIL,
    availability: "https://schema.org/InStock",
    url: checkout.toString(),
  }
}

function structuredData(info: PathInfo, options: SeoOptions & { lang: Language }, description: string): JsonLd[] {
  const { pattern, helpArticle, post } = info
  const { lang } = options
  const url = (path: string) => siteAddress(options, path, lang)
  const canonical = url(info.pathname)
  const homepage = url("/front")
  const organization = { "@type": "Organization", "@id": `${url("/front")}#organization`, name: "Larkspur", url: homepage }
  const image = options.image ? { image: options.image } : {}

  if (pattern === "/front") {
    return [
      schema("Organization", organization),
      schema("WebSite", { "@id": `${homepage}#website`, name: "Larkspur", url: homepage, description, publisher: organization, inLanguage: lang }),
      schema("SoftwareApplication", {
        name: "Larkspur", url: homepage, description, applicationCategory: "BusinessApplication", operatingSystem: "Web browser",
        publisher: organization, inLanguage: lang, offers: offer(plans[0], false, url), ...image,
      }),
    ]
  }
  if (pattern === "/front/pricing") {
    return [schema("Product", {
      name: "Larkspur", url: canonical, description, brand: { "@type": "Brand", name: "Larkspur" }, ...image,
      offers: plans.flatMap((plan) => [offer(plan, false, url), offer(plan, true, url)]),
    })]
  }
  if (pattern === "/faq" || pattern === "/front/help-center") {
    return [schema("FAQPage", {
      url: canonical, inLanguage: "en",
      mainEntity: faqs.map(({ question, answer }) => ({
        "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    })]
  }
  const record = helpArticle ?? post
  if (record) {
    const parent = post ? "/team/blog" : pattern === "/front/help-center/:id" ? "/front/help-center" : "/help-center"
    const author = team.find(({ id }) => id === record.authorId)
    return [
      schema("Article", {
        headline: record.title, description: helpArticle?.summary ?? post?.excerpt, url: canonical,
        mainEntityOfPage: canonical, dateModified: record.updatedAt, ...image,
        ...(post?.publishedAt ?? helpArticle?.createdAt ? { datePublished: post?.publishedAt ?? helpArticle?.createdAt } : {}),
        author: author ? { "@type": "Person", name: author.name } : organization,
        publisher: organization, inLanguage: "en",
      }),
      breadcrumbs([
        { name: localized(frontdeskSeoEntries[parent][0], lang), url: url(parent) },
        { name: record.title, url: canonical },
      ]),
    ]
  }
  return []
}

export function frontdeskSeo(path: string, options: SeoOptions) {
  const info = pathInfo(path)
  const lang = options.lang ?? frontdeskLanguage(info.query.get("lang"))
  const [, blurb] = entryFor(info)
  const title = titleFor(info, lang)
  const description = (info.helpArticle && helpArticleDescriptions[info.helpArticle.slug]) || localized(blurb, lang)
  const index = indexable(info)
  const written = info.pattern && englishOnly.has(info.pattern) ? ["en" as const] : languages
  const alternates = languageAddresses(info.pathname, options, written)
  const canonical = alternates[lang] ?? alternates.en
  const type = info.helpArticle || info.post ? "article" as const : "website" as const
  return {
    title,
    description,
    robots: index ? "index, follow" : info.pattern && unlisted.has(info.pattern) ? "noindex, follow" : "noindex, nofollow",
    canonical,
    alternates,
    openGraph: { title, description, url: canonical, siteName: "Larkspur", locale: locale[lang], alternateLocale: languages.filter((language) => language !== lang).map((language) => locale[language]), type },
    /* Structured data only where search engines may index the page, the same rule as robots. */
    jsonLd: index ? structuredData(info, { ...options, lang }, description) : [],
  }
}

export function serializeFrontdeskJsonLd(block: JsonLd) {
  return JSON.stringify(block).replace(/</g, "\\u003c")
}

export function frontdeskSitemap(options: Omit<SeoOptions, "lang">) {
  const paths = (Object.keys(frontdeskSeoEntries) as RoutePattern[]).filter((path) => publicPattern(path) && !unlisted.has(path) && !path.includes("/:"))
  const publicPages: { path: string; lastModified?: string; written: readonly Language[] }[] = paths.map((path) => ({ path, written: languages }))
  for (const article of articles) {
    if (article.published) publicPages.push({ path: `/front/help-center/${encodeURIComponent(article.slug)}`, lastModified: article.updatedAt, written: ["en"] })
  }
  return publicPages.flatMap(({ path, lastModified, written }) => {
    const alternates = languageAddresses(path, options, written)
    return written.map((lang) => ({ url: alternates[lang]!, lastModified, alternates: { languages: alternates } }))
  })
}

/** Crawlers must be able to read per-page noindex metadata. Protect private data with auth. */
export function frontdeskRobots() {
  return { rules: { userAgent: "*", allow: "/" } }
}
