import { createReorder, definePrimitive, type ReorderDraft } from "@ui-sdk/core"
import { motion } from "../../interactions/engine"
import { collections, studio, words, type Locale } from "./config"
import { mountPrints } from "./scene"

type State = {
  locale: Locale
  look: string
  series: string
  picks: string[]
  review: boolean
  selected: string
  draft: ReorderDraft | null
  note: string
  notice: string
  copy: "copy" | "copied" | "manual"
}

const groups = collections.filter(group => group.prints.length)
const prints = groups.flatMap(group => group.prints.map((photo, i) => ({ ...photo, group, number: i + 1 })))
const byId = new Map(prints.map(p => [p.id, p]))
const tag = (s: State, id: string) => {
  const p = byId.get(id)!
  return p.group.name[s.locale] + " " + p.number.toLocaleString(s.locale, { minimumIntegerDigits: 2 })
}
const position = (s: State, n: number) => n === 0 ? words[s.locale].lead : (n + 1).toLocaleString(s.locale)
const place = (s: State, id: string) => s.picks.includes(id) ? s.review ? "fan" : "slot"
  : !s.review && byId.get(id)?.group.id === s.series ? "fan" : "stack"

function brief(s: State) {
  const t = words[s.locale]
  const list = s.picks.map((id, n) => {
    const photo = byId.get(id)!
    return position(s, n) + " · " + tag(s, id) + " — " + photo.alt[s.locale] + "\n" + photo.link
  })
  return [t.message, ...list, s.note.trim()].filter(Boolean).join("\n\n")
}

function display(s: State) {
  const t = words[s.locale], n = s.picks.length
  // Use the same order for reading, tabbing, reviewing and composing a message.
  const ordered = s.picks.map(id => byId.get(id)!)
  const rest = prints.filter(p => !s.picks.includes(p.id))
  return {
    t, review: s.review, hasPicks: n > 0, notice: s.notice,
    heading: s.review ? t.heading : t.title, hint: s.review ? t.arrange : n === 5 ? t.full : t.intro,
    empty: !s.review && !rest.some(p => p.group.id === s.series),
    count: n.toLocaleString(s.locale) + " / " + (5).toLocaleString(s.locale),
    groups: groups.map(g => ({ id: g.id, name: g.name[s.locale], first: g.prints[0].src, cover: g.prints[Math.floor(g.prints.length / 2)].src })),
    prints: (s.review ? ordered.concat(rest) : rest.concat(ordered)).map(p => ({
      id: p.id, src: p.src, tag: tag(s, p.id), position: position(s, s.picks.indexOf(p.id)),
    })),
    selection: s.selected ? tag(s, s.selected) + " · " + position(s, s.picks.indexOf(s.selected)) : "",
    copyLabel: s.copy === "copied" ? t.copied : t.copy, manual: s.copy === "manual", email: studio.email,
    mail: "mailto:" + studio.email + "?subject=" + encodeURIComponent(t.subject) + "&body=" + encodeURIComponent(brief(s)),
  }
}

