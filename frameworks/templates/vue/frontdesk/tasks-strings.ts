import { count } from "./format"
import { useLanguage } from "./i18n"

const messages = {
  "New task": ["Nueva tarea", "مهمة جديدة"],
  "Find tasks across all boards and check off finished work.": ["Busca tareas en todos los tableros y marca las que hayas terminado.", "ابحث في جميع اللوحات وضع علامة على المهام المنجزة."],
  "Search tasks": ["Buscar tareas", "البحث في المهام"],
  "Assigned to me": ["Asignadas a mí", "المهام الموكلة إليّ"],
  "No tasks match": ["No hay tareas que coincidan", "لا توجد مهام مطابقة"],
  "Clear a filter or search for another task.": ["Quita un filtro o busca otra tarea.", "أزل أحد المرشحات أو ابحث عن مهمة أخرى."],
  "Done": ["Hecha", "تمت"],
  "Due": ["Vence", "الاستحقاق"],
  "Priority": ["Prioridad", "الأولوية"],
  "Assignees": ["Responsables", "المكلّفون"],
  "Add assignee": ["Añadir responsable", "إضافة مكلّف"],
  "Choose teammates": ["Elegir compañeros", "اختيار الزملاء"],
  "Show teammates": ["Mostrar compañeros", "عرض الزملاء"],
  "No teammates found": ["No se encontraron compañeros", "لم يتم العثور على زملاء"],
  "Title": ["Título", "العنوان"],
  "Description": ["Descripción", "الوصف"],
  "Labels": ["Etiquetas", "الملصقات"],
  "Separate labels with commas.": ["Separa las etiquetas con comas.", "افصل بين الملصقات بفواصل."],
  "Clear due date": ["Quitar fecha de vencimiento", "مسح تاريخ الاستحقاق"],
  "Save changes": ["Guardar cambios", "حفظ التغييرات"],
  "Create task": ["Crear tarea", "إنشاء مهمة"],
  "Add an item to a task board.": ["Añade una tarea a un tablero.", "أضف مهمة إلى إحدى اللوحات."],
  "Details": ["Detalles", "التفاصيل"],
  "Checklist": ["Lista de verificación", "قائمة التحقق"],
  "Comments": ["Comentarios", "التعليقات"],
  "Attachments": ["Adjuntos", "المرفقات"],
  "Close": ["Cerrar", "إغلاق"],
  "Low": ["Baja", "منخفضة"],
  "Normal": ["Normal", "عادية"],
  "High": ["Alta", "عالية"],
  "Urgent": ["Urgente", "عاجلة"],
  "Stage": ["Etapa", "المرحلة"],
  "Move {task}": ["Mover {task}", "نقل {task}"],
  "Cards in {stage}": ["Tarjetas en {stage}", "بطاقات مرحلة {stage}"],
  "{count} card": ["{count} tarjeta", "بطاقة واحدة"],
  "{count} cards": ["{count} tarjetas", "عدد البطاقات: {count}"],
  "{cards}, limit {limit}": ["{cards}, límite de {limit}", "{cards}، الحد الأقصى {limit}"],
  "Backlog": ["Pendientes", "قائمة الانتظار"],
  "To do": ["Por hacer", "للإنجاز"],
  "In progress": ["En curso", "قيد التنفيذ"],
  "In review": ["En revisión", "قيد المراجعة"],
  "{open} open · {done} complete": ["{open} abiertas · {done} completadas", "{open} مفتوحة · {done} مكتملة"],
  "No tasks in this stage": ["No hay tareas en esta etapa", "لا توجد مهام في هذه المرحلة"],
  "No task boards yet": ["Todavía no hay tableros", "لا توجد لوحات مهام بعد"],
  "Use the task grip to move a card. Press Space to pick up a card, use the arrow keys to move it, and press Space to drop.": ["Usa el asa de la tarea para moverla. Pulsa Espacio para tomar una tarjeta, muévela con las flechas y pulsa Espacio para soltarla.", "استخدم مقبض المهمة لنقل البطاقة. اضغط مسافة لالتقاط البطاقة، ثم انقلها بمفاتيح الأسهم، واضغط مسافة لإفلاتها."],
  "{done} of {total} checklist items complete": ["{done} de {total} elementos completados", "اكتمل {done} من {total} من عناصر قائمة التحقق"],
  "{count} comment": ["{count} comentario", "تعليق واحد"],
  "{count} comments": ["{count} comentarios", "عدد التعليقات: {count}"],
  "{count} attachment": ["{count} adjunto", "مرفق واحد"],
  "{count} attachments": ["{count} adjuntos", "عدد المرفقات: {count}"],
  "Complete {task}": ["Completar {task}", "إكمال {task}"],
  "Reopen {task}": ["Reabrir {task}", "إعادة فتح {task}"],
  "Overdue": ["Vencida", "متأخرة"],
  "Today": ["Hoy", "اليوم"],
  "Upcoming": ["Próxima", "قادمة"],
  "No due date": ["Sin fecha límite", "بلا تاريخ استحقاق"],
  "Status": ["Estado", "الحالة"],
  "Due date": ["Fecha límite", "تاريخ الاستحقاق"],
  "No description": ["Sin descripción", "بلا وصف"],
  "Unassigned": ["Sin asignar", "غير مُسندة"],
  "Former teammate": ["Antiguo compañero", "زميل سابق"],
  "Remove {name}": ["Quitar a {name}", "إزالة {name}"],
  "Enter a task title.": ["Escribe un título para la tarea.", "أدخل عنوانًا للمهمة."],
  "The task could not be saved.": ["No se pudo guardar la tarea.", "تعذّر حفظ المهمة."],
  "Operations, Release": ["Operaciones, Lanzamiento", "العمليات، الإصدار"],
  "{done} of {total} complete": ["{done} de {total} completados", "اكتمل {done} من {total}"],
  "New checklist item": ["Nuevo elemento", "عنصر جديد في القائمة"],
  "Add": ["Añadir", "إضافة"],
  "No comments yet": ["Todavía no hay comentarios", "لا توجد تعليقات بعد"],
  "Comment": ["Comentario", "تعليق"],
  "Post comment": ["Publicar comentario", "نشر التعليق"],
  "Could not attach files.": ["No se pudieron adjuntar los archivos.", "تعذّر إرفاق الملفات."],
  "Download {name}": ["Descargar {name}", "تنزيل {name}"],
  "No attachments yet": ["Todavía no hay adjuntos", "لا توجد مرفقات بعد"],
  "Use files under 10 MB and attach up to 12 files per task.": ["Usa archivos de menos de 10 MB y adjunta hasta 12 por tarea.", "استخدم ملفات أصغر من ١٠ ميغابايت وأرفق حتى ١٢ ملفًا لكل مهمة."],
  "Choose files": ["Elegir archivos", "اختيار الملفات"],
  "Or drop files here. Up to 10 MB per file.": ["O suelta los archivos aquí. Hasta 10 MB por archivo.", "أو أفلت الملفات هنا. حتى ١٠ ميغابايت لكل ملف."],
  "Attach file": ["Adjuntar archivo", "إرفاق الملف"],
  "Attach {count} files": ["Adjuntar {count} archivos", "إرفاق {count} ملفات"],
  "Clear": ["Borrar", "مسح"],
  "Remove attachment?": ["¿Quitar el adjunto?", "هل تريد إزالة المرفق؟"],
  "{name} will be removed from this task.": ["{name} se quitará de esta tarea.", "ستُزال {name} من هذه المهمة."],
  "Cancel": ["Cancelar", "إلغاء"],
  "Remove attachment": ["Quitar adjunto", "إزالة المرفق"],
} as const

export type TaskMessage = keyof typeof messages

export function useTaskText() {
  const language = useLanguage()
  return (key: TaskMessage, values?: Record<string, string | number>) => {
    const text: string = language.value === "en" ? key : messages[key][language.value === "es" ? 0 : 1]
    return values ? text.replace(/\{(\w+)\}/g, (match, name: string) => {
      const value = values[name]
      return typeof value === "number" ? count(value, language.value) : value ?? match
    }) : text
  }
}

const stageTitles = new Set<string>(["Backlog", "To do", "In progress", "In review", "Done"])

/** Seed stage names are UI copy; a board's own custom stage names stay as written. */
export function useStageTitle() {
  const taskText = useTaskText()
  return (title: string) => stageTitles.has(title) ? taskText(title as TaskMessage) : title
}
