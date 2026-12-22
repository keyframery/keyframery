import { definePrimitive } from "@ui-sdk/core"
import { motion } from "../../interactions/engine"
import { waitlist, words, type Joined } from "./config"
import { createScene, type Scene } from "./scene"

type Locale = keyof typeof words
type State = Joined & {
  locale: Locale
  look: string
  email: string
  phase: "open" | "joining" | "joined"
  note: "" | "missing" | "invalid" | "failed"
  copied: boolean
}

const key = "waitlist:" + waitlist.product
const valid = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())

function display(s: State) {
  const t = words[s.locale]
  // Arabic digits leave a hole around the separator at this size, so they run on
  const format = (n: number) => n.toLocaleString(s.locale === "ar" ? "ar-EG" : s.locale, { useGrouping: s.locale === "ar" ? false : "always" } as Intl.NumberFormatOptions)
  const joined = s.phase === "joined"
  const number = (joined ? s.number : undefined) ?? waitlist.next
  const stamp = number === undefined ? waitlist.product : format(number)
  return {
    t, joined, stamp, product: number === undefined ? "" : waitlist.product,
    label: number === undefined ? t.early : joined ? t.yours : t.next,
    serial: number === undefined ? t.early : t.number + " " + stamp,
    letters: Array.from(s.note === "invalid" ? "" : s.email.trim(), (text, id) => ({ id, text })),
    action: s.phase === "open" ? t.join : t.joining,
    note: s.note && t[s.note],
    outcome: number === undefined ? t.joined : t.numbered.replace("{number}", stamp),
    copyLabel: s.copied ? t.copied : t.copy,
  }
}

export const waitlistPass = definePrimitive({
  name: "waitlist",
  state: (): State => ({ locale: "en", look: waitlist.look, email: "", phase: "open", note: "", copied: false }),
  controlled: ["locale", "look", "email", "phase", "number", "link", "note", "copied"],
  api: ({ store }) => {
    let scene: Scene | undefined, root: HTMLElement | undefined
    let turn = 0
    let timer: ReturnType<typeof setTimeout>

    async function join() {
      const { phase, email } = store.get()
      if (phase !== "open") return
      if (!valid(email)) {
        store.set({ note: email.trim() ? "invalid" : "missing" })
        scene?.refuse()
        root?.querySelector<HTMLInputElement>(".wl-email")?.focus()
        return
      }
      const mine = ++turn
      store.set({ phase: "joining", note: "" })
      scene?.strain()
      try {
        const { number, link } = await waitlist.join(email.trim())
        if (mine !== turn) return
        store.set({ phase: "joined", number, link })
        if (waitlist.remember) localStorage.setItem(key, JSON.stringify({ email: email.trim(), number, link }))
        root?.dispatchEvent(new CustomEvent("waitlistjoin", { bubbles: true, detail: { email: email.trim(), number, link } }))
        scene?.tear()
      } catch {
        if (mine !== turn) return
        store.set({ phase: "open", note: "failed" })
        scene?.mend()
      }
    }

    return {
      mount(el: HTMLElement) {
        root = el
        const localize = () => {
          const code = el.closest("[lang]")?.getAttribute("lang")?.split("-")[0]
          store.set({
            locale: code === "es" || code === "ar" ? code : "en",
            look: el.closest("[data-kf-look]")?.getAttribute("data-kf-look") || waitlist.look,
          })
        }
        localize()
        if (waitlist.remember) try {
          const saved = JSON.parse(localStorage.getItem(key) ?? "null")
          if (saved?.email) store.set({ ...saved, phase: "joined" })
        } catch { /* a blocked or broken store just means a fresh ticket */ }

        const stage = createScene(el, {
          drive: motion, joined: store.get().phase === "joined",
          ready: () => valid(store.get().email), locked: () => store.get().phase !== "open", pulled: () => { void join() },
        })
        scene = stage
        const watch = new MutationObserver(() => { localize(); stage.refresh() })
        for (let node: Element | null = el; node; node = node.parentElement) {
          watch.observe(node, { attributes: true, attributeFilter: ["lang", "dir", "class", "style", "data-theme", "data-kf-look", "data-look"] })
        }
        return () => {
          turn++
          clearTimeout(timer)
          watch.disconnect()
          stage.destroy()
          scene = root = undefined
        }
      },
      setEmail(email: string) {
        if (store.get().phase === "open") store.set({ email: email.slice(0, 120), note: "" })
      },
      join,
      async copy() {
        const { link } = store.get()
        clearTimeout(timer)
        try {
          await navigator.clipboard.writeText(link ?? location.href)
          store.set({ copied: true })
          timer = setTimeout(() => store.set({ copied: false }), 2000)
        } catch { /* the button keeps its label, so nothing claims a copy that did not happen */ }
      },
      async save() {
        const picture = await scene?.picture()
        if (!picture) return
        const link = document.createElement("a")
        link.href = URL.createObjectURL(picture)
        link.download = waitlist.product.toLowerCase() + "-ticket.png"
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      },
      reset() {
        turn++
        if (waitlist.remember) localStorage.removeItem(key)
        store.set({ email: "", phase: "open", note: "", copied: false, number: undefined, link: undefined })
        scene?.renew()
        requestAnimationFrame(() => root?.querySelector<HTMLInputElement>(".wl-email")?.focus({ preventScroll: true }))
      },
    }
  },
  slots: (slot) => ({
    root: slot<{}, ReturnType<typeof display>>({
      state: display,
      attrs: (s) => ({
        dir: s.locale === "ar" ? "rtl" : "ltr", "data-look": s.look, "data-phase": s.phase, "data-ready": valid(s.email) && !s.note ? "" : undefined,
        "data-kf-engine": motion ? "motion" : undefined,
      }),
      bind: (el, { api }) => api.mount(el),
    }),
    stage: slot({}),
    ticket: slot({}),
    canvas: slot({ attrs: () => ({ "aria-hidden": "true" }) }),
    pass: slot({}),
    stub: slot({
      bind: (el) => { (el as HTMLFormElement).noValidate = true },
      on: { submit: (event, { api }) => { event.preventDefault(); void api.join() } },
    }),
    email: slot({
      attrs: (s) => ({
        type: "email", name: "email", autocomplete: "email", inputmode: "email", dir: "ltr", spellcheck: "false",
        placeholder: words[s.locale].sample, "aria-invalid": s.note === "invalid" || s.note === "missing" ? "true" : undefined,
        readonly: s.phase === "open" ? undefined : "",
      }),
      bind: (el, { store }) => {
        const input = el as HTMLInputElement
        const sync = () => { if (input.value !== store.get().email) input.value = store.get().email }
        sync()
        return store.subscribe(sync)
      },
      on: { input: (_, { el, api }) => api.setEmail((el as HTMLInputElement).value) },
    }),
    join: slot({ attrs: (s) => ({ type: "submit", "aria-busy": s.phase === "joining" ? "true" : undefined }) }),
    done: slot({ attrs: () => ({ tabindex: "-1" }) }),
    copy: slot({ attrs: () => ({ type: "button" }), press: ({ api }) => { void api.copy() } }),
    save: slot({ attrs: () => ({ type: "button" }), press: ({ api }) => { void api.save() } }),
    again: slot({ attrs: () => ({ type: "button" }), press: ({ api }) => api.reset() }),
  }),
  agent: { actions: ["setEmail", "join", "copy", "reset"] },
})
