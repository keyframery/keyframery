/* Everything you change for your own launch is in this file. Colours are CSS variables: see style.css. */

export type Joined = { number?: number; link?: string }

export const waitlist = {
  product: "Forma",

  /** The number on the next ticket. Leave it undefined and the foil shows your product name instead,
      so the block still works on day one with no numbers to show. */
  next: 12481 as number | undefined,

  /** The card and its foil: signal, cotton, night, cobalt, citron, forest, blush or blackout.
      To print your own colours, set the variables at the top of style.css. */
  look: "signal",

  /** Keep a visitor's ticket in this browser, so they see it again next time. Turn it on once `join` is real. */
  remember: false,

  /** Replace this with a call to your own server. Throw to show the "try again" message.
      `number` is the visitor's ticket and `link` their invite link. Both are optional. */
  async join(email: string): Promise<Joined> {
    await new Promise((resolve) => setTimeout(resolve, 450))
    if (email.startsWith("error@")) throw new Error("Sample failure")
    return { number: 12481, link: "https://forma.example/i/k7m2" }
  },
}

export const words = {
  en: {
    title: "Forma opens in spring", intro: "Join now and keep your place in line.",
    next: "Next number", yours: "Your number", early: "Early access", number: "No.", holder: "Held for", opens: "Opens", date: "April 2027",
    email: "Email", sample: "you@company.com", join: "Join the waitlist", joining: "Joining", pull: "or pull the stub off",
    missing: "Add your email first", invalid: "Enter a full email address", failed: "That didn’t go through. Try again.",
    numbered: "You’re number {number}. We’ll email you when it’s your turn.", joined: "You’re in. We’ll email you when it’s your turn.",
    copy: "Copy invite link", copied: "Link copied", save: "Save ticket", again: "Use another email",
  },
  es: {
    title: "Forma abre en primavera", intro: "Apúntate y guarda tu lugar en la fila.",
    next: "Siguiente número", yours: "Tu número", early: "Acceso anticipado", number: "N.º", holder: "Reservado para", opens: "Apertura", date: "Abril de 2027",
    email: "Correo", sample: "tu@empresa.com", join: "Unirme a la lista", joining: "Enviando", pull: "o arranca el talón",
    missing: "Primero escribe tu correo", invalid: "Escribe un correo completo", failed: "No se ha enviado. Inténtalo de nuevo.",
    numbered: "Eres el número {number}. Te escribiremos cuando sea tu turno.", joined: "Ya estás dentro. Te escribiremos cuando sea tu turno.",
    copy: "Copiar invitación", copied: "Enlace copiado", save: "Guardar entrada", again: "Usar otro correo",
  },
  ar: {
    title: "تنطلق Forma في الربيع", intro: "انضم الآن واحتفظ بمكانك في الطابور.",
    next: "الرقم التالي", yours: "رقمك", early: "وصول مبكر", number: "رقم", holder: "محجوز لـ", opens: "الافتتاح", date: "أبريل ٢٠٢٧",
    email: "البريد الإلكتروني", sample: "you@company.com", join: "انضم إلى القائمة", joining: "جارٍ الانضمام", pull: "أو اسحب القسيمة",
    missing: "أضف بريدك الإلكتروني أولًا", invalid: "أدخل بريدًا إلكترونيًا كاملًا", failed: "لم يكتمل الطلب. حاول مرة أخرى.",
    numbered: "رقمك {number}. سنراسلك عندما يحين دورك.", joined: "تم تسجيلك. سنراسلك عندما يحين دورك.",
    copy: "نسخ رابط الدعوة", copied: "تم نسخ الرابط", save: "حفظ التذكرة", again: "استخدام بريد آخر",
  },
}
