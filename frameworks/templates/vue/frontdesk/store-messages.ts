/* Errors and notices the store's people, billing and support verbs raise. They reach the page and Ask
   as thrown messages, so they are written in the workspace language. No imports: the store loads this. */

type Language = "en" | "es" | "ar"

const messages = {
  // Invoices
  "Paid and void invoices can’t be edited. Void an unpaid invoice to cancel it.": ["Las facturas pagadas o anuladas no se pueden editar. Anula una factura pendiente para cancelarla.", "لا يمكن تعديل الفواتير المدفوعة أو الملغاة. ألغِ فاتورة غير مدفوعة لإلغائها."],
  "Paid and void invoices are kept for the record and can’t be deleted.": ["Las facturas pagadas o anuladas se conservan como registro y no se pueden eliminar.", "تُحفظ الفواتير المدفوعة أو الملغاة للسجل ولا يمكن حذفها."],
  "Add at least one line item.": ["Añade al menos un concepto.", "أضف بندًا واحدًا على الأقل."],
  "Each line item needs a quantity above zero.": ["Cada concepto necesita una cantidad mayor que cero.", "يحتاج كل بند إلى كمية أكبر من صفر."],
  "Each line item needs a price of zero or more.": ["Cada concepto necesita un precio de cero o más.", "يحتاج كل بند إلى سعر يساوي صفرًا أو أكثر."],
  "Enter a tax rate from 0 to 100.": ["Introduce un impuesto entre 0 y 100.", "أدخل نسبة ضريبة من 0 إلى 100."],
  "Enter a discount between zero and the subtotal.": ["Introduce un descuento entre cero y el subtotal.", "أدخل خصمًا بين الصفر والمجموع الفرعي."],
  "Enter an invoice number.": ["Introduce un número de factura.", "أدخل رقم الفاتورة."],
  "Invoice number {number} is already in use.": ["El número de factura {number} ya está en uso.", "رقم الفاتورة {number} مستخدم بالفعل."],
  "Choose a company for this invoice.": ["Elige una empresa para esta factura.", "اختر شركة لهذه الفاتورة."],
  "Invoice saved": ["Factura guardada", "تم حفظ الفاتورة"],
  "Invoice created": ["Factura creada", "تم إنشاء الفاتورة"],
  // Subscriptions
  "Canceled subscriptions can’t be paused.": ["Las suscripciones canceladas no se pueden pausar.", "لا يمكن إيقاف الاشتراكات الملغاة مؤقتًا."],
  "Canceled subscriptions can’t be resumed. Start a new subscription instead.": ["Las suscripciones canceladas no se pueden reanudar. Crea una suscripción nueva.", "لا يمكن استئناف الاشتراكات الملغاة. ابدأ اشتراكًا جديدًا بدلًا من ذلك."],
  "Canceled subscriptions can’t be changed.": ["Las suscripciones canceladas no se pueden cambiar.", "لا يمكن تغيير الاشتراكات الملغاة."],
  "Enter between 1 and {seats} seats.": ["Introduce entre 1 y {seats} puestos.", "أدخل من 1 إلى {seats} مقاعد."],
  "New subscriptions start active or in a trial.": ["Las suscripciones nuevas empiezan activas o en prueba.", "تبدأ الاشتراكات الجديدة نشطة أو تجريبية."],
  "Subscription saved": ["Suscripción guardada", "تم حفظ الاشتراك"],
  "Subscription created": ["Suscripción creada", "تم إنشاء الاشتراك"],
  // Members
  "Member removed. Their records moved to you.": ["Miembro eliminado. Sus registros pasaron a ti.", "تمت إزالة العضو، وانتقلت سجلاته إليك."],
  "You can’t take over their {areas} records. Ask someone who can edit {areas} to remove {name}.": ["No puedes asumir sus registros de {areas}. Pide a alguien que pueda editar {areas} que quite a {name}.", "لا يمكنك تولّي سجلاته في {areas}. اطلب من شخص يمكنه التعديل في {areas} إزالة {name}."],
  "CRM": ["CRM", "إدارة العملاء"],
  "Support": ["Soporte", "الدعم"],
  "Hiring": ["Contratación", "التوظيف"],
  "Projects": ["Proyectos", "المشاريع"],
  "Tasks": ["Tareas", "المهام"],
  "Files": ["Archivos", "الملفات"],
  "Calendar": ["Calendario", "التقويم"],
  // Roles
  "You can only change roles whose access you have.": ["Solo puedes cambiar roles cuyos permisos tienes.", "يمكنك تغيير الأدوار التي تملك صلاحياتها فقط."],
  "Enter a role name.": ["Introduce un nombre para el rol.", "أدخل اسم الدور."],
  "A role named {name} already exists.": ["Ya existe un rol llamado {name}.", "يوجد دور باسم {name} بالفعل."],
  // Tickets
  "This ticket was merged into another ticket and can’t be changed.": ["Esta solicitud se combinó con otra y no se puede cambiar.", "دُمجت هذه التذكرة في تذكرة أخرى ولا يمكن تغييرها."],
  "Reopen this ticket before replying.": ["Reabre esta solicitud antes de responder.", "أعد فتح هذه التذكرة قبل الرد."],
  "Choose a destination ticket that isn’t closed.": ["Elige una solicitud de destino que no esté cerrada.", "اختر تذكرة وجهة غير مغلقة."],
  "Choose a different ticket.": ["Elige otra solicitud.", "اختر تذكرة مختلفة."],
  "Choose tickets that haven’t already been merged.": ["Elige solicitudes que no se hayan combinado ya.", "اختر تذاكر لم تُدمج من قبل."],
  "Ticket saved": ["Solicitud guardada", "تم حفظ التذكرة"],
} as const satisfies Record<string, readonly [string, string]>

export type StoreMessage = keyof typeof messages

/** The message in the workspace language, with `{name}` filled. Values sit in Unicode isolates so names read in RTL. */
export function storeText(language: Language, key: StoreMessage, vars?: Record<string, string | number>) {
  const text = language === "en" ? key : messages[key][language === "es" ? 0 : 1]
  return vars ? text.replace(/\{(\w+)\}/g, (match, name: string) => name in vars ? isolate(vars[name]) : match) : text
}

/** Wraps a user value in FIRST STRONG ISOLATE … POP DIRECTIONAL ISOLATE. Numbers stay as they are. */
export function isolate(value: string | number) {
  return typeof value === "number" ? String(value) : `⁨${value}⁩`
}

/** Removes isolates, for text that is stored rather than shown. */
export const stripIsolates = (text: string) => text.replace(/[⁦-⁩]/g, "")
