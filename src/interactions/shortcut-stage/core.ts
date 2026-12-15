import { css, definePrimitive } from "@ui-sdk/core"
import { motion } from "../engine"

// Replace the destinations or intercept shortcutselect to route inside a host app.
const docs = "https://keyframery.com/docs/"
const components = [
  "accordion", "agent-pointer", "alert-dialog", "alert", "approval", "aspect-ratio", "attachment",
  "autocomplete", "avatar", "badge", "breadcrumb", "bubble", "button-group", "button",
  "calendar", "card", "carousel", "chart", "checkbox", "code-block", "collapsible",
  "color-picker", "combobox", "command", "context-menu", "data-table", "date-input", "date-picker",
  "description-list", "dialog", "diff-viewer", "direction", "drawer", "empty", "event-calendar",
  "field", "file-input", "filter", "form", "hover-card", "image-cropper", "input-group",
  "input", "item", "kanban", "kbd", "label", "listbox", "markdown",
  "marker", "menu", "menubar", "message-scroller", "message", "meter", "motion-style",
  "native-select", "navigation-menu", "number-input", "otp-input", "pagination", "password-input", "popover",
  "preferences", "progress", "prompt-composer", "questionnaire", "radio", "rating", "reasoning",
  "resizable", "rich-text-editor", "scroll-area", "segmented-control", "select", "separator", "sidebar",
  "skeleton", "slider", "sparkline", "spinner", "stat", "stepper", "switch",
  "table", "tabs", "textarea", "time-input", "timeline", "toast", "toggle",
  "token-input", "tool-call", "toolbar", "tooltip", "trace", "tree", "trigger-menu",
  "waterfall",
]
export const destinations = [
  { id: "install", name: "Installation", href: docs + "installation", hint: "setup start install" },
  { id: "motion", name: "Motion styles", href: docs + "motion-styles", hint: "animation easing spring" },
  { id: "guide", name: "All components", href: docs + "components", hint: "library index" },
  { id: "theme", name: "Theming", href: docs + "theming", hint: "color theme dark" },
  { id: "engine", name: "Motion engine", href: docs + "motion-engine", hint: "css animation" },
  ...components.map((id) => ({
    id,
    name: id.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join(" "),
    href: docs + "components/" + id,
    hint: id,
  })),
]
export type ShortcutDestination = typeof destinations[number]
export const letters = Array.from({ length: 8 }, (_, index) => index)
const clean = (value: string) => value.toLowerCase().replace(/[\s-]+/g, "")
type Scope = "docs" | "components" | "guides"
type Shortcut = "shift" | "cmd" | "ctrl"
function results(query: string, scope: Scope) {
  const needle = clean(query)
  const pages = scope === "docs" ? destinations : destinations.filter((item) =>
    item.href.startsWith(docs + "components/") === (scope === "components"))
  if (!needle) return pages
  const rank = (item: ShortcutDestination) => {
    const label = clean(item.name)
    return label === needle ? 0 : label.startsWith(needle) ? 1 : label.includes(needle) ? 2 : 3
  }
  return pages
    .filter((item) => clean(item.name).includes(needle) || clean(item.hint).includes(needle))
    .sort((a, b) => rank(a) - rank(b) || a.name.length - b.name.length)
}

type State = { open: boolean; query: string; matches: ShortcutDestination[]; cursor: number; shortcut: Shortcut; scope: Scope }
function view({ open, query, matches, shortcut, scope }: State) {
  return { open, keys: Array.from(query).slice(-letters.length), count: matches.length, shortcut, scope }
}

