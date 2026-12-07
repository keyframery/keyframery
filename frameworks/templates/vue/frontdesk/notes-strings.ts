import type { Language } from "./data"

export const notesStrings = {
  "Handoffs, checklists and working documents.": ["Traspasos, listas y documentos de trabajo.", "التسليمات وقوائم التحقق ومستندات العمل."],
  "New note": ["Nueva nota", "ملاحظة جديدة"],
  "Search notes": ["Buscar notas", "البحث في الملاحظات"],
  "Author": ["Autor", "المؤلف"],
  "Tags": ["Etiquetas", "الوسوم"],
  "Updated": ["Actualización", "آخر تحديث"],
  "Pinned": ["Fijada", "مثبّتة"],
  "No notes found": ["No se encontraron notas", "لم يتم العثور على ملاحظات"],
  "Try a title, word or tag.": ["Prueba con un título, una palabra o una etiqueta.", "جرّب عنوانًا أو كلمة أو وسمًا."],
  "No notes yet": ["Aún no hay notas", "لا توجد ملاحظات بعد"],
  "New documents appear here.": ["Los documentos nuevos aparecen aquí.", "تظهر المستندات الجديدة هنا."],
  "Empty document": ["Documento vacío", "مستند فارغ"],
  "Back to notes": ["Volver a las notas", "العودة إلى الملاحظات"],
  "Rename": ["Cambiar nombre", "إعادة تسمية"],
  "Rename note": ["Cambiar nombre de la nota", "إعادة تسمية الملاحظة"],
  "Title": ["Título", "العنوان"],
  "Enter a title.": ["Introduce un título.", "أدخل عنوانًا."],
  "Create note": ["Crear nota", "إنشاء ملاحظة"],
  "Save title": ["Guardar título", "حفظ العنوان"],
  "Couldn’t save the title. Try again.": ["No se pudo guardar el título. Inténtalo de nuevo.", "تعذر حفظ العنوان. حاول مجددًا."],
  "Note content": ["Contenido de la nota", "محتوى الملاحظة"],
  "Start writing…": ["Empieza a escribir…", "ابدأ الكتابة…"],
} as const

const editorLabels = {
  en: {},
  es: {
    "save-saving": "Guardando…", "save-saved": "Guardado", "save-error": "No se pudo guardar",
    retry: "Reintentar", word: "palabra", words: "palabras", bold: "Negrita", italic: "Cursiva",
    underline: "Subrayado", link: "Enlace", insert: "Insertar", more: "Más", undo: "Deshacer",
    redo: "Rehacer", heading: "Convertir en", paragraph: "Texto", find: "Buscar y reemplazar",
    "heading-2": "Encabezado 2", "heading-3": "Encabezado 3", toolbar: "Formato",
  },
  ar: {
    "save-saving": "جارٍ الحفظ…", "save-saved": "تم الحفظ", "save-error": "تعذر الحفظ",
    retry: "إعادة المحاولة", word: "كلمة", words: "كلمات", bold: "عريض", italic: "مائل",
    underline: "تسطير", link: "رابط", insert: "إدراج", more: "المزيد", undo: "تراجع",
    redo: "إعادة", heading: "تحويل إلى", paragraph: "نص", find: "بحث واستبدال",
    "heading-2": "عنوان ٢", "heading-3": "عنوان ٣", toolbar: "التنسيق",
  },
} satisfies Record<Language, Record<string, string>>

export function noteEditorLabels(language: Language): Readonly<Record<string, string>> {
  return editorLabels[language]
}
