// Replace the example address and collections before publishing. The block only drafts a message.
// Each print needs a unique ID, a local image, and a public link for the recipient.
// Sample photography via the Unsplash License (https://unsplash.com/license).
export const studio = { email: "studio@example.com", look: "studio" }
export type Locale = "en" | "es" | "ar"
type Text = Record<Locale, string>
type Collection = { id: string; name: Text; prints: { id: string; src: string; link: string; alt: Text }[] }

export const collections: Collection[] = [
  { id: "surf", name: { en: "Surfing", es: "Surf", ar: "ركوب الأمواج" }, prints: [
    { id: "surf5", src: "/demo/photo-brief/surf5.webp", link: "https://unsplash.com/photos/man-surfing-with-giant-waves-l6vxexM8F4A",
      alt: { en: "Sunset wave", es: "Ola al atardecer", ar: "موجة عند الغروب" } }, // Jamie Davies
    { id: "surf1", src: "/demo/photo-brief/surf1.webp", link: "https://unsplash.com/photos/surfers-ride-a-large-breaking-wave-in-the-turquoise-ocean-HfyVYk92YoY",
      alt: { en: "Surfers from above", es: "Surfistas desde arriba", ar: "راكبو الأمواج من الأعلى" } }, // Bernd 📷 Dittrich
    { id: "surf4", src: "/demo/photo-brief/surf4.webp", link: "https://unsplash.com/photos/person-surfing-large-green-wave-eKffBzSHTMY",
      alt: { en: "Turn on a green wave", es: "Giro en una ola verde", ar: "انعطافة على موجة خضراء" } }, // William Veitch
    { id: "surf2", src: "/demo/photo-brief/surf2.webp", link: "https://unsplash.com/photos/man-surfing-on-sea-waves-during-daytime-QeMRhW_YmQo",
      alt: { en: "Black board in the spray", es: "Tabla negra entre la espuma", ar: "لوح أسود وسط الرذاذ" } }, // John Oswald
    { id: "surf0", src: "/demo/photo-brief/surf0.webp", link: "https://unsplash.com/photos/a-man-riding-a-wave-on-top-of-a-surfboard-jzPxXNZfhrE",
      alt: { en: "Riding a turquoise wave", es: "Sobre una ola turquesa", ar: "ركوب موجة فيروزية" } }, // Beth Smith
  ] },
  { id: "ride", name: { en: "Cycling", es: "Ciclismo", ar: "الدراجات" }, prints: [
    { id: "road1", src: "/demo/photo-brief/road1.webp", link: "https://unsplash.com/photos/two-cyclists-racing-on-a-road-with-motion-blur-kQ0JkEYi2CE",
      alt: { en: "Cyclists passing", es: "Ciclistas de paso", ar: "مرور الدراجين" } }, // Fredo Gerdes
    { id: "road0", src: "/demo/photo-brief/road0.webp", link: "https://unsplash.com/photos/cyclists-racing-on-a-road-with-motion-blur-5_m3xFKPKqk",
      alt: { en: "Sprint in motion", es: "Esprint en movimiento", ar: "سباق سريع" } }, // Nico Knaack
    { id: "road4", src: "/demo/photo-brief/road4.webp", link: "https://unsplash.com/photos/cyclist-in-red-jersey-races-on-asphalt-road-UAkkDQnSiYM",
      alt: { en: "Rider in red", es: "Ciclista de rojo", ar: "دراج بالأحمر" } }, // Marc Cordeau
    { id: "road2", src: "/demo/photo-brief/road2.webp", link: "https://unsplash.com/photos/cyclist-speeding-on-a-road-captured-with-motion-blur-hcjWJEJVL-w",
      alt: { en: "Road racer", es: "Carrera en carretera", ar: "سباق الطريق" } }, // Adrian Rudzki
    { id: "road5", src: "/demo/photo-brief/road5.webp", link: "https://unsplash.com/photos/professional-cyclists-racing-on-road-fMBoNl7KCxs",
      alt: { en: "The peloton", es: "El pelotón", ar: "مجموعة الدراجين" } }, // Gianmarco Avigni
  ] },
  { id: "run", name: { en: "Running", es: "Carrera", ar: "الجري" }, prints: [
    { id: "running0", src: "/demo/photo-brief/running0.webp", link: "https://unsplash.com/photos/athletes-running-a-race-with-motion-blur-WAAkGFbZUus",
      alt: { en: "Runners in a blur", es: "Corredores en movimiento", ar: "عداؤون في حركة" } }, // Mathias Reding
    { id: "running4", src: "/demo/photo-brief/running4.webp", link: "https://unsplash.com/photos/person-running-on-tracking-field-j5kEQ1JLqZk",
      alt: { en: "Training on the track", es: "Entrenamiento en pista", ar: "تدريب على المضمار" } }, // Jakob Owens
    { id: "running1", src: "/demo/photo-brief/running1.webp", link: "https://unsplash.com/photos/person-running-on-track-in-motion-ON5vvVuWo_E",
      alt: { en: "Track runner", es: "Carrera en pista", ar: "عداء على المضمار" } }, // Sawyer Griffin
    { id: "running2", src: "/demo/photo-brief/running2.webp", link: "https://unsplash.com/photos/runner-in-a-race-with-motion-blur-y9Sv0B1_LKU",
      alt: { en: "Long exposure race", es: "Carrera en larga exposición", ar: "سباق بتعريض طويل" } }, // Mathias Reding
    { id: "running3", src: "/demo/photo-brief/running3.webp", link: "https://unsplash.com/photos/runner-sprinting-on-track-with-blur-ApObtD5rcxA",
      alt: { en: "Track sprint", es: "Esprint en pista", ar: "عدو سريع" } }, // Sawyer Griffin
  ] },
  { id: "snow", name: { en: "Alpine", es: "Montaña", ar: "الجبال" }, prints: [
    { id: "snow3", src: "/demo/photo-brief/snow3.webp", link: "https://unsplash.com/photos/person-in-orange-jacket-and-black-pants-riding-ski-blades-on-snow-covered-mountain-during-daytime-DumeSMuXgao",
      alt: { en: "Skier in orange", es: "Esquiador de naranja", ar: "متزلج بالبرتقالي" } }, // Glade Optics
    { id: "snow1", src: "/demo/photo-brief/snow1.webp", link: "https://unsplash.com/photos/person-in-orange-jacket-and-blue-denim-jeans-standing-on-gray-rock-mountain-during-daytime-W4TO5Zg5giY",
      alt: { en: "Ridge in winter", es: "Cresta en invierno", ar: "قمة في الشتاء" } }, // Vasili Onjea
    { id: "snow0", src: "/demo/photo-brief/snow0.webp", link: "https://unsplash.com/photos/person-in-orange-jacket-looking-at-mountains-4fxGbkY-gOY",
      alt: { en: "Looking over the peaks", es: "Vista de las cumbres", ar: "مشهد القمم" } }, // Thủy Vũ
    { id: "snow4", src: "/demo/photo-brief/snow4.webp", link: "https://unsplash.com/photos/man-in-orange-jacket-and-black-pants-on-snow-covered-mountain-during-daytime-tK3RHLA0pVo",
      alt: { en: "Skiing downhill", es: "Descenso en esquís", ar: "التزلج على المنحدر" } }, // Mihály Köles
    { id: "snow2", src: "/demo/photo-brief/snow2.webp", link: "https://unsplash.com/photos/skier-carving-through-mountain-snow-F6TMnNQHq98",
      alt: { en: "Carving through powder", es: "Giro en nieve virgen", ar: "انعطاف على الثلج" } }, // Luky Kašpar
  ] },
]

