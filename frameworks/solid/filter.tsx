import { omit } from "solid-js"
import { type JSX, type ComponentProps } from "@solidjs/web"
import { Speed, type SpeedProps, useSpeedStyle } from "./lib/speed"

export * from "./lib/filter-parts"

/* Styled faceted filter: the animated primitive plus the Keyframery look. A chip with a dashed
   outline that names a column; its list is searchable, every option has a box, an optional icon and
   a count; what is chosen shows in the chip as small badges after a hairline.

   `Filter` with no children renders the whole thing from `options`. Pass children to compose the
   parts yourself (`FilterTrigger`, `FilterContent`, `FilterOption`, …).

   Theming: set these CSS variables on a filter, a bar or anything around them. Each falls back to
   the theme's own token, so nothing changes until you set one.
     --filter-face     the chip's surface while hovered or open, and the list's sheet  (default: --popover)
     --filter-ink      the chip's label and the options                               (default: --foreground)
     --filter-border   the chip's dashed outline                                      (default: --border)
     --filter-accent   a checked option's box                                         (default: --primary)
     --filter-badge    the chosen values' badges                                      (default: --secondary)
     --filter-radius   the chip's corners                                             (default: 9px)
     --filter-height   the chip's height                                              (default: 2rem) */

import { CirclePlus, Search, X } from "./lib/complex-icons"

import { Badge, Roll } from "./badge"
import {
  Filter as FilterPrimitive,
  FilterBar as FilterBarPrimitive,
  FilterBarReset as FilterBarResetPrimitive,
  FilterClear as FilterClearPrimitive,
  FilterContent as FilterContentPrimitive,
  FilterEmpty as FilterEmptyPrimitive,
  FilterInput as FilterInputPrimitive,
  FilterList as FilterListPrimitive,
  FilterOption as FilterOptionPrimitive,
  type FilterOptionData,
  FilterOptionIndicator as FilterOptionIndicatorPrimitive,
  FilterSeparator as FilterSeparatorPrimitive,
  FilterTrigger as FilterTriggerPrimitive,
  FilterValues as FilterValuesPrimitive,
} from "./lib/filter-parts"
import { cn, withClass } from "./lib/utils"

/* One size and one stroke for every icon in the filter. */
const icon = { size: 14, strokeWidth: 1.75, "aria-hidden": "true" } as const

/** An option, with an icon if you like. */
type FilterItem = FilterOptionData & { icon?: JSX.Element }

function FilterTrigger(input: ComponentProps<typeof FilterTriggerPrimitive>) {
  const props = omit(input, "class")
  return (
    <FilterTriggerPrimitive
      class={withClass(
        cn(
          "inline-flex h-[var(--filter-height,2rem)] shrink-0 cursor-pointer items-center rounded-[var(--filter-radius,9px)] pr-1.5 pl-2.5 text-[13px] leading-none font-medium whitespace-nowrap text-[color:var(--filter-ink,var(--foreground))] outline-none select-none",
          "border border-dashed border-[color:var(--filter-border,var(--border))] bg-transparent",
          "[&>svg]:mr-1.5 [&>svg]:shrink-0 [&>svg]:text-muted-foreground",
          "hover:border-[color:color-mix(in_oklab,var(--filter-border,var(--border)),var(--foreground)_18%)] hover:bg-[color-mix(in_oklab,var(--filter-ink,var(--foreground))_4%,transparent)]",
          "data-open:border-solid data-open:bg-[var(--filter-face,var(--popover))] data-open:shadow-[0_1px_2px_rgb(0_0_0/0.06)] dark:data-open:bg-accent",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "data-disabled:pointer-events-none data-disabled:opacity-50",
          /* Without values the label keeps an even right inset. */
          "has-[[data-slot=filter-values][data-empty]]:pr-2.5",
        ),
        input.class,
      )}
      {...props} />
  )
}

/* The chosen values: a hairline, then up to `max` badges, else "3 selected" with the number rolling.
   In a narrow bar (under 28rem) only the number shows. */
function FilterValues(input: Omit<ComponentProps<typeof FilterValuesPrimitive>, "children"> & { max?: number }) {
  const props = omit(input, "max", "class")
  return (
    <FilterValuesPrimitive class={input.class} {...props}>
      {(state) =>
        state.count === 0
          ? null
          : [
              <span class="mx-2 h-4 w-px bg-border" />,
              <Badge
                variant="secondary"
                count={state.count}
                class={cn(
                  "h-5 rounded-[5px] bg-[var(--filter-badge,var(--secondary))] px-1.5 font-medium",
                  state.count > (input.max ?? 2) ? "inline-flex" : "hidden @max-md/filter-bar:inline-flex",
                )}
              >
                {state.count > (input.max ?? 2) ? "selected" : null}
              </Badge>,
              ...(state.count > (input.max ?? 2)
                ? []
                : state.chosen.map((label, index) => (
                    <Badge
                      variant="secondary"
                      class="ml-1 h-5 rounded-[5px] bg-[var(--filter-badge,var(--secondary))] px-1.5 font-medium first-of-type:ml-0 @max-md/filter-bar:hidden"
                    >
                      {label}
                    </Badge>
                  ))),
            ]
      }
    </FilterValuesPrimitive>
  )
}

