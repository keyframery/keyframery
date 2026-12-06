"use client"

/* Strings for Users, Roles, Invoices, Subscriptions, Support tickets and the Support dashboard.
   Keys are the English text; `{name}` placeholders are filled by `usePeopleT()`. */

import { useCallback } from "react"

import { t as sharedT, translate, useLanguage, type Language, type Message } from "./i18n"

const support = {
  // Ticket fields
  "Open": ["Abierta", "مفتوحة"],
  "Pending": ["Pendiente", "معلّقة"],
  "Resolved": ["Resuelta", "محلولة"],
  "Closed": ["Cerrada", "مغلقة"],
  "Urgent": ["Urgente", "عاجلة"],
  "High": ["Alta", "عالية"],
  "Normal": ["Normal", "عادية"],
  "Low": ["Baja", "منخفضة"],
  "Email": ["Correo", "البريد الإلكتروني"],
  "Web": ["Web", "الويب"],
  "Web form": ["Formulario web", "نموذج الويب"],
  "On time": ["A tiempo", "في الموعد"],
  "Breached": ["Incumplido", "تم تجاوزه"],
  "Counting down": ["En curso", "قيد العد التنازلي"],
  "No active SLA": ["Sin SLA activo", "لا يوجد اتفاق خدمة نشط"],
  "{time} left": ["Quedan {time}", "متبقٍ {time}"],
  "{h}h {m}m": ["{h} h {m} min", "{h} س {m} د"],
  "{m}m": ["{m} min", "{m} د"],
  "Status": ["Estado", "الحالة"],
  "Priority": ["Prioridad", "الأولوية"],
  "Assignee": ["Responsable", "المسؤول"],
  "First response SLA": ["SLA de primera respuesta", "مهلة الرد الأول"],
  "SLA": ["SLA", "اتفاق الخدمة"],
  "Updated": ["Actualizada", "آخر تحديث"],
  "Unassigned": ["Sin asignar", "غير مُسندة"],
  "Unknown requester": ["Solicitante desconocido", "مقدّم طلب غير معروف"],
  "Ticket {number}: {subject}": ["Solicitud {number}: {subject}", "التذكرة {number}: {subject}"],
  "1 ticket": ["1 solicitud", "تذكرة واحدة"],
  "{count} tickets": ["{count} solicitudes", "{count} تذاكر"],
  "{count} open or pending": ["{count} abiertas o pendientes", "{count} مفتوحة أو معلّقة"],
  "Export all": ["Exportar todo", "تصدير الكل"],
  "Export selected": ["Exportar selección", "تصدير المحدد"],
  "Exported 1 ticket": ["1 solicitud exportada", "تم تصدير تذكرة واحدة"],
  "Exported {count} tickets": ["{count} solicitudes exportadas", "تم تصدير {count} تذاكر"],
  "Ticket, subject or customer": ["Solicitud, asunto o cliente", "التذكرة أو الموضوع أو العميل"],
  "No tickets match": ["Ninguna solicitud coincide", "لا توجد تذاكر مطابقة"],
  "Try another search or clear a filter.": ["Prueba otra búsqueda o quita un filtro.", "جرّب بحثًا آخر أو امسح أحد عوامل التصفية."],
  // Ticket detail
  "Merge ticket": ["Combinar solicitud", "دمج التذكرة"],
  "Close ticket": ["Cerrar solicitud", "إغلاق التذكرة"],
  "Reopen ticket": ["Reabrir solicitud", "إعادة فتح التذكرة"],
  "This ticket was merged into": ["Esta solicitud se combinó con", "دُمجت هذه التذكرة في"],
  "Conversation": ["Conversación", "المحادثة"],
  "Unknown sender": ["Remitente desconocido", "مرسل غير معروف"],
  "Internal note": ["Nota interna", "ملاحظة داخلية"],
  "Ticket context": ["Contexto de la solicitud", "سياق التذكرة"],
  "Ticket details": ["Detalles de la solicitud", "تفاصيل التذكرة"],
  "Tags": ["Etiquetas", "الوسوم"],
  "Created": ["Creada", "تاريخ الإنشاء"],
  "Opened": ["Abiertas", "مفتوحة"],
  "Requester": ["Solicitante", "مقدّم الطلب"],
  "Close ticket #{number}?": ["¿Cerrar la solicitud #{number}?", "إغلاق التذكرة #{number}؟"],
  "Reopen this ticket if a new reply or internal note is needed.": ["Reábrela si hace falta una respuesta o nota interna nueva.", "أعد فتح التذكرة إذا احتجت إلى رد أو ملاحظة داخلية جديدة."],
  "Keep open": ["Mantener abierta", "إبقاؤها مفتوحة"],
  "Reply": ["Responder", "رد"],
  "Message type": ["Tipo de mensaje", "نوع الرسالة"],
  "Reply to requester": ["Respuesta al solicitante", "الرد على مقدّم الطلب"],
  "Add a note visible to your team…": ["Añade una nota visible para tu equipo…", "أضف ملاحظة يراها فريقك…"],
  "Reply to the requester…": ["Responde al solicitante…", "اكتب ردك على مقدّم الطلب…"],
  "Macros": ["Macros", "الردود الجاهزة"],
  "Inserts the reply": ["Inserta la respuesta", "يُدرج الرد"],
  "Inserts the reply and sets {status}": ["Inserta la respuesta y cambia a {status}", "يُدرج الرد ويغيّر الحالة إلى {status}"],
  "Then set status to {status}": ["Después cambiar a {status}", "ثم تغيير الحالة إلى {status}"],
  "Keep the current status": ["Mantener el estado actual", "الإبقاء على الحالة الحالية"],
  "Add note": ["Añadir nota", "إضافة ملاحظة"],
  "Send reply": ["Enviar respuesta", "إرسال الرد"],
  "Merge ticket #{number}": ["Combinar la solicitud #{number}", "دمج التذكرة #{number}"],
  "Copy the conversation into another ticket and close this one. This can’t be undone.": ["Copia la conversación en otra solicitud y cierra esta. No se puede deshacer.", "انسخ المحادثة إلى تذكرة أخرى وأغلق هذه التذكرة. لا يمكن التراجع عن ذلك."],
  "Destination ticket": ["Solicitud de destino", "التذكرة الهدف"],
  "Choose a ticket": ["Elige una solicitud", "اختر تذكرة"],
  "Merge tickets": ["Combinar solicitudes", "دمج التذاكر"],
  "Cancel": ["Cancelar", "إلغاء"],
  "{size} KB": ["{size} KB", "{size} ك.ب"],
  // Support dashboard
  "Ticket volume, response time and customer satisfaction.": ["Volumen de solicitudes, tiempo de respuesta y satisfacción del cliente.", "حجم التذاكر وزمن الرد ورضا العملاء."],
  "Reporting period": ["Periodo del informe", "فترة التقرير"],
  "{days} days": ["{days} días", "{days} يومًا"],
  "Support metrics": ["Métricas de soporte", "مؤشرات الدعم"],
  "Open tickets": ["Solicitudes abiertas", "التذاكر المفتوحة"],
  "First response": ["Primera respuesta", "الرد الأول"],
  "SLA met": ["SLA cumplido", "الالتزام بالمهلة"],
  "CSAT": ["CSAT", "رضا العملاء"],
  "{open} open · {pending} pending": ["{open} abiertas · {pending} pendientes", "{open} مفتوحة · {pending} معلّقة"],
  "Across {count} first replies": ["En {count} primeras respuestas", "عبر {count} ردود أولى"],
  "{met} of {assessed} assessed": ["{met} de {assessed} evaluadas", "{met} من {assessed} تم تقييمها"],
  "From {count} ratings": ["De {count} valoraciones", "من {count} تقييمات"],
  "Ticket volume": ["Volumen de solicitudes", "حجم التذاكر"],
  "Opened and resolved in the last {days} days": ["Abiertas y resueltas en los últimos {days} días", "المفتوحة والمحلولة خلال آخر {days} يومًا"],
  "Tickets opened and resolved over time": ["Solicitudes abiertas y resueltas en el tiempo", "التذاكر المفتوحة والمحلولة عبر الزمن"],
  "Tickets by channel": ["Solicitudes por canal", "التذاكر حسب القناة"],
  "{count} opened in the last {days} days": ["{count} abiertas en los últimos {days} días", "{count} فُتحت خلال آخر {days} يومًا"],
  "{channel} share of opened tickets": ["Proporción de {channel} en las solicitudes abiertas", "حصة {channel} من التذاكر المفتوحة"],
  "First reply {time}": ["Primera respuesta {time}", "الرد الأول {time}"],
  "CSAT {score}": ["CSAT {score}", "الرضا {score}"],
  "No replies yet": ["Aún sin respuestas", "لا ردود بعد"],
  "No ratings": ["Sin valoraciones", "لا تقييمات"],
  "Awaiting first reply": ["Esperando primera respuesta", "بانتظار الرد الأول"],
  "{count} active tickets, earliest deadline first": ["{count} solicitudes activas, por vencimiento más próximo", "{count} تذاكر نشطة، الأقرب موعدًا أولًا"],
  "Every active ticket has a first reply.": ["Todas las solicitudes activas tienen primera respuesta.", "جميع التذاكر النشطة لديها رد أول."],
  "Due soon": ["Vence pronto", "تستحق قريبًا"],
} as const

