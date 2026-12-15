import { css, definePrimitive } from "@ui-sdk/core"
import { motion } from "../engine"

// This is an illustrated sample district. All coordinates are on the same 800 × 460 street plan.
export const cafes = [
  { id: "kite", name: "Kite", minutes: 3, x: 350, y: 148, route: ["north"] },
  { id: "noma", name: "Noma", minutes: 5, x: 298, y: 360, route: ["west", "south"] },
  { id: "moss", name: "Moss", minutes: 7, x: 160, y: 281, route: ["west", "market"] },
  { id: "june", name: "June", minutes: 9, x: 600, y: 205, route: ["bridge"] },
  { id: "pine", name: "Pine", minutes: 12, x: 141, y: 83, route: ["north", "park"] },
  { id: "luma", name: "Luma", minutes: 15, x: 679, y: 344, route: ["bridge", "wharf"] },
]
const minWalk = Math.min(...cafes.map((item) => item.minutes))
const maxWalk = Math.max(...cafes.map((item) => item.minutes))
export const origin = { x: 370, y: 238 }
export const branches = [
  { id: "north", from: 2, to: 3, d: "M370 238L350 148" },
  { id: "west", from: 4, to: 4.45, d: "M370 238L278 253" },
  { id: "south", from: 4.45, to: 5, d: "M278 253L298 360" },
  { id: "market", from: 6, to: 7, d: "M278 253L228 264L160 281" },
  { id: "bridge", from: 8, to: 9, d: "M370 238L466 222L600 205" },
  { id: "park", from: 11, to: 12, d: "M350 148L252 166C214 157 205 126 188 126S162 120 141 83" },
  { id: "wharf", from: 14, to: 15, d: "M600 205L632 201Q646 200 648 214L679 344" },
]

export const river = "M489 -220C434 -43 555 20 539 141S576 266 555 364S488 521 621 738"
export const streets = [
  "M-220 379L160 281L228 264L278 253L370 238L466 222L600 205L632 201L1010 121",
  "M262 -212L350 148L370 238L398 337L499 720",
  "M-100 457L298 360L398 337L500 316",
  "M-160 559L91 492L322 447L427 442L493 427",
  "M252 166L350 148L480 123M-100 30L208 -8L316 -2L482 -38",
  "M216 11L252 166L278 253L298 360L322 447L365 687",
  "M-64 230L88 195Q114 192 104 144L63 -103M102 181L131 287L153 392L178 475L246 709",
  "M-65 132L89 102M8 3L35 115L52 202L74 301L99 400",
  "M424 -99L467 59Q485 112 468 171T484 267Q523 318 493 427L465 500",
  "M568 -140Q574 -48 597 53T600 205Q601 242 617 289T599 437L580 504",
  "M571 -30L899 -95M596 74L964 11M616 285L1009 208M610 356L679 344L1012 284",
  "M584 457L857 416M545 574L1033 510M564 665L914 615",
  "M600 205L632 201Q646 200 648 214L679 344L761 711M775 144L850 465",
  "M670 -94L720 179M748 -155L821 163M953 -179L1005 188",
].join(" ")
export const lanes = [
  "M179 5L190 65M284 27L345 13M234 87L335 66L470 42",
  "M324 72L347 189M258 205L363 187L458 172M399 39L437 225M407 95L477 82",
  "M56 243L293 192M161 211L178 276M206 206L217 264",
  "M21 320L54 413M134 329L282 301M204 269L239 372M70 454L310 401",
  "M291 303L385 288L489 268M316 247L340 346M403 231L483 507M426 384L502 366",
  "M-118 634L520 502M-69 599L484 556M326 514L379 730",
  "M607 138L998 66M660 53L684 193M750 57L766 164",
  "M691 186L720 335M809 333L887 647M627 402L863 369L1050 339",
  "M729 319L756 435L796 563M829 112L902 388M603 536L967 464",
].join(" ")
export const bridge = "M466 222L600 205"

