/* The shared static class extractor cannot express keyed loops, default part
   composition or behavior tied to DOM measurements. Keep those in Solid. */
import fs from "node:fs"
import { twMerge } from "tailwind-merge"

function rootClasses(slug) {
  // The Svelte ports already extract these two whole-root class lists.
  const source = fs.readFileSync(new URL(`../../frameworks/svelte/${slug}/classes.ts`, import.meta.url), "utf8")
  const classes = [...source.matchAll(/^\s+"([^"]+)",/gm)].map((m) => m[1])
  if (!classes.length) throw new Error(`No root classes for ${slug}`)
  return JSON.stringify(twMerge(classes))
}

function children(source, name, expression) {
  const pattern = new RegExp(`(<${name}Part [^\\n]*?(?<!=)>)[\\s\\S]*?(</${name}Part>)`)
  return source.replace(pattern, (_, start, end) => start + expression + end)
}

function listItems(slug) {
  const name = slug.replace(/(^|-)(.)/g, (_, __, c) => c.toUpperCase())
  const content = {
    autocomplete: "<AutocompleteItemText />",
    combobox: "<ComboboxItemText>{item.label}</ComboboxItemText><ComboboxItemIndicator />",
    listbox: "{item.label}<ListboxItemIndicator />",
    "trigger-menu": "{item.label}",
  }[slug]
  return `
import { For } from "solid-js"
import type { JSX as ListJSX } from "@solidjs/web"
import type { ${name}Items as SdkItems } from "@ui-sdk/solid/${slug}"

export function ${name}Items(props: Parameters<typeof SdkItems>[0]): ListJSX.Element {
  return <For each={props.items}>{(entry) => {
    if (typeof entry !== "string" && "type" in entry) {
      if (entry.type === "separator") return <${name}Separator />
      if (entry.type === "group") return <${name}Group>
        {entry.label && <${name}GroupLabel>{entry.label}</${name}GroupLabel>}
        <${name}Items items={entry.items} />
      </${name}Group>
    }
    const item = typeof entry === "string" ? { value: entry, label: entry } : entry
    return <${name}Item {...item}>${content}</${name}Item>
  }}</For>
}
`
}