function FilterContent(input: ComponentProps<typeof FilterContentPrimitive>) {
  const props = omit(input, "class", "children", "sideOffset", "style")
  return (
    <FilterContentPrimitive
      sideOffset={(input.sideOffset ?? 6)}
      class={withClass(
        cn(
          "group/content flex w-[var(--filter-list-width,15rem)] flex-col overflow-hidden rounded-[14px] bg-[var(--filter-face,var(--popover))] text-[color:var(--filter-ink,var(--popover-foreground))] outline-none",
          "[--list-height:var(--available-height)]",
          "shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-2px_rgb(0_0_0/0.08),0_12px_32px_-8px_rgb(0_0_0/0.18)]",
          "dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_12px_32px_-8px_rgb(0_0_0/0.7)]",
        ),
        input.class,
      )}
      style={useSpeedStyle(input.style)}
      {...props}
    >
      {input.children}
    </FilterContentPrimitive>
  )
}

/* The search field: a magnifier and bare text over a hairline. */
function FilterInput(input: ComponentProps<typeof FilterInputPrimitive>) {
  const props = omit(input, "class")
  return (
    <div data-slot="filter-search" class="flex h-10 shrink-0 items-center gap-2 border-b border-border px-3 text-muted-foreground">
      <Search {...icon} />
      <FilterInputPrimitive
        class={withClass(
          "h-full min-w-0 flex-1 bg-transparent text-[13px] text-[color:var(--filter-ink,var(--foreground))] outline-none placeholder:text-muted-foreground",
          input.class,
        )}
        {...props} />
    </div>
  )
}

function FilterList(input: ComponentProps<typeof FilterListPrimitive>) {
  const props = omit(input, "class")
  return (
    <FilterListPrimitive
      class={withClass(
        cn(
          "max-h-[min(calc(var(--list-height,100vh)-56px),17rem)] scroll-py-1.5 overflow-y-auto overscroll-contain p-1.5 outline-none",
          "group-has-[[data-slot=combobox-empty][data-empty]]/content:hidden",
          "before:rounded-[8px] before:bg-accent",
        ),
        input.class,
      )}
      {...props} />
  )
}

const row =
  "group/item relative flex min-h-8 cursor-default items-center gap-2.5 rounded-[8px] px-2 py-1.5 text-[13px] leading-[1.3] outline-none select-none data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-40"

/* A box that fills and draws its check when the option is chosen. The press and the draw scale with
   --kf-flourish; the fill stays. */
function FilterOptionIndicator(input: ComponentProps<typeof FilterOptionIndicatorPrimitive>) {
  const props = omit(input, "class", "keepMounted")
  return (
    <FilterOptionIndicatorPrimitive
      keepMounted={(input.keepMounted ?? true)}
      class={withClass(
        cn(
          "grid size-4 shrink-0 place-items-center rounded-[5px] text-transparent",
          "shadow-[inset_0_0_0_1px_rgb(0_0_0/0.18)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.2)]",
          "transition-[background-color,box-shadow,scale] duration-[calc(320ms*var(--kf-speed,1))] ease-pop",
          "data-selected:bg-[var(--filter-accent,var(--primary))] data-selected:text-primary-foreground data-selected:shadow-[inset_0_0_0_1px_var(--filter-accent,var(--primary))]",
          "group-active/item:scale-[calc(1-0.12*var(--kf-flourish,1))]",
          "[&_path]:[stroke-dasharray:1_2] [&_path]:[stroke-dashoffset:1.2] [&_path]:transition-[stroke-dashoffset] [&_path]:delay-[calc(60ms*var(--kf-speed,1)*var(--kf-flourish,1))] [&_path]:duration-[calc(260ms*var(--kf-speed,1)*var(--kf-flourish,1))] [&_path]:ease-house",
          "data-selected:[&_path]:[stroke-dashoffset:0] group-data-starting-style/content:[&_path]:[stroke-dashoffset:1.2]!",
          "motion-reduce:transition-none! motion-reduce:[&_path]:transition-none!",
        ),
        input.class,
      )}
      {...props}
    >
      <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m3.5 8.5 3 3 6-7" pathLength={1} />
      </svg>
    </FilterOptionIndicatorPrimitive>
  )
}