// Groups of pitched roofs, each with an irregular break in the terrace.
const roofs = [
  [-30, 44, 5], [7, 85, 4], [-5, 153, 5], [12, 186, 3], [-16, 256, 7], [27, 288, 5],
  [212, 11, 7], [249, 49, 4], [287, 94, 5], [272, 125, 4], [353, 5, 5], [352, 46, 6],
  [365, 83, 5], [378, 113, 4], [282, 184, 5], [295, 222, 4], [371, 171, 5], [386, 204, 5],
  [117, 235, 6], [151, 248, 6], [79, 334, 9], [97, 367, 8], [154, 336, 6], [171, 362, 7],
  [315, 268, 6], [317, 310, 6], [380, 303, 5], [410, 253, 3], [431, 286, 3],
  [-11, 442, 6], [60, 455, 4], [177, 410, 5], [187, 443, 6], [327, 380, 4], [350, 414, 7],
  [5, 499, 7], [96, 532, 9], [27, 598, 11], [144, 626, 10], [212, 487, 6], [350, 464, 6],
  [302, 514, 6], [330, 573, 8], [234, 592, 9], [680, 474, 9], [618, 519, 10], [681, 568, 9],
  [575, -14, 9], [600, 39, 6], [609, 94, 8], [620, 139, 7], [621, 174, 6], [682, 223, 8],
  [690, 251, 8], [712, 15, 7], [739, 59, 7], [746, 109, 6], [762, 144, 7],
  [640, 376, 7], [624, 417, 10], [692, 298, 7], [706, 336, 7], [745, 384, 7],
]
export const terraces = roofs.map(([x, y, count], i) => {
  let houses = ""
  let eaves = ""
  let details = ""
  let left = 0
  for (let j = 0; j < count; j++) {
    const w = 9 + (13 * j + i * 5) % 16
    const depth = 13 + (i * 11 + j * 7) % 9
    const top = j % 3 - 2
    houses += "M" + left + " " + top + "h" + w + "v" + depth + "h-" + w + "Z"
    eaves += "M" + left + " " + (depth + top - 4) + "h" + w + "v4h-" + w + "Z"
    if (j % 2 === 0) details += "M" + (left + 2) + " " + (top + 3) + "h4v4h-4Z"
    left += w + (j === 1 ? 7 : 2)
  }
  return { id: i, transform: "translate(" + x + " " + y + ") rotate(" + (-10 - i % 4) + ")", houses, eaves, details }
})

const groves = [
  [126, 45], [168, 68], [179, 103], [148, 122], [200, 154], [117, 163],
  [557, 8], [614, 310], [657, 288], [746, 257], [788, 268], [44, 346], [395, 120],
  [485, 114], [470, 194], [499, 248], [575, 155], [589, 228], [582, 417], [489, 369],
  [267, 411], [429, 390], [222, 289], [180, 540], [508, 527], [383, 532], [646, 582],
]
export const trees = groves.flatMap(([x, y], group) => Array.from({ length: 4 }, (_, i) => ({
  id: group * 4 + i, x: x + (i % 2) * 15 - 11 + (group * 11 + i * 5) % 13,
  y: y + Math.floor(i / 2) * 15 - 13 + (group * 7 + i * 9) % 13,
  r: 5 + (i + group * 5) % 5,
})))

type State = { minutes: number; selected: string }
export type WalkFilterChange = State & { ids: string[] }
function view(state: State): WalkFilterChange {
  return { ...state, ids: cafes.filter((item) => item.minutes <= state.minutes).map((item) => item.id) }
}
function point(x: number, y: number) {
  return { "--wf-x": x / 8 + "%", "--wf-y": y / 4.6 + "%" }
}