function calendar(source, picker) {
  const name = picker ? "DatePicker" : "Calendar"
  const classes = picker ? "group/picker flex w-full flex-col gap-1.5" : "group/calendar flex w-fit flex-col gap-2 rounded-[var(--calendar-radius,14px)] bg-[var(--calendar-face,var(--card))] p-3 text-[color:var(--calendar-ink,var(--card-foreground))] shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.04),0_6px_16px_-6px_rgb(0_0_0/0.1)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_6px_16px_-6px_rgb(0_0_0/0.6)]"
  source = children(source, "CalendarGrid", `{props.children ?? ((grid) => <>
        <CalendarWeekdays />
        <Show when={grid.month} keyed>{(_month) => <CalendarWeeks />}</Show>
      </>)}`)
  source = children(source, "CalendarWeekdays", "{props.children ?? ((index) => <CalendarWeekday index={index} />)}")
  source = children(source, "CalendarWeeks", "{props.children ?? ((cell) => <CalendarDay value={cell.date} />)}")
  source = source.replace(/const (CalendarWeekdaysClass0|CalendarWeeksClass1|DatePickerContentClass[12]) = .*\n/g, "")
  if (picker) {
    source = children(source, "DatePickerContent", "{props.children ?? <MonthGrids />}")
      .replace("<DatePickerContentPart sideOffset", "<DatePickerContentPart data-direction={calendar.direction()} anchor={calendar.field()} sideOffset")
      .replace("export function DatePickerContent(props: Parameters<typeof DatePickerContentPart>[0]) {", "$&\n  const calendar = useContext(CalendarContext)")
      .replace(/export function DatePickerField\(props: [^\n]+\) \{/, "$&\n  const calendar = useContext(CalendarContext)")
      .replace('<div data-slot="date-picker-field"', '<div ref={(node) => calendar.setField(node)} data-slot="date-picker-field"')
  }
  return source + `
import { createContext, createSignal, Repeat, Show, useContext } from "solid-js"
import { Speed, type SpeedValue } from "./lib/speed"
import { ${name} as ${name}Part } from "@ui-sdk/solid/${picker ? "date-picker" : "calendar"}"

const CalendarContext = createContext({
  direction: (): string => "none",
  months: (): number => 1,
  field: (): HTMLDivElement | undefined => undefined,
  setField: (_node: HTMLDivElement) => {},
})

function MonthGrids() {
  const calendar = useContext(CalendarContext)
  return <>
    <CalendarHeader>
      <CalendarPrevious />
      <CalendarHeading />
      <CalendarNext />
    </CalendarHeader>
    <div class="flex gap-4">
      <Repeat count={calendar.months()}>{(offset) => <CalendarGrid offset={offset} />}</Repeat>
    </div>
  </>
}

export function ${name}(props: Parameters<typeof ${name}Part>[0] & { speed?: SpeedValue }) {
  const rest = omit(props, "class", "children", "speed", "onMonthChange")
  const [direction, setDirection] = createSignal("none")
  const [field, setField] = createSignal<HTMLDivElement>()
  const months = () => Math.max(1, Math.floor(props.months ?? 1) || 1)
  let shown = props.month ?? props.defaultMonth ?? props.today ?? new Date().toISOString().slice(0, 7)
  return <Speed speed={props.speed}>
    <CalendarContext value={{ direction, months, field, setField }}>
      <${name}Part {...rest} ${picker ? 'presentation={props.presentation ?? "auto"}' : 'data-direction={direction()}'}
        class={withClass("${classes}", props.class)}
        onMonthChange={(month, details) => {
          setDirection(month < shown ? "previous" : "next")
          shown = month
          props.onMonthChange?.(month, details)
        }}
      >
        {props.children ?? ${picker ? '<><DatePickerField><DatePickerInput /><DatePickerTrigger /></DatePickerField><DatePickerContent /></>' : '<MonthGrids />'}}
      </${name}Part>
    </CalendarContext>
  </Speed>
}
`
}

function movingLabels(source, tabs) {
  const slug = tabs ? "tabs/tabs-list" : "segmented-control/segmented-control"
  const template = fs.readFileSync(new URL(`../../frameworks/svelte/${slug}.svelte`, import.meta.url), "utf8")
  const labels = template.match(/const labels = (mirrorLabels\(.+\))/)[1]
  const row = template.match(/const row = ("[^"]+")/)[1]
  const name = tabs ? "TabsList" : "SegmentedControl"
  const indicator = tabs ? "TabsIndicatorPart" : "SegmentedControlIndicatorPart"
  const remember = '(node: HTMLButtonElement) => { rememberClass(node, props.class); if (typeof props.ref === "function") props.ref(node) }'
  return source
    .replace(/ data-selected:text-\[color:var\(--(?:tabs|segmented-control)-selected-ink,[^"]*?data-checked:hover:bg-transparent/g, "")
    .replaceAll(' -z-10"', tabs ? ' group/key z-10"' : ' z-10"')
    .replace(new RegExp(`(export function ${name}\\(props:[^\\n]+\\) \\{)`), `$1\n  const labels = ${labels}`)
    .replace(new RegExp(`(<${indicator} [^\\n]+) />`), `$1>
            <span class="absolute inset-0 overflow-hidden rounded-[inherit]">
              <span ref={labels} ${tabs ? "" : 'data-orientation={props.orientation ?? "horizontal"} '}class=${row} inert />
            </span>
          </${indicator}>`)
    .replace(/<SegmentedControlItemPart \{\.\.\.rest\}( ref=\{moveRef\(.+?\)\})?/, (start, move) =>
      move ? start.replace("(props as any).ref", remember) : start + ` ref={${remember}}`)
    + `\nimport { mirrorLabels${tabs ? "" : ", rememberClass"} } from "./lib/label-copies"\n`
}

export function polishSolid(slug, source) {
  switch (slug) {
    case "tabs":
    case "segmented-control":
      return movingLabels(source, slug === "tabs")
    case "calendar":
    case "date-picker":
      return calendar(source, slug === "date-picker")
    case "menubar":
      return source + '\nexport { Menu, MenuItems } from "@ui-sdk/solid/menu"\n'
    case "rating":
      return children(source, "Rating", "{props.children ?? <RatingItem />}")
        .replace(/^const RatingClass[1-4] = .*\n/gm, "")
    case "date-input":
    case "time-input": {
      const name = slug === "date-input" ? "DateInput" : "TimeInput"
      return children(source, name, `{props.children ?? ((state) => (
        <For each={state.segments} keyed={(segment) => segment.key}>
          {(segment) => <${name}Segment segment={segment()} />}
        </For>
      ))}`).replace("import { omit }", "import { For, omit }")
    }
    case "timeline":
      return children(source, "TimelineMarker", `{props.children ?? ((state) => state.status === "complete" &&
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m4.5 8.25 2.25 2.25 4.75-5" />
        </svg>
      )}`)
    case "waterfall":
      return children(source, "WaterfallAxis", `{props.children ?? ((state) => (
        <For each={state.ticks} keyed={(tick) => tick.time}>
          {(tick) => <WaterfallTickPart time={tick().time} class="absolute start-(--waterfall-tick) transition-[inset-inline-start] duration-[calc(560ms*var(--kf-speed,1))] ease-spring motion-reduce:transition-none!" />}
        </For>
      ))}`).replace("import { omit }", "import { For, omit }")
    case "pagination":
      return children(source, "PaginationList", `
      {props.children ?? ((state) => <>
        <PaginationItem><PaginationPrevious aria-label="Previous page" /></PaginationItem>
        <For each={state.items}>{(item) => <PaginationItem>
          {typeof item === "number" ? <PaginationLink page={item} /> : <PaginationEllipsis />}
        </PaginationItem>}</For>
        <PaginationItem><PaginationNext aria-label="Next page" /></PaginationItem>
      </>)}
    `).replace("import { omit", "import { For, omit").replace(/^const PaginationListClass[1-9] = .*\n/gm, "")
        .replace(/const PaginationRollClass1 = [\s\S]*$/, `import { Roll } from "./lib/roll"

export function PaginationRoll(props: JSX.HTMLAttributes<HTMLSpanElement> & { value: number }) {
  const rest = omit(props, "class", "children", "value")
  return <span data-slot="pagination-roll" {...rest} class={withClass(PaginationRollClass0, props.class)}>
    <Roll text={String(Math.max(0, Math.round(props.value)))} pagination />
  </span>
}
`)
    case "meter":
    case "progress": {
      const name = slug === "meter" ? "MeterValue" : "ProgressValue"
      return children(source, name, "{props.children ?? ((state) => <Roll text={state.text} />)}")
        .replace(/^const (?:ProgressValue|MeterValue)Class[12] = .*\n/gm, "")
        .replace(/const RollClass0 = [\s\S]*$/, 'import { Roll } from "./lib/roll"\nexport { Roll }\n')
        .replace('import { content, withClass }', 'import { withClass }')
        .replace('import type { JSX } from "@solidjs/web"\n', "")
    }
    case "accordion":
      return children(source, "AccordionPanel", `{(state) => {
        const child = content(props.children, state, undefined)
        return typeof child === "string" || typeof child === "number" ? <p>{child}</p> : child
      }}`)
    case "listbox":
      source = source.replace("<ListboxPart {...rest}>", `<ListboxPart {...rest} data-kf-ready={ready() ? "true" : undefined} class={withClass(${rootClasses(slug)}, props.class)}>`)
      source = children(source, "Listbox", "{props.children ?? ((state) => <ListboxItems items={state.items} />)}")
      return source + listItems(slug)
    case "trigger-menu":
    case "combobox":
    case "autocomplete":
      return source + listItems(slug)
    case "toolbar":
      return source.replace("<ToolbarPart {...rest}", '<ToolbarPart {...rest} ref={highlight("toolbar", (props as any).ref)}') + '\nimport { highlight } from "./lib/highlight"\n'
    case "label":
      return source.replace("<LabelPart {...rest}", '<LabelPart {...rest} ref={labelState((props as any).ref)}') + '\nimport { labelState } from "./lib/label-state"\n'
    case "tree":
      return source + `
import { Tree as TreePart, treeFromPaths } from "@ui-sdk/solid/tree"
import { For } from "solid-js"
import type { JSX } from "@solidjs/web"
import { Speed, type SpeedValue } from "./lib/speed"
import { highlight } from "./lib/highlight"

export function Tree(props: Parameters<typeof TreePart>[0] & { speed?: SpeedValue }) {
  const rest = omit(props, "class", "children", "speed", "ref")
  const [ready, setReady] = createSignal(false)
  const timer = setTimeout(() => setReady(true), 150)
  onCleanup(() => clearTimeout(timer))
  const items = () => props.items ?? (props.paths && treeFromPaths(props.paths))
  return <Speed speed={props.speed}>
    <TreePart {...rest} data-kf-ready={ready() ? "true" : undefined} ref={highlight("tree", (props as any).ref)}
      class={withClass(${rootClasses(slug)}, props.class)}>
      {props.children ?? <TreeItems items={items() ?? []} checkable={props.checkable} />}
    </TreePart>
  </Speed>
}

export function TreeItems(props: { items: NonNullable<Parameters<typeof TreePart>[0]["items"]>; checkable?: boolean }): JSX.Element {
  return <For each={props.items}>{(item) => (
    <TreeItem value={item.value} branch={item.children !== undefined} disabled={item.disabled}>
      {props.checkable && <TreeItemCheckbox />}
      <TreeItemLabel render={item.href ? (attributes) => <a {...attributes} href={item.href} /> : undefined}>
        <TreeItemIndicator />{item.label}
      </TreeItemLabel>
      {item.children && <TreeGroup><TreeItems items={item.children} checkable={props.checkable} /></TreeGroup>}
    </TreeItem>
  )}</For>
}
`
    default:
      return source
  }
}
