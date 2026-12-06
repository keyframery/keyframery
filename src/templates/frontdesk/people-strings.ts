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

const roles = {
  "Manage what teammates can see and change in the workspace.": ["Gestiona qué puede ver y cambiar cada persona del equipo.", "تحكّم فيما يمكن لأعضاء الفريق رؤيته وتغييره في مساحة العمل."],
  "Create role": ["Crear rol", "إنشاء دور"],
  "Duplicate role": ["Duplicar rol", "تكرار الدور"],
  "Delete role": ["Eliminar rol", "حذف الدور"],
  "Built-in": ["Predefinido", "مدمج"],
  "Custom": ["Personalizado", "مخصص"],
  "1 permission": ["1 permiso", "إذن واحد"],
  "{count} permissions": ["{count} permisos", "{count} أذونات"],
  "{name} copy": ["Copia de {name}", "نسخة من {name}"],
  "Enter a role name.": ["Escribe un nombre para el rol.", "أدخل اسم الدور."],
  "Choose a name that isn’t already in use.": ["Elige un nombre que no esté en uso.", "اختر اسمًا غير مستخدم."],
  "The role could not be saved.": ["No se pudo guardar el rol.", "تعذّر حفظ الدور."],
  "Copy the permissions from {name} into a new role.": ["Copia los permisos de {name} en un rol nuevo.", "انسخ أذونات {name} إلى دور جديد."],
  "Name the role, then choose its permissions.": ["Pon nombre al rol y elige sus permisos.", "سمِّ الدور ثم اختر أذوناته."],
  "Role name": ["Nombre del rol", "اسم الدور"],
  "Description": ["Descripción", "الوصف"],
  "The role could not be deleted.": ["No se pudo eliminar el rol.", "تعذّر حذف الدور."],
  "Assigned users": ["Usuarios asignados", "المستخدمون المُسندون"],
  "Assign member": ["Asignar miembro", "إسناد عضو"],
  "Delete {name}?": ["¿Eliminar {name}?", "حذف {name}؟"],
  "This role will be removed from the workspace.": ["Este rol se quitará del espacio de trabajo.", "ستتم إزالة هذا الدور من مساحة العمل."],
  "Permission matrix": ["Matriz de permisos", "مصفوفة الأذونات"],
  "Manage includes permission to view.": ["Gestionar incluye permiso para ver.", "الإدارة تتضمن إذن العرض."],
  "Access granted to this role.": ["Acceso concedido a este rol.", "الوصول الممنوح لهذا الدور."],
  "Area": ["Área", "المجال"],
  "{action} {area}": ["{action}: {area}", "{action}: {area}"],
  "Allowed": ["Permitido", "مسموح"],
  "Not available": ["No disponible", "غير متاح"],
  "Discard changes": ["Descartar cambios", "تجاهل التغييرات"],
  "Save permissions": ["Guardar permisos", "حفظ الأذونات"],
  "Save these permissions?": ["¿Guardar estos permisos?", "حفظ هذه الأذونات؟"],
  "The changes apply immediately to {members} with the {role} role.": ["Los cambios se aplican de inmediato a {members} con el rol {role}.", "تُطبَّق التغييرات فورًا على {members} لديهم دور {role}."],
  "These permissions apply when someone is assigned the {role} role.": ["Estos permisos se aplican cuando alguien recibe el rol {role}.", "تُطبَّق هذه الأذونات عند إسناد دور {role} لأحد الأعضاء."],
  "The permissions could not be saved.": ["No se pudieron guardar los permisos.", "تعذّر حفظ الأذونات."],
  "The role could not be assigned.": ["No se pudo asignar el rol.", "تعذّر إسناد الدور."],
  "Assign {role}": ["Asignar {role}", "إسناد {role}"],
  "Choose a teammate. Their access changes immediately.": ["Elige a alguien del equipo. Su acceso cambia de inmediato.", "اختر عضوًا من الفريق. يتغير وصوله فورًا."],
  "Choose a user": ["Elige un usuario", "اختر مستخدمًا"],
  "Assign role": ["Asignar rol", "إسناد الدور"],
  // Built-in role descriptions (sample data, translated with the role names)
  "Full access to Larkspur and its workspace settings.": ["Acceso total a Larkspur y a los ajustes del espacio de trabajo.", "وصول كامل إلى Larkspur وإعدادات مساحة العمل."],
  "Manages workspace operations, access and billing.": ["Gestiona las operaciones, el acceso y la facturación.", "يدير عمليات مساحة العمل والوصول والفوترة."],
  "Manages the pipeline and works across shared apps.": ["Gestiona el embudo de ventas y trabaja en las apps compartidas.", "يدير مسار المبيعات ويعمل عبر التطبيقات المشتركة."],
  "Manages support conversations and sees customer records.": ["Gestiona las conversaciones de soporte y ve los registros de clientes.", "يدير محادثات الدعم ويطّلع على سجلات العملاء."],
  "Works in the team's shared apps and project spaces.": ["Trabaja en las apps y proyectos compartidos del equipo.", "يعمل في تطبيقات الفريق المشتركة ومساحات المشاريع."],
  "Reads shared work and sales reports.": ["Consulta el trabajo compartido y los informes de ventas.", "يطّلع على العمل المشترك وتقارير المبيعات."],
} as const

