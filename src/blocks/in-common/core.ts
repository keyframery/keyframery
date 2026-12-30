import { definePrimitive } from "@ui-sdk/core"
import { motion } from "../../interactions/engine"
import { columns, groups, hero, words, type Locale, type Row, type Text } from "./config"
import { createScene, type Scene } from "./scene"

type State = {
  locale: Locale
  look: string
  /** What is open, as "column:value". Empty shows the whole list. */
  pick: string
}

const rows = groups.flatMap(group => group.rows)
const lines = groups.flatMap(group => [null, ...group.rows])
/** "column:value" in two. A value may contain a colon itself, such as a time. */
const cut = (pick: string) => { const at = pick.indexOf(":"); return [pick.slice(0, at), pick.slice(at + 1)] }
const matches = (row: Row | null, pick: string) => {
  const [column, value] = cut(pick)
  return row?.is[column] === value
}
const shared = (pick: string) => rows.filter(row => matches(row, pick)).length
/** One row on its own, more than six, or every row would open nothing worth seeing. */
const opens = (pick: string) => {
  const n = shared(pick)
  return !!find(pick).value && n > 1 && n < 7 && n < rows.length
}
const picks = () => rows.flatMap(row => columns.map(column => column.id + ":" + row.is[column.id])).filter(opens)
const valid = (pick: string) => opens(pick) ? pick : ""
const find = (pick: string) => {
  const [id, value] = cut(pick), index = columns.findIndex(column => column.id === id)
  return { column: columns[index], tone: index % 3 + 1, value: columns[index]?.values[value] }
}
const say = (text: Text | string, locale: Locale) => typeof text === "string" ? text : text[locale]
const digits = (locale: Locale) => locale === "ar" ? "ar-EG" : locale
const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "")
const label = (locale: Locale, pick: string) => {
  const { column, value } = find(pick)
  return fill(words[locale].show, { column: column.name[locale], value: say(value.label, locale) })
}

function display({ locale, pick }: State) {
  const t = words[locale], open = pick ? find(pick) : undefined
  const number = (n: number) => n.toLocaleString(digits(locale))
  const day = new Intl.DateTimeFormat(digits(locale), { month: "short", day: "numeric", timeZone: "UTC" })
  const total = number(rows.length)
  return {
    t, brand: hero.brand, first: hero.first, second: hero.second, noBar: !hero.bar, hint: picks().length ? t.hint : "",
    links: hero.links.map((link, id) => ({ id: String(id), href: link.href, text: link.text[locale] })),
    ending: open ? open.value!.ending[locale] : t.everyone,
    // Every ending holds its place in the headline, so the page never moves when it changes
    endings: [...new Set([t.everyone, ...columns.flatMap(column => Object.values(column.values).map(value => value.ending[locale]))])],
    status: (open ? fill(t.count, { n: number(shared(pick)), total }) + " " + open.column!.share[locale] : fill(t.all, { total })),
    showAll: fill(t.showAll, { total }),
    heads: groups.map((group, id) => ({ id: String(id), name: group.name[locale], count: number(group.rows.length) })),
    rows: groups.flatMap(group => group.rows.map((row, i) => {
      const pickIn = (column: { id: string }) => column.id + ":" + row.is[column.id]
      const own = columns.filter(column => column.values[row.is[column.id]])
      // On a phone the whole list shows one detail per row: the first that opens something
      const front = own.find(column => opens(pickIn(column))) ?? own[0]
      return {
        // The first row of a group makes room for its name in the plain list
        look: "ic-line ic-row" + (i ? "" : " ic-first"),
        id: row.id, title: row.title[locale], group: group.name[locale], color: group.color,
        // A quarter circle stroke as wide as its radius fills the mark like a pie
        pie: group.fill * 25.2 + " 25.2",
        date: row.date ? day.format(new Date(row.date.slice(0, 10) + "T00:00:00Z")) : "",
        details: own.map(column => {
          const value = column.values[row.is[column.id]]
          return {
            id: row.id + "\n" + pickIn(column), text: say(value.label, locale), color: value.color ?? "var(--ic-base)",
            look: "ic-detail ic-" + column.look + (column === front ? " ic-front" : ""),
          }
        }),
      }
    })),
  }
}

const pickOf = (key: string) => key.slice(key.indexOf("\n") + 1)