const users = {
  "Active": ["Activo", "نشط"],
  "Invited": ["Invitado", "مدعو"],
  "Unverified": ["Sin verificar", "غير موثّق"],
  "Department": ["Departamento", "القسم"],
  "Last active": ["Última actividad", "آخر نشاط"],
  "User view": ["Vista de usuarios", "طريقة عرض المستخدمين"],
  "Table view": ["Vista de tabla", "عرض الجدول"],
  "Cards view": ["Vista de tarjetas", "عرض البطاقات"],
  "1 member": ["1 miembro", "عضو واحد"],
  "{count} members": ["{count} miembros", "{count} أعضاء"],
  "{count} active in {workspace}": ["{count} activos en {workspace}", "{count} نشطون في {workspace}"],
  "Search people…": ["Buscar personas…", "ابحث عن أشخاص…"],
  "No users match": ["Ningún usuario coincide", "لا يوجد مستخدمون مطابقون"],
  "Try another name or clear the filters.": ["Prueba otro nombre o quita los filtros.", "جرّب اسمًا آخر أو امسح عوامل التصفية."],
  "users": ["usuarios", "مستخدمين"],
  "Contact details": ["Datos de contacto", "بيانات الاتصال"],
  "Phone": ["Teléfono", "الهاتف"],
  "Time zone": ["Zona horaria", "المنطقة الزمنية"],
  "About": ["Acerca de", "نبذة"],
  "Workspace access": ["Acceso al espacio de trabajo", "الوصول إلى مساحة العمل"],
  "Account security": ["Seguridad de la cuenta", "أمان الحساب"],
  "Email verification": ["Verificación del correo", "التحقق من البريد"],
  "Verified {date}": ["Verificado el {date}", "تم التحقق في {date}"],
  "Pending verification": ["Verificación pendiente", "بانتظار التحقق"],
  "Two-step verification": ["Verificación en dos pasos", "التحقق بخطوتين"],
  "Enabled": ["Activada", "مفعّل"],
  "Off": ["Desactivada", "متوقف"],
  "Active sessions": ["Sesiones activas", "الجلسات النشطة"],
  "This session": ["Esta sesión", "هذه الجلسة"],
  "No active sessions.": ["No hay sesiones activas.", "لا توجد جلسات نشطة."],
  "Recent activity": ["Actividad reciente", "النشاط الأخير"],
  "No activity to show for this user.": ["No hay actividad de este usuario.", "لا يوجد نشاط لهذا المستخدم."],
  "This user has no permissions.": ["Este usuario no tiene permisos.", "ليس لدى هذا المستخدم أي أذونات."],
  "View and manage": ["Ver y gestionar", "عرض وإدارة"],
  "Manage": ["Gestionar", "إدارة"],
  "View": ["Ver", "عرض"],
  "No details available.": ["No hay detalles disponibles.", "لا توجد تفاصيل."],
  "Data export": ["Exportación de datos", "تصدير البيانات"],
  "Enter a full name.": ["Escribe el nombre completo.", "أدخل الاسم الكامل."],
  "Enter a valid email address.": ["Escribe un correo válido.", "أدخل بريدًا إلكترونيًا صالحًا."],
  "This email already belongs to a user.": ["Este correo ya pertenece a un usuario.", "هذا البريد مستخدم لدى مستخدم آخر."],
  "Choose a role for this user.": ["Elige un rol para este usuario.", "اختر دورًا لهذا المستخدم."],
  "The user could not be saved.": ["No se pudo guardar el usuario.", "تعذّر حفظ المستخدم."],
  "Add a teammate to {workspace}.": ["Añade a alguien del equipo a {workspace}.", "أضف عضوًا إلى فريق {workspace}."],
  "User details": ["Datos del usuario", "بيانات المستخدم"],
  "Full name": ["Nombre completo", "الاسم الكامل"],
  "Job title": ["Puesto", "المسمى الوظيفي"],
  "Choose a role": ["Elige un rol", "اختر دورًا"],
  "Save changes": ["Guardar cambios", "حفظ التغييرات"],
  "Remove user": ["Quitar usuario", "إزالة المستخدم"],
  "Remove {name}?": ["¿Quitar a {name}?", "إزالة {name}؟"],
  "{name} loses access right away. Contacts, deals, tickets and other records they own move to you.": ["{name} pierde el acceso de inmediato. Sus contactos, negocios, solicitudes y demás registros pasan a ti.", "سيفقد {name} الوصول فورًا، وتنتقل إليك جهات الاتصال والصفقات والتذاكر وغيرها من السجلات التي يملكها."],
  "Keep user": ["Mantener usuario", "الإبقاء على المستخدم"],
  "The user could not be removed.": ["No se pudo quitar al usuario.", "تعذّرت إزالة المستخدم."],
} as const