const button = { type: "button" }
export const photoBrief = definePrimitive({
  name: "photo-brief",
  state: (): State => ({
    locale: "en", look: studio.look, series: groups[0]?.id ?? "", picks: [], selected: "", draft: null,
    review: false, note: "", notice: "", copy: "copy",
  }),
  controlled: ["series", "picks", "locale", "review", "selected", "look"],
  api: context => {
    const { store } = context
    let root: HTMLElement | undefined, timer: ReturnType<typeof setTimeout>, frame = 0
    let version = 0
    function focus(selector: string, id?: string) {
      cancelAnimationFrame(frame)
      const before = document.activeElement
      frame = requestAnimationFrame(() => {
        if (document.activeElement !== before && document.activeElement !== document.body) return
        const targets = root?.querySelectorAll<HTMLElement>(selector) ?? []
        Array.from(targets).find(el => !id || el.dataset.photo === id)?.focus({ preventScroll: true })
      })
    }
    function change(patch: Partial<State>) {
      version++
      clearTimeout(timer)
      store.set({ ...patch, copy: "copy" })
    }
    const reorder = createReorder(context, {
      key: "picks", draft: "draft", slot: "print", orientation: () => "horizontal",
      set: picks => { change({ picks }); return true },
      label: id => tag(store.get(), id),
      message: ({ label, position, total }) => label + " · " + position.toLocaleString(store.get().locale) + " / " + total.toLocaleString(store.get().locale),
    })
    function move(id: string, index: number, refocus = false) {
      const s = store.get()
      if (!s.review || !s.picks.includes(id) || index < 0 || index >= s.picks.length) return
      store.set({ selected: id })
      reorder.move(id, index)
      if (refocus) focus(".pb-print", id)
    }
    function toggle(id: string, keyboard = false) {
      const s = store.get(), at = s.picks.indexOf(id), t = words[s.locale]
      if (!byId.has(id) || (at < 0 && (s.review || s.picks.length >= 5 || place(s, id) !== "fan"))) return
      const picks = at < 0 ? [...s.picks, id] : s.picks.filter(p => p !== id)
      const selected = s.review ? picks[Math.min(at, picks.length - 1)] ?? "" : ""
      change({ picks, selected, review: s.review && !!picks.length,
        notice: tag(s, id) + ". " + t.picks + " " + picks.length.toLocaleString(s.locale) })
      if (keyboard) {
        if (selected) focus(".pb-print", selected)
        else if (picks.length === 5) focus(".pb-primary")
        else if (prints.some(p => p.group.id === s.series && !picks.includes(p.id))) focus('.pb-print[data-place="fan"]')
        else focus('.pb-series[aria-pressed="true"]')
      }
    }
    function review(show: boolean, keyboard = false) {
      const s = store.get()
      if (show && !s.picks.length) return
      change({ review: show, selected: show ? s.picks[0] : "" })
      if (keyboard) focus(show ? ".pb-print" : '.pb-series[aria-pressed="true"]', show ? s.picks[0] : undefined)
    }
    return {
      mount(el: HTMLElement) {
        root = el
        const localize = () => {
          const lang = el.closest("[lang]")?.getAttribute("lang")?.split("-")[0]
          const locale = lang === "ar" || lang === "es" ? lang : "en"
          const look = el.closest("[data-kf-look]")?.getAttribute("data-kf-look") || studio.look
          if (locale !== store.get().locale || look !== store.get().look) change({ locale, look, notice: "" })
        }
        localize()
        const observer = new MutationObserver(localize)
        for (let node: Element | null = el; node; node = node.parentElement) {
          observer.observe(node, { attributes: true, attributeFilter: ["lang", "data-kf-look"] })
        }
        const dispose = mountPrints(el, motion, toggle, move)
        return () => {
          version++
          root = undefined
          cancelAnimationFrame(frame)
          clearTimeout(timer)
          dispose()
          observer.disconnect()
        }
      },
      reorder, move, toggle, review,
      series(id: string) {
        if (!store.get().review && groups.some(g => g.id === id)) store.set({ series: id })
      },
      select(id: string, keyboard: boolean) {
        if (!store.get().review) toggle(id, keyboard)
        else if (store.get().picks.includes(id)) store.set({ selected: id })
      },
      step(by: number, id = store.get().selected, refocus = false) {
        move(id, store.get().picks.indexOf(id) + by, refocus)
      },
      note(note: string) { change({ note }) },
      async copy() {
        const current = ++version
        const text = brief(store.get())
        clearTimeout(timer)
        try {
          await navigator.clipboard.writeText(text)
          if (version !== current) return
          store.set({ copy: "copied", notice: words[store.get().locale].copied })
          timer = setTimeout(() => store.set({ copy: "copy", notice: "" }), 1800)
        } catch {
          if (version !== current) return
          store.set({ copy: "manual" })
          cancelAnimationFrame(frame)
          frame = requestAnimationFrame(() => {
            const field = root?.querySelector<HTMLTextAreaElement>(".pb-fallback")
            if (field) { field.value = text; field.focus(); field.select() }
          })
        }
      },
    }
  },
  slots: slot => ({
    root: slot<{}, ReturnType<typeof display>>({
      state: display,
      attrs: s => ({
        dir: s.locale === "ar" ? "rtl" : "ltr", "data-look": s.look,
        "data-review": s.review ? "" : undefined, "data-kf-engine": motion ? "motion" : undefined,
      }),
      bind: (el, { api }) => api.mount(el),
      on: { keydown: (e, { api, store }) => {
        if (e.key === "Escape" && store.get().review && !e.defaultPrevented) { e.stopPropagation(); api.review(false, true) }
      } },
    }),
    series: slot<{ value: string }>({
      props: { value: "key" },
      attrs: (s, { key }) => ({ ...button, "data-series": key, "aria-pressed": String(s.series === key) }),
      press: ({ key, api }) => api.series(key),
    }),
    print: slot<{ value: string }>({
      props: { value: "key" },
      attrs: (s, { key }) => {
        const loc = place(s, key), t = words[s.locale], photo = byId.get(key)!
        const action = s.review ? t.select : loc === "slot" ? t.remove : t.add
        return {
          ...button, "data-photo": key, "data-group": photo.group.id, "data-place": loc,
          disabled: loc === "stack" || (!s.review && loc === "fan" && s.picks.length === 5) ? "" : undefined,
          "data-before": s.review && s.picks.indexOf(key) < s.picks.indexOf(s.selected) ? "" : undefined,
          "aria-pressed": s.review ? String(s.selected === key) : undefined,
          "aria-label": [action, tag(s, key), photo.alt[s.locale], s.review ? position(s, s.picks.indexOf(key)) : ""].join(" ").trim(),
        }
      },
      bind: (el, part) => part.api.reorder.bind(el, part),
      on: {
        click: (e, { api, key }) => api.select(key, e.detail === 0 && e.isTrusted),
        keydown: (e, { store, api, key }) => {
          const s = store.get()
          if (!s.review || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return
          e.preventDefault()
          api.step((e.key === "ArrowRight") !== (s.locale === "ar") ? 1 : -1, key, true)
        },
      },
    }),
    review: slot({ attrs: () => button, on: { click: (e, { api }) => api.review(true, e.isTrusted) } }),
    earlier: slot({
      attrs: s => ({ ...button, "aria-label": words[s.locale].earlier, "aria-disabled": String(s.picks.indexOf(s.selected) < 1) }),
      press: ({ api }) => api.step(-1),
    }),
    later: slot({
      attrs: s => ({ ...button, "aria-label": words[s.locale].later, "aria-disabled": String(s.picks.at(-1) === s.selected) }),
      press: ({ api }) => api.step(1),
    }),
    remove: slot({ attrs: () => button, press: ({ api, store }) => api.toggle(store.get().selected, true) }),
    back: slot({ attrs: () => button, press: ({ api }) => api.review(false, true) }),
    note: slot({
      attrs: s => ({ placeholder: words[s.locale].hint, rows: "2", maxlength: "650" }),
      on: { input: (_, { api, el }) => api.note((el as HTMLTextAreaElement).value) },
    }),
    copy: slot({ attrs: () => button, press: ({ api }) => { void api.copy() } }),
  }),
  agent: { actions: ["series", "toggle", "review", "move", "copy"] },
})

