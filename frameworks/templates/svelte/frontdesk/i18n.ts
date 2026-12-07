import type { ListAnnouncement } from "@ui-sdk/svelte/combobox"
import { getContext, setContext } from "svelte"

import { askStrings } from "./ask-strings"
import { authStrings } from "./auth-strings"
import { chatStrings } from "./chat-strings"
import { crmStrings } from "./crm-strings"
import { dashboardStrings } from "./dashboard-strings"
import { mailStrings } from "./mail-strings"
import { notesStrings } from "./notes-strings"
import { frontStrings } from "./front-strings"
import { pricingStrings } from "./pricing-strings"
import { peopleTitles } from "./people-titles"
import { settingsStrings } from "./settings-strings"
import { storeStrings } from "./store-strings"
import { teamStrings } from "./team-strings"
import { counted, fill } from "./format"
import { useStore } from "./store.svelte"

export type Language = "en" | "es" | "ar"

const shellStrings = {
  "Loading": ["Cargando", "جارٍ التحميل"],
  "{count} result": ["{count} resultado", "نتيجة واحدة"],
  "{count} results": ["{count} resultados", "النتائج: {count}"],
  "{label} removed": ["Se quitó {label}", "تمت إزالة {label}"],
  "Search": ["Buscar", "بحث"],
  "Clear search": ["Borrar búsqueda", "مسح البحث"],
  "Select every row on this page": ["Seleccionar todas las filas de esta página", "تحديد كل صفوف هذه الصفحة"],
  "Select {row}": ["Seleccionar {row}", "تحديد {row}"],
  "Actions for {row}": ["Acciones para {row}", "إجراءات {row}"],
  "Nothing matches “{query}”.": ["No hay coincidencias para «{query}».", "لا توجد نتائج تطابق «{query}»."],
  "Clear filter": ["Quitar filtro", "مسح عامل التصفية"],
  "Clear filters": ["Quitar filtros", "مسح عوامل التصفية"],
  "Dismiss": ["Descartar", "إخفاء"],
  "{count} selected": ["{count} seleccionados", "{count} محددة"],
  "Overview": ["Resumen", "نظرة عامة"],
  "Analytics": ["Analítica", "التحليلات"],
  "CRM / Sales": ["CRM / Ventas", "المبيعات وإدارة العملاء"],
  "Revenue": ["Ingresos", "الإيرادات"],
  "Projects dashboard": ["Panel de proyectos", "لوحة المشاريع"],
  "Files dashboard": ["Panel de archivos", "لوحة الملفات"],
  "Dashboards": ["Paneles", "لوحات المعلومات"],
  "Apps": ["Aplicaciones", "التطبيقات"],
  "Mail": ["Correo", "البريد"],
  "Mail thread": ["Conversación de correo", "محادثة بريدية"],
  "Chat": ["Chat", "الدردشة"],
  "Channel": ["Canal", "قناة"],
  "Direct message": ["Mensaje directo", "رسالة مباشرة"],
  "Calendar": ["Calendario", "التقويم"],
  "Event": ["Evento", "حدث"],
  "Tasks": ["Tareas", "المهام"],
  "Task": ["Tarea", "مهمة"],
  "Todo": ["Pendientes", "قائمة المهام"],
  "Board": ["Tablero", "لوحة"],
  "Projects": ["Proyectos", "المشاريع"],
  "Project": ["Proyecto", "مشروع"],
  "Files": ["Archivos", "الملفات"],
  "File": ["Archivo", "ملف"],
  "Folder": ["Carpeta", "مجلد"],
  "Notes": ["Notas", "الملاحظات"],
  "Document": ["Documento", "مستند"],
  "CRM": ["CRM", "إدارة العملاء"],
  "Contacts": ["Contactos", "جهات الاتصال"],
  "Contact": ["Contacto", "جهة اتصال"],
  "Companies": ["Empresas", "الشركات"],
  "Company": ["Empresa", "شركة"],
  "Deals": ["Negocios", "الصفقات"],
  "Deal": ["Negocio", "صفقة"],
  "Leads": ["Clientes potenciales", "العملاء المحتملون"],
  "Lead": ["Cliente potencial", "عميل محتمل"],
  "Activities": ["Actividades", "الأنشطة"],
  "Activity": ["Actividad", "نشاط"],
  "Billing": ["Facturación", "الفوترة"],
  "Support": ["Soporte", "الدعم"],
  "Help center": ["Centro de ayuda", "مركز المساعدة"],
  "Article": ["Artículo", "مقال"],
  "Team": ["Equipo", "الفريق"],
  "Hiring": ["Contratación", "التوظيف"],
  "Job": ["Vacante", "وظيفة"],
  "Candidate": ["Candidato", "مرشح"],
  "Create job": ["Crear vacante", "إنشاء وظيفة"],
  "Edit job": ["Editar vacante", "تحرير الوظيفة"],
  "Blog": ["Blog", "المدوّنة"],
  "Post": ["Publicación", "منشور"],
  "Create post": ["Crear publicación", "إنشاء منشور"],
  "Edit post": ["Editar publicación", "تحرير المنشور"],
  "Feed": ["Novedades", "آخر المستجدات"],
  "Feed entry": ["Novedad", "مستجد"],
  "Pages": ["Páginas", "الصفحات"],
  "Pricing": ["Precios", "الأسعار"],
  "Checkout": ["Pago", "الدفع"],
  "FAQ": ["Preguntas frecuentes", "الأسئلة الشائعة"],
  "Create deal": ["Crear negocio", "إنشاء صفقة"],
  "Onboarding": ["Configuración inicial", "الإعداد الأولي"],
  "User profile": ["Perfil de usuario", "ملف المستخدم"],
  "Company profile": ["Perfil de empresa", "ملف الشركة"],
  "Team profile": ["Perfil del equipo", "ملف الفريق"],
  "Public site": ["Sitio público", "الموقع العام"],
  "Coming soon": ["Próximamente", "قريبًا"],
  "Maintenance": ["Mantenimiento", "الصيانة"],
  "Terms": ["Condiciones", "الشروط"],
  "Timeline": ["Cronología", "الجدول الزمني"],
  "Error 401": ["Error 401", "خطأ ٤٠١"],
  "Error 403": ["Error 403", "خطأ ٤٠٣"],
  "Error 404": ["Error 404", "خطأ ٤٠٤"],
  "Error 500": ["Error 500", "خطأ ٥٠٠"],
  "Error 503": ["Error 503", "خطأ ٥٠٣"],
  "Page not found": ["Página no encontrada", "الصفحة غير موجودة"],
  "Sign in": ["Iniciar sesión", "تسجيل الدخول"],
  "Sign up": ["Crear cuenta", "إنشاء حساب"],
  "Two-step code": ["Código de verificación", "رمز التحقق بخطوتين"],
  "Forgot password": ["Recuperar contraseña", "نسيت كلمة المرور"],
  "Reset password": ["Restablecer contraseña", "إعادة تعيين كلمة المرور"],
  "Verify email": ["Verificar correo", "التحقق من البريد"],
  "Lock screen": ["Bloquear pantalla", "قفل الشاشة"],
  "Signed out": ["Sesión cerrada", "تم تسجيل الخروج"],
  "Settings": ["Ajustes", "الإعدادات"],
  "Profile": ["Perfil", "الملف الشخصي"],
  "Security": ["Seguridad", "الأمان"],
  "Billing & plans": ["Facturación y planes", "الفوترة والخطط"],
  "Notifications": ["Notificaciones", "الإشعارات"],
  "Connections": ["Conexiones", "عمليات الربط"],
  "API keys": ["Claves de API", "مفاتيح واجهة البرمجة"],
  "Appearance": ["Apariencia", "المظهر"],
  "Team & members": ["Equipo y miembros", "الفريق والأعضاء"],
  "Data export": ["Exportar datos", "تصدير البيانات"],
  "Skip to content": ["Saltar al contenido", "انتقل إلى المحتوى"],
  "Main navigation": ["Navegación principal", "التنقل الرئيسي"],
  "Toggle the sidebar": ["Mostrar u ocultar la barra lateral", "إظهار الشريط الجانبي أو إخفاؤه"],
  "Search and commands": ["Búsqueda y comandos", "البحث والأوامر"],
  "Search…": ["Buscar…", "بحث…"],
  "Search pages, records and commands…": ["Buscar páginas, registros y comandos…", "ابحث في الصفحات والسجلات والأوامر…"],
  "No results found.": ["No se encontraron resultados.", "لم يُعثر على نتائج."],
  "Actions": ["Acciones", "الإجراءات"],
  "to move": ["para mover", "للتنقل"],
  "to open": ["para abrir", "للفتح"],
  "to close": ["para cerrar", "للإغلاق"],
  "Current": ["Actual", "الحالي"],
  "Keyboard shortcuts": ["Atajos de teclado", "اختصارات لوحة المفاتيح"],
  "These shortcuts work across Frontdesk.": ["Estos atajos funcionan en todo Frontdesk.", "تعمل هذه الاختصارات في جميع أنحاء Frontdesk."],
  "Show keyboard shortcuts": ["Mostrar atajos de teclado", "عرض اختصارات لوحة المفاتيح"],
  "Close a menu, dialog or panel": ["Cerrar un menú, diálogo o panel", "إغلاق قائمة أو نافذة أو لوحة"],
  "View as": ["Ver como", "العرض باسم"],
  "Your role": ["Tu rol", "دورك"],
  "Account": ["Cuenta", "الحساب"],
  "Workspace": ["Espacio de trabajo", "مساحة العمل"],
  "Owner": ["Propietario", "المالك"],
  "Administrator": ["Administrador", "المسؤول"],
  "Sales": ["Ventas", "المبيعات"],
  "Member": ["Miembro", "عضو"],
  "Viewer": ["Lector", "مشاهد"],
  "Sign out": ["Cerrar sesión", "تسجيل الخروج"],
  "Sign out of this workspace?": ["¿Cerrar sesión en este espacio de trabajo?", "هل تريد تسجيل الخروج من مساحة العمل؟"],
  "Use your email and password to sign back in.": ["Usa tu correo y contraseña para volver a entrar.", "استخدم بريدك وكلمة مرورك لتسجيل الدخول مجددًا."],
  "Stay signed in": ["Mantener la sesión", "البقاء مسجّل الدخول"],
  "Mark all read": ["Marcar todo como leído", "تحديد الكل كمقروء"],
  "Unread": ["Sin leer", "غير مقروء"],
  "{count} open": ["{count} abiertos", "المفتوحة: {count}"],
  "{count} unread": ["{count} sin leer", "{count} غير مقروءة"],
  "Original message deleted": ["Mensaje original eliminado", "حُذفت الرسالة الأصلية"],
  "See all notifications": ["Ver todas las notificaciones", "عرض كل الإشعارات"],
  "You're all caught up": ["Estás al día", "أنت مطّلع على كل شيء"],
  "Deal updates, tickets and team activity appear here.": ["Aquí aparecen negocios, solicitudes y actividad del equipo.", "تظهر هنا تحديثات الصفقات والتذاكر ونشاط الفريق."],
  "Updates from your workspace.": ["Novedades de tu espacio de trabajo.", "آخر التحديثات في مساحة عملك."],
  "This page is in preparation.": ["Esta página está en preparación.", "هذه الصفحة قيد الإعداد."],
  "Theme": ["Tema", "السمة"],
  "Light": ["Claro", "فاتح"],
  "Dark": ["Oscuro", "داكن"],
  "System": ["Sistema", "النظام"],
  "Appearance settings": ["Ajustes de apariencia", "إعدادات المظهر"],
  "How Frontdesk looks and moves on this device.": ["El aspecto y el movimiento de Frontdesk en este dispositivo.", "مظهر Frontdesk وحركته على هذا الجهاز."],
  "View": ["Vista", "عرض"],
  "Toggle columns": ["Elegir columnas", "اختيار الأعمدة"],
  "{column}, {sort}. Column options": ["{column}, {sort}. Opciones de columna", "{column}، {sort}. خيارات العمود"],
  "Sorted ascending": ["orden ascendente", "مرتّب تصاعديًا"],
  "Sorted descending": ["orden descendente", "مرتّب تنازليًا"],
  "Not sorted": ["sin ordenar", "غير مرتّب"],
  "Asc": ["Ascendente", "تصاعدي"],
  "Desc": ["Descendente", "تنازلي"],
  "Hide": ["Ocultar", "إخفاء"],
  "Selected rows": ["Filas seleccionadas", "الصفوف المحددة"],
  "Clear selection (Escape)": ["Quitar selección (Escape)", "مسح التحديد (Escape)"],
  "{count} row selected": ["{count} fila seleccionada", "تم تحديد {count} من الصفوف"],
  "{count} rows selected": ["{count} filas seleccionadas", "تم تحديد {count} من الصفوف"],
  "No results": ["Sin resultados", "لا توجد نتائج"],
  "No rows match these filters.": ["Ninguna fila coincide con estos filtros.", "لا توجد صفوف مطابقة لهذه الفلاتر."],
  "Rows per page": ["Filas por página", "الصفوف لكل صفحة"],
  "Page {page} of {total}": ["Página {page} de {total}", "الصفحة {page} من {total}"],
  "Page {page}": ["Página {page}", "الصفحة {page}"],
  "First page": ["Primera página", "الصفحة الأولى"],
  "Previous page": ["Página anterior", "الصفحة السابقة"],
  "Next page": ["Página siguiente", "الصفحة التالية"],
  "Last page": ["Última página", "الصفحة الأخيرة"],
  "{selected} of {total} selected": ["{selected} de {total} seleccionadas", "تم تحديد {selected} من {total}"],
  "{total} {records}": ["{total} {records}", "{total} {records}"],
  "row": ["fila", "صف"],
  "rows": ["filas", "صفًا"],
  "Practice director": ["Director de la clínica", "مدير العيادة"],
  "Clinic administrator": ["Administrador de clínica", "مسؤول إدارة العيادة"],
  "Decision maker": ["Responsable de decisiones", "صانع القرار"],
  "Reset": ["Restablecer", "إعادة تعيين"],
  "Reset all": ["Restablecer todo", "إعادة تعيين الكل"],
  "Some settings differ from the defaults.": ["Algunos ajustes han cambiado.", "تختلف بعض الإعدادات عن القيم الافتراضية."],
  "Everything is on its default.": ["Todos los ajustes son los predeterminados.", "جميع الإعدادات على قيمها الافتراضية."],
  "System follows your device.": ["El sistema sigue la configuración del dispositivo.", "يتبع النظام إعدادات جهازك."],
  "Sidebar": ["Barra lateral", "الشريط الجانبي"],
  "Choose how the sidebar sits beside the page.": ["Elige la posición de la barra junto a la página.", "اختر شكل الشريط الجانبي بجوار الصفحة."],
  "Inset": ["Enmarcada", "مدمج"],
  "Floating": ["Flotante", "عائم"],
  "Plain": ["Simple", "بسيط"],
  "Density": ["Densidad", "الكثافة"],
  "Compact fits more rows on a screen.": ["La densidad compacta muestra más filas.", "يعرض الوضع المضغوط صفوفًا أكثر."],
  "Comfortable": ["Cómoda", "مريح"],
  "Compact": ["Compacto", "مضغوط"],
  "Direction": ["Dirección", "الاتجاه"],
  "Right to left mirrors the whole admin.": ["De derecha a izquierda refleja todo el panel.", "يعكس اتجاه اليمين إلى اليسار لوحة الإدارة بالكامل."],
  "Left to right": ["De izquierda a derecha", "من اليسار إلى اليمين"],
  "Right to left": ["De derecha a izquierda", "من اليمين إلى اليسار"],
  "Layout": ["Diseño", "التخطيط"],
  "Choose where navigation sits.": ["Elige dónde se sitúa la navegación.", "اختر موضع شريط التنقل."],
  "Vertical": ["Vertical", "عمودي"],
  "Horizontal": ["Horizontal", "أفقي"],
  "Two-column": ["Dos columnas", "عمودان"],
  "Sidebar skin": ["Estilo de la barra lateral", "مظهر الشريط الجانبي"],
  "Set the sidebar’s surface color.": ["Cambia el color de fondo de la barra lateral.", "اضبط لون خلفية الشريط الجانبي."],
  "Default": ["Predeterminado", "افتراضي"],
  "Semi-dark": ["Semioscuro", "شبه داكن"],
  "Cards": ["Tarjetas", "البطاقات"],
  "Choose how cards sit on the page.": ["Elige el estilo de las tarjetas.", "اختر مظهر البطاقات على الصفحة."],
  "Bordered": ["Con borde", "بحدود"],
  "Shadowed": ["Con sombra", "بظل"],
  "Content width": ["Ancho del contenido", "عرض المحتوى"],
  "Set the reading width on wide screens.": ["Ajusta el ancho de lectura en pantallas grandes.", "اضبط عرض القراءة على الشاشات الواسعة."],
  "Full": ["Completo", "كامل"],
  "Boxed": ["Limitado", "محدود"],
  "Accent color": ["Color de acento", "لون التمييز"],
  "Accent, first row": ["Color de acento, primera fila", "لون التمييز، الصف الأول"],
  "Accent, second row": ["Color de acento, segunda fila", "لون التمييز، الصف الثاني"],
  "Used in charts, highlights and markers.": ["Se usa en gráficos, resaltados e indicadores.", "يُستخدم في الرسوم البيانية وعلامات التمييز."],
  "Teal": ["Verde azulado", "أخضر مزرق"],
  "Blue": ["Azul", "أزرق"],
  "Green": ["Verde", "أخضر"],
  "Amber": ["Ámbar", "كهرماني"],
  "Rose": ["Rosa", "وردي"],
  "Slate": ["Pizarra", "رمادي مزرق"],
  "Language": ["Idioma", "اللغة"],
  "Choose the interface language.": ["Elige el idioma de la interfaz.", "اختر لغة الواجهة."],
  "Motion style": ["Estilo de movimiento", "أسلوب الحركة"],
  "How every panel, menu and number moves.": ["Cómo se mueven paneles, menús y números.", "طريقة حركة اللوحات والقوائم والأرقام."],
  "Subtle": ["Sutil", "خفيف"],
  "Calm": ["Tranquilo", "هادئ"],
  "Springy": ["Elástico", "مرن"],
  "Snappy": ["Rápido", "سريع"],
  "Playful": ["Dinámico", "مرح"],
  "Motion speed": ["Velocidad de movimiento", "سرعة الحركة"],
  "Slower or quicker than the style's own pace.": ["Ajusta el ritmo del estilo de movimiento.", "اضبط سرعة أسلوب الحركة."],
  "Quicker": ["Más rápido", "أسرع"],
  "Slower": ["Más lento", "أبطأ"],
  "Paid": ["Pagada", "مدفوعة"],
  "Play preview": ["Reproducir vista previa", "تشغيل المعاينة"],
  "Add contact": ["Añadir contacto", "إضافة جهة اتصال"],
  "Edit contact": ["Editar contacto", "تعديل جهة الاتصال"],
  "Log activity": ["Registrar actividad", "تسجيل نشاط"],
} as const