export const words = {
  en: {
    title: "Build your brief", intro: "Pick up to five photos to show us the look you’re after.", groups: "Photo series",
    full: "Your brief is full. Select a pick to return it.", empty: "All photos in this series picked", pick: "Select a photo",
    picks: "Your picks", review: "Review brief", heading: "Your photo brief", arrange: "Drag to reorder or select a photo and use the arrows. The first leads.",
    earlier: "Move earlier", later: "Move later", remove: "Remove", add: "Add", select: "Select", lead: "Lead",
    notes: "Shoot notes", optional: "(optional)", hint: "Tell us about the location, dates or details you like.",
    edit: "Edit picks", copy: "Copy brief", copied: "Copied", manual: "Select and copy your brief", mail: "Draft email",
    subject: "Photo shoot enquiry", message: "Hi, I’d like to plan a shoot. Here are my references in order of priority.",
  },
  es: {
    title: "Prepara tu sesión", intro: "Elige hasta cinco fotos para enseñarnos el estilo que buscas.", groups: "Series de fotos",
    full: "Ya tienes cinco fotos. Pulsa una de tu selección para quitarla.", empty: "Has elegido toda la serie", pick: "Elige una foto",
    picks: "Tu selección", review: "Revisar", heading: "Tu selección", arrange: "Arrastra las fotos o elige una y usa las flechas. La primera es la principal.",
    earlier: "Mover antes", later: "Mover después", remove: "Quitar", add: "Añadir", select: "Elegir", lead: "Principal",
    notes: "Notas para la sesión", optional: "(opcional)", hint: "Cuéntanos dónde, cuándo o qué detalles te gustan.",
    edit: "Editar", copy: "Copiar", copied: "Copiado", manual: "Selecciona y copia tu solicitud", mail: "Redactar correo",
    subject: "Consulta sobre una sesión de fotos", message: "Hola, me gustaría organizar una sesión. Estas son mis referencias por orden de prioridad.",
  },
  ar: {
    title: "خطّط لجلسة التصوير", intro: "اختر حتى خمس صور لتوضح لنا الأسلوب الذي تريده.", groups: "مجموعات الصور",
    full: "اخترت خمس صور. اضغط على إحدى الصور المختارة لإزالتها.", empty: "اخترت كل صور المجموعة", pick: "اختر صورة",
    picks: "اختياراتك", review: "مراجعة", heading: "تفاصيل الجلسة", arrange: "اسحب الصور لترتيبها أو اختر صورة واستخدم السهمين. الصورة الأولى هي الرئيسية.",
    earlier: "تقديم", later: "تأخير", remove: "إزالة", add: "إضافة", select: "اختيار", lead: "الرئيسية",
    notes: "ملاحظات الجلسة", optional: "(اختياري)", hint: "أخبرنا بالمكان والتاريخ والتفاصيل التي تعجبك.",
    edit: "تعديل", copy: "نسخ", copied: "تم النسخ", manual: "حدّد التفاصيل وانسخها", mail: "كتابة رسالة",
    subject: "استفسار عن جلسة تصوير", message: "مرحبًا، أود ترتيب جلسة تصوير. هذه صوري المرجعية حسب الأولوية.",
  },
}