export const walkFilter = definePrimitive({
  name: "walk-filter",
  state: (): State => ({ minutes: 9, selected: "" }),
  controlled: ["minutes", "selected"],
  api: (context) => {
    const { store } = context
    let exact = false
    function change(minutes: number, selected: string) {
      const value = Math.min(maxWalk, Math.max(minWalk, Math.round(minutes)))
      if (!Number.isFinite(value)) return
      store.set({ minutes: value, selected })
      context.element("root")?.dispatchEvent(new CustomEvent<WalkFilterChange>("walkfilterchange", {
        bubbles: true, detail: view(store.get()),
      }))
    }
    return {
      mount(el: HTMLElement) {
        const minutes = Number(el.closest("[data-kf-walk-minutes]")?.getAttribute("data-kf-walk-minutes"))
        if (Number.isFinite(minutes) && minutes > 0) {
          store.set({ minutes: Math.min(maxWalk, Math.max(minWalk, Math.round(minutes))) })
        }
        exact = el.closest("[data-kf-walk-action]")?.getAttribute("data-kf-walk-action") === "Exact time"
      },
      setMinutes(minutes: number) {
        change(minutes, "")
      },
      select(id: string) {
        const item = cafes.find((cafe) => cafe.id === id)
        if (!item) return
        const { minutes, selected } = store.get()
        change(exact ? item.minutes : Math.max(minutes, item.minutes), id === selected ? "" : id)
      },
    }
  },
  slots: (slot) => ({
    root: slot<{}, WalkFilterChange>({
      state: view,
      bind: (el, { api }) => api.mount(el),
      attrs: ({ minutes, selected }) => ({
        "data-kf-engine": motion ? "motion" : undefined,
        "data-focus": selected || undefined,
        style: css({ "--wf-progress": (minutes - minWalk) / (maxWalk - minWalk) * 100 + "%" }),
      }),
    }),
    map: slot({
      attrs: (state) => ({
        style: motion ? undefined : css({ "--wf-now": state.minutes }),
      }),
      bind: (el, { store }) => {
        if (!motion) return
        const play = motion
        let current = store.get().minutes
        let target = current
        el.style.setProperty("--wf-now", String(current))
        let stop: (() => void) | undefined
        const detach = store.subscribe(() => {
          const to = store.get().minutes
          if (to === target) return
          stop?.()
          target = to
          const from = current
          stop = play(el, 580, (p) => {
            current = from + (to - from) * p
            el.style.setProperty("--wf-now", String(current))
          }, { ease: "house" })
        })
        return () => { detach(); stop?.() }
      },
    }),
    route: slot<{ value: string }>({
      props: { value: "string" },
      attrs: ({ selected }, { key }) => {
        const edge = branches.find((branch) => branch.id === key)!
        const focused = cafes.find((cafe) => cafe.id === selected)
        return {
          "data-route": key,
          "data-muted": focused && !focused.route.includes(key) ? "" : undefined,
          style: css({ "--wf-start": edge.from, "--wf-span": edge.to - edge.from }),
        }
      },
    }),
    home: slot({ attrs: () => ({ style: css(point(origin.x, origin.y)), "aria-label": "Starting point" }) }),
    cafe: slot<{ value: string }>({
      props: { value: "string" },
      attrs: ({ minutes, selected }, { key }) => {
        const item = cafes.find((cafe) => cafe.id === key)!
        const near = item.minutes <= minutes
        return {
          type: "button", "data-cafe": key, "data-reachable": near ? "" : undefined,
          "aria-pressed": String(selected === key),
          "aria-label": item.name + ", " + item.minutes + " minute walk" + (near ? "" : ", extend walk to include"),
          style: css({ ...point(item.x, item.y), "--wf-time": item.minutes }),
        }
      },
      press: ({ api, key }) => api.select(key),
    }),
    range: slot({
      attrs: (state) => ({
        type: "range", min: String(minWalk), max: String(maxWalk), step: "1", value: String(state.minutes),
        "aria-label": "Walking time", "aria-valuetext": state.minutes + " minute walk",
      }),
      on: { input: (event, { api }) => api.setMinutes((event.target as HTMLInputElement).valueAsNumber) },
    }),
  }),
  agent: { actions: ["setMinutes", "select"] },
})