const invoices = {
  "Draft": ["Borrador", "مسودة"],
  "Sent": ["Enviada", "مُرسلة"],
  "Overdue": ["Vencida", "متأخرة"],
  "Void": ["Anulada", "ملغاة"],
  "Former client": ["Antiguo cliente", "عميل سابق"],
  "Client": ["Cliente", "العميل"],
  "Issued": ["Emitida", "تاريخ الإصدار"],
  "Due date": ["Vencimiento", "تاريخ الاستحقاق"],
  "Due": ["Vence", "الاستحقاق"],
  "Total": ["Total", "الإجمالي"],
  "Outstanding": ["Pendiente de cobro", "مستحقة"],
  "Collected": ["Cobrado", "المحصّل"],
  "1 invoice": ["1 factura", "فاتورة واحدة"],
  "{count} invoices": ["{count} facturas", "{count} فواتير"],
  "Track client bills and payments across your workspace.": ["Sigue las facturas y los pagos de tus clientes.", "تابع فواتير العملاء ومدفوعاتهم في مساحة العمل."],
  "Search invoices or clients": ["Buscar facturas o clientes", "ابحث في الفواتير أو العملاء"],
  "No matching invoices": ["Ninguna factura coincide", "لا توجد فواتير مطابقة"],
  "Try a different search or clear the status filter.": ["Prueba otra búsqueda o quita el filtro de estado.", "جرّب بحثًا آخر أو امسح عامل تصفية الحالة."],
  "Back to invoices": ["Volver a facturas", "العودة إلى الفواتير"],
  "Back to invoice": ["Volver a la factura", "العودة إلى الفاتورة"],
  "Preview": ["Vista previa", "معاينة"],
  "Send invoice": ["Enviar factura", "إرسال الفاتورة"],
  "Mark paid": ["Marcar como pagada", "تعليم كمدفوعة"],
  "Invoice actions": ["Acciones de la factura", "إجراءات الفاتورة"],
  "Duplicate invoice": ["Duplicar factura", "تكرار الفاتورة"],
  "Void invoice": ["Anular factura", "إلغاء الفاتورة"],
  "Delete draft": ["Eliminar borrador", "حذف المسودة"],
  "Line items": ["Conceptos", "البنود"],
  "Qty": ["Cant.", "الكمية"],
  "Rate": ["Precio", "السعر"],
  "Amount": ["Importe", "المبلغ"],
  "Notes": ["Notas", "ملاحظات"],
  "Invoice details": ["Detalles de la factura", "تفاصيل الفاتورة"],
  "Bill to": ["Facturar a", "الفاتورة باسم"],
  "Invoice activity": ["Actividad de la factura", "سجل الفاتورة"],
  "Last sent": ["Último envío", "آخر إرسال"],
  "Voided": ["Anulada el", "تاريخ الإلغاء"],
  "Sent to": ["Enviada a", "أُرسلت إلى"],
  "{number} · {total} · Due {date}": ["{number} · {total} · Vence el {date}", "{number} · {total} · تستحق في {date}"],
  "The invoice could not be sent.": ["No se pudo enviar la factura.", "تعذّر إرسال الفاتورة."],
  "The invoice could not be updated.": ["No se pudo actualizar la factura.", "تعذّر تحديث الفاتورة."],
  "Recipient email": ["Correo del destinatario", "بريد المستلم"],
  "Mark this invoice paid?": ["¿Marcar esta factura como pagada?", "تعليم هذه الفاتورة كمدفوعة؟"],
  "Void this invoice?": ["¿Anular esta factura?", "إلغاء هذه الفاتورة؟"],
  "Confirm that {client} paid {amount} for {number}.": ["Confirma que {client} pagó {amount} por {number}.", "أكّد أن {client} دفع {amount} مقابل {number}."],
  "the client": ["el cliente", "العميل"],
  "{number} will remain in your records and can no longer be collected.": ["{number} seguirá en tus registros y ya no se podrá cobrar.", "ستبقى {number} في سجلاتك ولن يمكن تحصيلها."],
  "Delete draft {number}?": ["¿Eliminar el borrador {number}?", "حذف المسودة {number}؟"],
  "The draft is removed. Sent, paid and void invoices stay on record.": ["Se elimina el borrador. Las facturas enviadas, pagadas y anuladas se conservan.", "ستُحذف المسودة. تبقى الفواتير المرسلة والمدفوعة والملغاة في السجل."],
  "Keep draft": ["Conservar borrador", "الإبقاء على المسودة"],
  "Subtotal": ["Subtotal", "المجموع الفرعي"],
  "Discount": ["Descuento", "الخصم"],
  "Tax ({rate}%)": ["Impuesto ({rate} %)", "الضريبة ({rate}%)"],
  "Total (USD)": ["Total (USD)", "الإجمالي (دولار أمريكي)"],
  // Editor
  "Paid and void invoices can’t be changed. Void an unpaid invoice to cancel it, or duplicate this one to start a new draft.": ["Las facturas pagadas y anuladas no se pueden cambiar. Anula una factura sin pagar para cancelarla o duplica esta para empezar un borrador.", "لا يمكن تغيير الفواتير المدفوعة أو الملغاة. ألغِ الفاتورة غير المدفوعة لإبطالها، أو كرّر هذه الفاتورة لبدء مسودة جديدة."],
  "Choose a company.": ["Elige una empresa.", "اختر شركة."],
  "Choose a date on or after the issue date.": ["Elige una fecha igual o posterior a la de emisión.", "اختر تاريخًا في يوم الإصدار أو بعده."],
  "Enter a tax rate from 0 to 100.": ["Escribe un impuesto entre 0 y 100.", "أدخل نسبة ضريبة من 0 إلى 100."],
  "Enter a discount between zero and the subtotal.": ["Escribe un descuento entre cero y el subtotal.", "أدخل خصمًا بين الصفر والمجموع الفرعي."],
  "Enter a description.": ["Escribe una descripción.", "أدخل وصفًا."],
  "Enter a quantity from 0.01 to 10,000.": ["Escribe una cantidad entre 0,01 y 10.000.", "أدخل كمية من 0.01 إلى 10,000."],
  "Enter a price from $0 to $1,000,000.": ["Escribe un precio entre 0 $ y 1.000.000 $.", "أدخل سعرًا من 0 إلى 1,000,000 دولار."],
  "The invoice could not be saved.": ["No se pudo guardar la factura.", "تعذّر حفظ الفاتورة."],
  "Prepare a bill before sending it to a client.": ["Prepara una factura antes de enviarla a un cliente.", "جهّز الفاتورة قبل إرسالها إلى العميل."],
  "Client and payment terms": ["Cliente y condiciones de pago", "العميل وشروط الدفع"],
  "Choose a company": ["Elige una empresa", "اختر شركة"],
  "Billing contact": ["Contacto de facturación", "جهة اتصال الفوترة"],
  "No contact selected": ["Sin contacto", "لم يتم اختيار جهة اتصال"],
  "Item {n}": ["Concepto {n}", "البند {n}"],
  "Item name": ["Nombre del concepto", "اسم البند"],
  "e.g. Growth subscription": ["p. ej., suscripción Growth", "مثال: اشتراك Growth"],
  "Quantity": ["Cantidad", "الكمية"],
  "Unit price (USD)": ["Precio unitario (USD)", "سعر الوحدة (دولار)"],
  "Remove item {n}": ["Quitar concepto {n}", "إزالة البند {n}"],
  "Item details": ["Detalles del concepto", "تفاصيل البند"],
  "Optional details for the client": ["Detalles opcionales para el cliente", "تفاصيل اختيارية للعميل"],
  "Add line item": ["Añadir concepto", "إضافة بند"],
  "Message for the client": ["Mensaje para el cliente", "رسالة إلى العميل"],
  "Optional message on the invoice": ["Mensaje opcional en la factura", "رسالة اختيارية على الفاتورة"],
  "Invoice totals": ["Totales de la factura", "إجماليات الفاتورة"],
  "Discount (USD)": ["Descuento (USD)", "الخصم (دولار)"],
  "Tax rate (%)": ["Impuesto (%)", "نسبة الضريبة (%)"],
  "Create draft": ["Crear borrador", "إنشاء مسودة"],
  "Review the highlighted fields before saving.": ["Revisa los campos marcados antes de guardar.", "راجع الحقول المحددة قبل الحفظ."],
  // Preview
  "Download as PDF": ["Descargar como PDF", "تنزيل بصيغة PDF"],
  "Download PDF": ["Descargar PDF", "تنزيل PDF"],
  "Print": ["Imprimir", "طباعة"],
  "Invoice line items": ["Conceptos de la factura", "بنود الفاتورة"],
  "Couldn't make the PDF": ["No se pudo crear el PDF", "تعذّر إنشاء ملف PDF"],
  "Use Print to save a PDF from your browser.": ["Usa Imprimir para guardar un PDF desde el navegador.", "استخدم الطباعة لحفظ ملف PDF من المتصفح."],
} as const

/** The totals rows of `invoiceSummary`, in the reader's language. */
export function summaryLabel(t: (key: PeopleMessage, vars?: PeopleVars) => string, id: "subtotal" | "discount" | "tax" | "total", rate: number) {
  return id === "subtotal" ? t("Subtotal") : id === "discount" ? t("Discount") : id === "tax" ? t("Tax ({rate}%)", { rate }) : t("Total (USD)")
}

export const invoiceStatuses = { draft: "Draft", sent: "Sent", overdue: "Overdue", paid: "Paid", void: "Void" } as const

const strings = { ...support, ...users, ...roles, ...invoices } as const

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