export const inCommon = definePrimitive({
  name: "in-common",
  state: (): State => ({ locale: "en", look: hero.look, pick: valid(hero.start) }),
  controlled: ["pick", "locale", "look"],
  api: ({ store }) => {
    let scene: Scene | undefined, root: HTMLElement | undefined
    return {
      mount(el: HTMLElement) {
        root = el
        const localize = () => {
          const code = el.closest("[lang]")?.getAttribute("lang")?.split("-")[0]
          const locale = code === "es" || code === "ar" ? code : "en"
          const look = el.closest("[data-kf-look]")?.getAttribute("data-kf-look") || hero.look
          if (locale !== store.get().locale || look !== store.get().look) store.set({ locale, look })
        }
        localize()
        const stage = createScene(el, {
          drive: motion, count: rows.length,
          lines: lines.map(row => (pick: string) => matches(row, pick)), heads: lines.map(row => !row), columns: columns.map(column => column.id),
          pick: () => store.get().pick, tone: pick => find(pick).tone, shared,
          numbers: [...new Set([store.get().pick, ...picks()].filter(Boolean).map(shared))],
        })
        scene = stage
        const stop = store.subscribe(() => stage.sync())
        const watch = new MutationObserver(() => { localize(); stage.refresh() })
        for (let node: Element | null = el; node; node = node.parentElement) {
          watch.observe(node, { attributes: true, attributeFilter: ["lang", "dir", "class", "style", "data-theme", "data-kf-look", "data-look", "data-motion"] })
        }
        return () => {
          stop()
          watch.disconnect()
          stage.destroy()
          scene = root = undefined
        }
      },
      /** Open everything that shares a detail, such as "priority:high". Pressing the same one again closes it. */
      show(pick: string, from?: HTMLElement) {
        if (!opens(pick)) return
        // A press before the list has opened by itself opens it, even on the detail it would have started with
        const early = scene?.from(from), close = !early && pick === store.get().pick
        store.set({ pick: close ? "" : pick })
        scene?.sync()
        // In the narrow list this button may be gone now, so the keyboard continues from the list
        if (close && from?.matches(":focus:not(.ic-front)")) root?.querySelector<HTMLElement>(".ic-list[data-narrow]")?.focus({ preventScroll: true })
      },
      all(keyboard = false) {
        store.set({ pick: "" })
        // The button goes away with the selection, so the keyboard continues from the list
        if (keyboard) root?.querySelector<HTMLElement>(".ic-list")?.focus({ preventScroll: true })
      },
      hover(pick: string) { scene?.hover(pick) },
    }
  },
  slots: slot => ({
    root: slot<{}, ReturnType<typeof display>>({
      state: display,
      attrs: s => ({
        dir: s.locale === "ar" ? "rtl" : "ltr", "data-look": s.look, "data-tone": s.pick ? String(find(s.pick).tone) : undefined,
        "data-kf-engine": motion ? "motion" : undefined,
      }),
      bind: (el, { api }) => api.mount(el),
    }),
    list: slot({ attrs: s => ({ role: "group", tabindex: "-1", "aria-label": words[s.locale].list, "data-few": rows.length < 4 ? String(rows.length) : undefined }) }),
    paint: slot({ attrs: () => ({ "aria-hidden": "true" }) }),
    detail: slot<{ value: string }>({
      props: { value: "key" },
      attrs: (s, { key }) => {
        const pick = pickOf(key), on = opens(pick)
        return {
          type: "button", "data-pick": pick, "data-tone": String(find(pick).tone), disabled: on ? undefined : "",
          "aria-label": on ? label(s.locale, pick) : undefined, "aria-pressed": on ? String(s.pick === pick) : undefined,
        }
      },
      on: {
        click: (_, { api, key, el }) => api.show(pickOf(key), el as HTMLElement),
        pointerenter: (e, { api, key }) => { if ((e as PointerEvent).pointerType === "mouse") api.hover(pickOf(key)) },
        pointerleave: (_, { api }) => api.hover(""),
        focus: (_, { api, key, el }) => { if (el?.matches(":focus-visible")) api.hover(pickOf(key)) },
        blur: (_, { api }) => api.hover(""),
      },
    }),
    all: slot({
      attrs: s => ({ type: "button", hidden: s.pick ? undefined : "" }),
      on: { click: (e, { api }) => api.all((e as MouseEvent).detail === 0) },
    }),
  }),
  agent: { actions: ["show", "all"] },
})