const strings = {
  ...authStrings, ...settingsStrings, ...dashboardStrings, ...shellStrings, ...storeStrings, ...askStrings,
  ...mailStrings, ...chatStrings, ...notesStrings, ...frontStrings, ...pricingStrings, ...crmStrings, ...peopleTitles, ...teamStrings,
}

export type Message = keyof typeof strings

export function t(language: Language, key: Message): string {
  return language === "en" ? key : strings[key][language === "es" ? 0 : 1]
}

/** Dynamic page titles can be record names or other untranslated sample data. */
export function translate(language: Language, text: string): string {
  return Object.hasOwn(strings, text) ? t(language, text as Message) : text
}

const overrideKey = Symbol("frontdesk-language")

/** Public pages read their language from the address; the provider passes a getter that returns it, or null in the app. */
export function provideLanguageOverride(language: () => Language | null) {
  setContext(overrideKey, language)
}

/** The language to show, read when called, so markup that calls it follows a change. */
export function useLanguage(): () => Language {
  const provided = getContext<(() => Language | null) | undefined>(overrideKey)
  const store = useStore()
  return () => provided?.() ?? store.state.appearance.language
}

export function useT() {
  const language = useLanguage()
  const translateKey = (key: Message) => t(language(), key)
  return Object.defineProperty(translateKey, "language", { get: language }) as typeof translateKey & { readonly language: Language }
}

/** Screen reader text for list changes in the reader's language; undefined keeps the component's English. */
export function useListAnnouncement(): () => ((change: ListAnnouncement) => string) | undefined {
  const translate = useT()
  const announce = (change: ListAnnouncement) => {
    if (change.type === "removed") return fill(translate("{label} removed"), { label: change.label })
    if (change.loading) return translate("Loading")
    if (!change.count) return translate("No results")
    return counted(translate, change.count, "{count} result", "{count} results")
  }
  return () => translate.language === "en" ? undefined : announce
}