const strings = { ...support, ...users } as const

export type PeopleMessage = keyof typeof strings | Message
export type PeopleVars = Record<string, string | number>

export function peopleText(language: Language, key: PeopleMessage, vars?: PeopleVars): string {
  const text = language === "en" ? key
    : Object.hasOwn(strings, key) ? strings[key as keyof typeof strings][language === "es" ? 0 : 1]
    : sharedT(language, key as Message)
  return vars ? text.replace(/\{(\w+)\}/g, (match, name: string) => name in vars ? String(vars[name]) : match) : text
}

/** For labels that come from data (role names, permission areas): translated when the dictionary has them. */
export function peopleTextOrSelf(language: Language, text: string) {
  return Object.hasOwn(strings, text) ? peopleText(language, text as keyof typeof strings) : translate(language, text)
}

/** `t("{count} tickets", { count: 3 })`. Falls back to the shared dictionary for nav and page titles. */
export function usePeopleT() {
  const language = useLanguage()
  return useCallback((key: PeopleMessage, vars?: PeopleVars) => peopleText(language, key, vars), [language])
}

export function usePeopleLabel() {
  const language = useLanguage()
  return useCallback((text: string) => peopleTextOrSelf(language, text), [language])
}

export type PeopleT = ReturnType<typeof usePeopleT>

/** "1h 15m", or "45m". */
export function duration(minutes: number, t: PeopleT) {
  const rounded = Math.max(0, Math.round(minutes))
  return rounded >= 60 ? t("{h}h {m}m", { h: Math.floor(rounded / 60), m: rounded % 60 }) : t("{m}m", { m: rounded })
}

/** Picks the singular or plural key by count. */
export const countKey = <K extends PeopleMessage>(n: number, one: K, many: K) => n === 1 ? one : many
