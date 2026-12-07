import { localeForLanguage } from "./format"
import type { Language } from "./data"
import { useLanguage } from "./i18n"

const strings = {
  "Browse, organize and share workspace files.": ["Explora, organiza y comparte archivos del espacio de trabajo.", "تصفّح ملفات مساحة العمل ونظّمها وشاركها."],
  "New folder": ["Nueva carpeta", "مجلد جديد"],
  "Create folder": ["Crear carpeta", "إنشاء مجلد"],
  "Folder name": ["Nombre de la carpeta", "اسم المجلد"],
  "Upload files": ["Subir archivos", "رفع الملفات"],
  "Upload": ["Subir", "رفع"],
  "Drop files here": ["Suelta los archivos aquí", "أفلت الملفات هنا"],
  "Up to 25 MB per file.": ["Hasta 25 MB por archivo.", "حتى ٢٥ ميغابايت لكل ملف."],
  "Selected files": ["Archivos seleccionados", "الملفات المحددة"],
  "Uploading": ["Subiendo", "جارٍ الرفع"],
  "Some files could not be added. Choose files up to 25 MB each.": ["No se pudieron añadir algunos archivos. Elige archivos de hasta 25 MB.", "تعذّرت إضافة بعض الملفات. اختر ملفات لا يتجاوز حجمها ٢٥ ميغابايت."],
  "There is not enough workspace storage for this upload.": ["No hay espacio suficiente para esta carga.", "لا تتوفر مساحة تخزين كافية لرفع هذه الملفات."],
  "Could not read the file. Try again.": ["No se pudo leer el archivo. Inténtalo de nuevo.", "تعذّرت قراءة الملف. حاول مجددًا."],
  "All files": ["Todos los archivos", "كل الملفات"],
  "Search files and folders": ["Buscar archivos y carpetas", "البحث في الملفات والمجلدات"],
  "File name": ["Nombre del archivo", "اسم الملف"],
  "File view": ["Vista de archivos", "عرض الملفات"],
  "List": ["Lista", "قائمة"],
  "Grid": ["Cuadrícula", "شبكة"],
  "Size": ["Tamaño", "الحجم"],
  "Type": ["Tipo", "النوع"],
  "Modified": ["Modificado", "آخر تعديل"],
  "Storage": ["Almacenamiento", "التخزين"],
  "{used} of {total} used": ["{used} de {total} en uso", "المستخدم {used} من {total}"],
  "No matching files or folders": ["No hay archivos ni carpetas que coincidan", "لا توجد ملفات أو مجلدات مطابقة"],
  "This folder is empty": ["Esta carpeta está vacía", "هذا المجلد فارغ"],
  "File actions": ["Acciones del archivo", "إجراءات الملف"],
  "Preview": ["Vista previa", "معاينة"],
  "Preview is unavailable for this file.": ["Este archivo no tiene vista previa.", "لا تتوفر معاينة لهذا الملف."],
  "This sample file contains metadata only.": ["Este archivo de ejemplo solo contiene metadatos.", "يحتوي الملف التجريبي على البيانات الوصفية فقط."],
  "Download": ["Descargar", "تنزيل"],
  "Rename": ["Cambiar nombre", "إعادة تسمية"],
  "Rename file": ["Cambiar nombre del archivo", "إعادة تسمية الملف"],
  "Move": ["Mover", "نقل"],
  "Move file": ["Mover archivo", "نقل الملف"],
  "Destination": ["Destino", "الوجهة"],
  "Workspace files": ["Archivos del espacio de trabajo", "ملفات مساحة العمل"],
  "Location": ["Ubicación", "الموقع"],
  "Share": ["Compartir", "مشاركة"],
  "Share file": ["Compartir archivo", "مشاركة الملف"],
  "Manage access for workspace members.": ["Administra el acceso de los miembros del espacio de trabajo.", "أدر صلاحيات الوصول لأعضاء مساحة العمل."],
  "Choose a member": ["Elige un miembro", "اختر عضوًا"],
  "Add member": ["Añadir miembro", "إضافة عضو"],
  "View": ["Ver", "عرض"],
  "Edit": ["Editar", "تعديل"],
  "Remove access": ["Quitar acceso", "إزالة الإذن"],
  "No members have been added.": ["No se ha añadido a ningún miembro.", "لم تتم إضافة أي أعضاء."],
  "Delete": ["Eliminar", "حذف"],
  "Delete file": ["Eliminar archivo", "حذف الملف"],
  "Delete this file?": ["¿Eliminar este archivo?", "هل تريد حذف هذا الملف؟"],
  "The file and its sharing settings will be removed.": ["Se eliminarán el archivo y sus permisos de acceso.", "سيُحذف الملف وإعدادات مشاركته."],
  "Details": ["Detalles", "التفاصيل"],
  "Owner": ["Propietario", "المالك"],
  "Shared with": ["Compartido con", "تمت المشاركة مع"],
  "No shares": ["Sin compartir", "غير مشارك"],
  "Image": ["Imagen", "صورة"],
  "Video": ["Vídeo", "فيديو"],
  "Audio": ["Audio", "صوت"],
  "Document": ["Documento", "مستند"],
  "Archive": ["Archivo comprimido", "أرشيف"],
  "File": ["Archivo", "ملف"],
} as const

export type FilesMessage = keyof typeof strings

export function useFilesText() {
  const lang = useLanguage()
  return (key: FilesMessage) => lang.value === "en" ? key : strings[key][lang.value === "es" ? 0 : 1]
}

const sizeUnits = ["byte", "kilobyte", "megabyte", "gigabyte"] as const

/** 1.9 kB, 39 MB, in the chosen language's digits and unit names. */
export function formatSize(language: Language, bytes: number) {
  let value = Math.max(0, bytes)
  let unit = 0
  while (value >= 1000 && unit < sizeUnits.length - 1) {
    value /= 1000
    unit += 1
  }
  return new Intl.NumberFormat(localeForLanguage(language), { style: "unit", unit: sizeUnits[unit], unitDisplay: unit ? "short" : "long", maximumFractionDigits: value < 10 && unit ? 1 : 0 }).format(value)
}

export function useFileSize() {
  const lang = useLanguage()
  return (bytes: number) => formatSize(lang.value, bytes)
}