/* One option: box, icon, label and a count at the end that rolls when it changes. */
function FilterOption(input: ComponentProps<typeof FilterOptionPrimitive> & { icon?: JSX.Element; count?: number }) {
  const props = omit(input, "class", "icon", "count", "children")
  return (
    <FilterOptionPrimitive class={withClass(row, input.class)} {...props}>
      {(state) => (
        <>
          <FilterOptionIndicator />
          {input.icon && <span class="grid size-4 shrink-0 place-items-center text-muted-foreground [&_svg]:size-3.5">{input.icon}</span>}
          <span class="min-w-0 flex-1 truncate">{typeof input.children === "function" ? input.children(state) : input.children}</span>
          {input.count !== undefined && (
            <span class="ml-auto pl-2 font-mono text-[12px] text-muted-foreground tabular-nums">
              <Roll text={String(input.count)} />
              <span class="sr-only">{input.count}</span>
            </span>
          )}
        </>
      )}
    </FilterOptionPrimitive>
  )
}

function FilterSeparator(input: ComponentProps<typeof FilterSeparatorPrimitive>) {
  const props = omit(input, "class")
  return <FilterSeparatorPrimitive class={withClass("-mx-1.5 my-1.5 h-px bg-border", input.class)} {...props} />
}

/* "Clear filter", centred under a hairline. */
function FilterClear(input: ComponentProps<typeof FilterClearPrimitive>) {
  const props = omit(input, "class")
  return <FilterClearPrimitive class={withClass(cn(row, "justify-center font-medium"), input.class)} {...props} />
}

function FilterEmpty(input: ComponentProps<typeof FilterEmptyPrimitive>) {
  const props = omit(input, "class")
  return (
    <FilterEmptyPrimitive
      class={withClass("hidden px-3 py-6 text-center text-[13px] text-muted-foreground data-empty:block", input.class)}
      {...props} />
  )
}

type FilterProps = Omit<ComponentProps<typeof FilterPrimitive>, "options"> &
  SpeedProps & {
    /** The values to choose from, each with an optional `icon` and `count`. */
    options?: readonly FilterItem[]
    /** How many chosen values show as badges before they read "3 selected". */
    maxBadges?: number
    /** The search field's placeholder. Defaults to the label. */
    placeholder?: string
    /** What the list says when nothing matches. */
    emptyText?: string
    /** Leaves out the search field. */
    hideSearch?: boolean
  }

/* With no children, the whole filter from `options`: chip, list, counts and the clear row. */
function Filter(input: FilterProps) {
  const props = omit(input, "speed", "options", "maxBadges", "placeholder", "emptyText", "hideSearch", "label", "class", "children")
  return (
    <Speed speed={input.speed}>
      <FilterPrimitive label={input.label} options={input.options} class={withClass("inline-flex", input.class)} {...props}>
        {input.children ?? (
          <>
            <FilterTrigger>
              <CirclePlus {...icon} />
              {input.label}
              <FilterValues max={(input.maxBadges ?? 2)} />
            </FilterTrigger>
            <FilterContent>
              {!(input.hideSearch ?? false) && <FilterInput placeholder={input.placeholder ?? input.label} />}
              <FilterEmpty>{(input.emptyText ?? "No results.")}</FilterEmpty>
              <FilterList>
                {(input.options ?? []).map((option) => (
                  <FilterOption data-value={option.value} value={option.value} label={option.label} disabled={option.disabled} icon={option.icon} count={option.count}>
                    {option.label}
                  </FilterOption>
                ))}
                <FilterClearRow />
              </FilterList>
            </FilterContent>
          </>
        )}
      </FilterPrimitive>
    </Speed>
  )
}

/* The clear row with the hairline above it; both leave together. */
function FilterClearRow() {
  return (
    <>
      <FilterSeparator class="hidden has-[+[data-slot=combobox-item]]:block" />
      <FilterClear />
    </>
  )
}

/* The toolbar row. Wraps at phone width, and is the container the chips read their width from. */
function FilterBar(input: ComponentProps<typeof FilterBarPrimitive>) {
  const props = omit(input, "class")
  return <FilterBarPrimitive class={withClass("@container/filter-bar flex w-full flex-wrap items-center gap-2", input.class)} {...props} />
}

function FilterBarReset(input: ComponentProps<typeof FilterBarResetPrimitive>) {
  const props = omit(input, "class", "children")
  return (
    <FilterBarResetPrimitive
      class={withClass(
        "inline-flex h-[var(--filter-height,2rem)] cursor-pointer items-center gap-1.5 rounded-[var(--filter-radius,9px)] px-2.5 text-[13px] leading-none font-medium text-muted-foreground outline-none hover:bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)] hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        input.class,
      )}
      {...props}
    >
      {input.children ?? (
        <>
          Reset
          <X {...icon} />
        </>
      )}
    </FilterBarResetPrimitive>
  )
}

export {
  Filter,
  FilterBar,
  FilterBarReset,
  FilterClear,
  FilterContent,
  FilterEmpty,
  FilterInput,
  FilterList,
  FilterOption,
  FilterOptionIndicator,
  FilterSeparator,
  FilterTrigger,
  FilterValues,
  type FilterItem,
}