export const shortcutStage = definePrimitive({
  name: "shortcut-stage",
  state: (): State => ({ open: false, query: "", matches: destinations, cursor: 0, shortcut: "shift", scope: "docs" }),
  controlled: ["open"],
  api: (context) => {
    const { store } = context
    let focusFrame = 0
    context.onDestroy(() => cancelAnimationFrame(focusFrame))

    function show(open: boolean) {
      store.set({ open, query: "", matches: results("", store.get().scope), cursor: 0 })
      cancelAnimationFrame(focusFrame)
      focusFrame = requestAnimationFrame(() => {
        context.element(open ? "input" : "shift")?.focus({ preventScroll: true })
        const list = context.element("list")
        if (list) list.scrollTop = 0
      })
    }
    function visit(item?: ShortcutDestination) {
      if (!item) return
      const event = new CustomEvent<ShortcutDestination>("shortcutselect", {
        detail: item, bubbles: true, cancelable: true,
      })
      if (context.element("root")?.dispatchEvent(event)) window.open(item.href, "_blank", "noopener,noreferrer")
      show(false)
    }
    return {
      show,
      visit,
      query(value: string) {
        store.set({ query: value, matches: results(value, store.get().scope), cursor: 0 })
        const list = context.element("list")
        if (list) list.scrollTop = 0
      },
      navigate(event: KeyboardEvent) {
        if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
        const state = store.get()
        if (event.key === "Enter") {
          event.preventDefault()
          visit(state.matches[state.cursor])
          return
        }
        const dir = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0
        if (!dir || !state.matches.length) return
        event.preventDefault()
        const cursor = (state.cursor + dir + state.matches.length) % state.matches.length
        store.set({ cursor })
        const item = context.element("result", state.matches[cursor].id)
        const list = context.element("list")
        if (!item || !list) return
        if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop
        else if (item.offsetTop + item.offsetHeight > list.scrollTop + list.clientHeight) {
          list.scrollTop = item.offsetTop + item.offsetHeight - list.clientHeight
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<{}, ReturnType<typeof view>>({
      state: view,
      bind: (el, { store }) => {
        const option = (name: string) => el.closest("[" + name + "]")?.getAttribute(name)
        const keys = option("data-kf-shortcut-keys")
        const group = option("data-kf-shortcut-scope")
        const scope = group === "Components" ? "components" : group === "Guides" ? "guides" : "docs"
        // An initially open example must never steal focus from the page.
        store.set({
          scope, matches: results("", scope), open: option("data-kf-shortcut-open") === "true",
          shortcut: keys === "Cmd + K" ? "cmd" : keys === "Ctrl + K" ? "ctrl" : "shift",
        })
      },
      attrs: ({ open, shortcut }) => ({
        "data-kf-engine": motion ? "motion" : undefined,
        "data-open": open ? "" : undefined,
        "data-modifier": shortcut,
      }),
      on: {
        keydown: (event, { store, api }) => {
          if (event.isComposing || event.altKey) return
          const { shortcut, open } = store.get()
          const trigger = shortcut === "shift"
            ? event.shiftKey && !event.metaKey && !event.ctrlKey && (event.code === "Slash" || event.key === "?")
            : !event.shiftKey && event.metaKey === (shortcut === "cmd") && event.ctrlKey === (shortcut === "ctrl") && event.key.toLowerCase() === "k"
          if (!open && trigger) {
            event.preventDefault()
            event.stopPropagation()
            api.show(true)
          } else if (open && !event.metaKey && !event.ctrlKey && event.key === "Escape") {
            event.preventDefault()
            event.stopPropagation()
            api.show(false)
          }
        },
      },
    }),
    assembly: slot({
      bind: (el, { store }) => {
        if (!motion) return
        const play = motion
        let progress = Number(store.get().open)
        el.style.setProperty("--ss-open", String(progress))
        let goal = progress
        let stop: (() => void) | undefined
        const detach = store.subscribe(() => {
          const target = Number(store.get().open)
          if (target === goal) return
          goal = target
          stop?.()
          const start = progress
          stop = play(el, 530, (p) => {
            progress = start + (target - start) * p
            el.style.setProperty("--ss-open", String(progress))
          })
        })
        return () => { detach(); stop?.() }
      },
    }),
    shift: slot({
      attrs: ({ open, shortcut, scope }) => ({
        type: "button", "aria-label": open ? "Close search" : "Search Keyframery " + scope,
        "aria-expanded": String(open), "aria-keyshortcuts": open ? "Escape" : shortcut === "cmd" ? "Meta+K" : shortcut === "ctrl" ? "Control+K" : "Shift+/",
      }),
      press: ({ api, store }) => api.show(!store.get().open),
    }),
    slash: slot({
      attrs: ({ open, matches }) => ({
        type: "button", "aria-label": open ? "Open selected doc" : "Open docs search",
        tabindex: open ? "0" : "-1", disabled: open && !matches.length ? "" : undefined,
      }),
      press: ({ api, store }) => {
        const { open, matches, cursor } = store.get()
        if (open) api.visit(matches[cursor])
        else api.show(true)
      },
    }),
    input: slot({
      role: "combobox", focus: "native",
      keys: ["ArrowDown", "ArrowUp", "Enter", "Escape"],
      attrs: ({ open, matches, cursor, query, scope }, { id }) => ({
        type: "text", autocomplete: "off", spellcheck: "false", placeholder: "Search " + scope,
        "aria-label": "Search Keyframery " + scope, "aria-expanded": String(open),
        "aria-autocomplete": "list", "aria-controls": id + "-results",
        "aria-activedescendant": open && matches[cursor] ? id + "-" + matches[cursor].id : undefined,
        value: query, disabled: open ? undefined : "", "aria-hidden": open ? undefined : "true",
      }),
      on: {
        input: (event, { api }) => api.query((event.target as HTMLInputElement).value),
        keydown: (event, { api }) => api.navigate(event),
      },
    }),
    list: slot({
      role: "listbox", focus: "active-descendant",
      keys: { none: "The focused input handles result navigation." },
      attrs: (_state, { id }) => ({ id: id + "-results", "aria-label": "Documentation" }),
    }),
    result: slot<{ value: string }>({
      props: { value: "string" }, role: "option", focus: "active-descendant",
      attrs: ({ matches, cursor }, { id, key }) => {
        const rank = matches.findIndex((item) => item.id === key)
        return {
          id: id + "-" + key, type: "button", tabindex: "-1",
          "aria-selected": String(rank === cursor),
          hidden: rank < 0 ? "" : undefined,
          style: css({ order: rank }),
        }
      },
      press: ({ key, store, api }) => api.visit(store.get().matches.find((item) => item.id === key)),
      on: {
        mousedown: (event) => event.preventDefault(),
        pointermove: (event, { key, store }) => {
          if (event.pointerType !== "mouse" || !(event.movementX || event.movementY)) return
          const cursor = store.get().matches.findIndex((item) => item.id === key)
          if (cursor >= 0 && cursor !== store.get().cursor) store.set({ cursor })
        },
      },
    }),
  }),
  agent: { actions: ["show", "query"] },
})
