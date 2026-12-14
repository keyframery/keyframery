import { type JSX, type ComponentProps } from "@solidjs/web"
import { For, merge, omit, createSignal, createEffect } from "solid-js"
/* Animated diff viewer, on UI SDK's core. UI SDK ships no diff viewer, so the behaviour is defined in
   `../../../src/components/core/diff-viewer` with `definePrimitive` and rendered here. This file adds motion only.
   Colours, radii, shadows and spacing stay yours (style `data-kind`, `data-changed`, `data-decision`,
   `data-view` and the `data-slot` names).

   Feedback (at every flourish):
   - Direction: switching unified and split, the new layout fades in from the side of its button,
     a few pixels, and the switch's key slides across.
   - Height: an opened fold grows from the fold row's height to its lines, which fade in.
   - A rejected hunk dims; the decision label rises in where the buttons were.
   Flourish (scaled by --kf-flourish; at 0 it is simply there):
   - Cascade: on mount, hunks rise in one after another with a little blur.
   - Roll: the +added and −removed counts roll up to their values.
   - Press depth on the buttons, the extra slide and blur of the view switch, the copy tick's draw. */

import type { StateOf } from "@ui-sdk/core"
import { createParts, type PartProps, usePart } from "@ui-sdk/solid/primitive"

import type { CodeBlockLanguage } from "../../../src/components/core/code-block"
import { type DiffBlock, type DiffLine, type DiffView, diffViewer, segmentsOf, splitRows, type SplitRow } from "../../../src/components/core/diff-viewer"
import { cn, withClass, content as renderContent } from "./utils"

const parts = createParts(diffViewer, { root: "div", header: "div", title: "div", actions: "div" })

const keyframes = [
  "@keyframes kf-diff-in{from{opacity:0;translate:0 calc(10px*var(--kf-flourish,1));filter:blur(calc(4px*var(--kf-flourish,1)))}}",
  "@keyframes kf-diff-view{from{opacity:0;translate:var(--diff-from,0) 0;filter:blur(calc(3px*var(--kf-flourish,1)))}}",
  "@keyframes kf-diff-tick{from{stroke-dashoffset:1}}",
].join("")

/* Hunks (and the row above each) rise in on mount, a beat apart. Not again after a view switch:
   then the whole body arrives by the switch. */
const cascade = cn(
  "animate-[kf-diff-in_calc(480ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_both]",
  "[animation-delay:calc(var(--diff-hunk-index,0)*calc(70ms*var(--kf-speed,1))*var(--kf-flourish,1)+calc(80ms*var(--kf-speed,1))*var(--kf-flourish,1))]",
  "group-data-switched/diff-viewer:animate-none motion-reduce:animate-none!",
)

function DiffViewer(inputProps: ComponentProps<typeof parts.Root>) {
  const props = omit(inputProps, "class")
  return (
    <>
      <style>
        {keyframes}
      </style>
      <parts.Root class={withClass("group/diff-viewer relative", inputProps.class)} {...props} />
    </>
  )
}

const DiffViewerHeader = parts.Header
const DiffViewerTitle = parts.Title
const DiffViewerActions = parts.Actions

/* ---------- Counts ---------- */

/* Each digit is a column of 0 to 9; the count rolls up to its value on mount and when it changes. */
function Roll(inputProps: { value: number }) {
  return (
    <span aria-hidden="true" class="inline-flex h-[1em] overflow-hidden leading-none tabular-nums">
      {String(inputProps.value)
        .split("")
        .map((c) => (
          <span
            style={{ "--d": Number(c) } as JSX.CSSProperties}
            class={cn(
              "flex flex-col [translate:0_calc(var(--d)*-1em)] starting:[translate:0_0]",
              "transition-[translate] duration-[calc(720ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring",
              "delay-[calc((180ms+var(--diff-roll-i,0)*40ms)*var(--kf-speed,1)*var(--kf-flourish,1))] motion-reduce:transition-none",
            )}
          >
            {Array.from({ length: 10 }, (_, d) => (
              <span class="h-[1em]">
                {d}
              </span>
            ))}
          </span>
        ))}
    </span>
  )
}

function DiffViewerStats(inputProps: PartProps<"div", StateOf<typeof diffViewer, "stats">>) {
  const props = omit(inputProps, "class", "children")
  return usePart(
    diffViewer,
    "stats",
    () => ({}),
    merge(props, {
      get class() { return withClass("inline-flex items-center", inputProps.class) },
      get children() { return inputProps.children ??
        ((state) => (
          <>
            <span data-slot="diff-viewer-additions" class="inline-flex items-center">
              +<Roll value={state.additions} />
            </span>
            <span data-slot="diff-viewer-deletions" class="inline-flex items-center [--diff-roll-i:1]">
              −<Roll value={state.deletions} />
            </span>
          </>
        )) },
    }),
    "div",
  )
}

/* ---------- View switch ---------- */

/* The key slides between the two halves. Its surface follows the text colour; restyle it with before:. */
function DiffViewerViewSwitch(inputProps: PartProps<"div", StateOf<typeof diffViewer, "view-switch">>) {
  const props = omit(inputProps, "class", "children")
  return usePart(
    diffViewer,
    "view-switch",
    () => ({}),
    merge(props, {
      get class() { return withClass(
        cn(
          "relative isolate grid grid-cols-2",
          "before:pointer-events-none before:absolute before:inset-y-0 before:start-0 before:-z-10 before:w-1/2 before:content-['']",
          "before:bg-[color-mix(in_oklch,currentColor_9%,transparent)]",
          "before:transition-[translate] before:duration-[calc(320ms*var(--kf-speed,1))] before:ease-spring motion-reduce:before:transition-none",
          "data-[view=split]:before:translate-x-full rtl:data-[view=split]:before:-translate-x-full",
        ),
        inputProps.class,
      ) },
      get children() { return inputProps.children ??
        (() => (
          <>
            <DiffViewerViewOption value="unified" />
            <DiffViewerViewOption value="split" />
          </>
        )) },
    }),
    "div",
  )
}

function DiffViewerViewOption(inputProps: { value: DiffView } & Omit<PartProps<"button", StateOf<typeof diffViewer, "view-option">>, "value">) {
  const props = omit(inputProps, "value", "class", "children")
  return usePart(
    diffViewer,
    "view-option",
    () => ({ value: inputProps.value }),
    merge(props, {
      get class() { return withClass(
        "transition-[color,scale] duration-[calc(200ms*var(--kf-speed,1))] ease-pop active:scale-[calc(1-0.05*var(--kf-flourish,1))] motion-reduce:transition-none",
        inputProps.class,
      ) },
      get children() { return inputProps.children ?? (inputProps.value === "split" ? "Split" : "Unified") },
    }),
    "button",
  )
}

/* ---------- Copy ---------- */

function CopyIcon(inputProps: { class?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class={inputProps.class}>
      <rect x="5.25" y="5.25" width="8" height="8" rx="2" />
      <path d="M10.75 5.25V4.5a1.75 1.75 0 0 0-1.75-1.75H4.5A1.75 1.75 0 0 0 2.75 4.5V9c0 .97.78 1.75 1.75 1.75h.75" />
    </svg>
  )
}

const swapIn = "transition-[opacity,scale,filter] duration-[calc(420ms*var(--kf-speed,1))] ease-pop motion-reduce:transition-none!"
const swapOut = "transition-[opacity,scale,filter] duration-[calc(160ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none!"

function DiffViewerCopyButton(inputProps: PartProps<"button", StateOf<typeof diffViewer, "copy">>) {
  const props = omit(inputProps, "class", "children")
  return usePart(
    diffViewer,
    "copy",
    () => ({}),
    merge(props, {
      get class() { return withClass(
        "relative transition-[scale] duration-[calc(260ms*var(--kf-speed,1))] ease-pop active:scale-[calc(1-0.08*var(--kf-flourish,1))] active:duration-[calc(90ms*var(--kf-speed,1))] motion-reduce:transition-none!",
        inputProps.class,
      ) },
      get children() { return inputProps.children ??
        ((state) => (
          <span class="grid place-items-center *:[grid-area:1/1]">
            <CopyIcon class={cn("size-4", state.copied ? cn(swapOut, "scale-[calc(1-0.5*var(--kf-flourish,1))] opacity-0 blur-[calc(3px*var(--kf-flourish,1))]") : swapIn)} />
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
              class={cn("size-4", state.copied ? swapIn : cn(swapOut, "scale-[calc(1-0.4*var(--kf-flourish,1))] opacity-0"))}
            >
              {state.copied && (
                <path
                  d="M3.5 8.5 6.5 11.5 12.5 4.75"
                  pathLength={1}
                  class="[stroke-dasharray:1] animate-[kf-diff-tick_calc(300ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house)_calc(80ms*var(--kf-speed,1)*var(--kf-flourish,1))_backwards] motion-reduce:animate-none"
                />
              )}
            </svg>
          </span>
        )) },
    }),
    "button",
  )
}

/* ---------- Lines ---------- */

const signs = { added: "+", removed: "−", context: " " } as const
const spoken = { added: "Added: ", removed: "Removed: ", context: "" } as const

/* A line's text, cut into coloured tokens; changed words carry `data-changed`. */
function LineText(inputProps: { line: DiffLine; language: CodeBlockLanguage; words: boolean }) {
  const segments = segmentsOf(inputProps.line, inputProps.language, inputProps.words)
  return (
    <span data-slot="diff-viewer-line-content">
      {spoken[inputProps.line.kind] && <span class="sr-only">{spoken[inputProps.line.kind]}</span>}
      {segments.length === 0 || (segments.length === 1 && segments[0].text === "")
        ? "​"
        : segments.map((segment) => (
            <span data-token={segment.kind} data-changed={segment.changed ? "" : undefined}>
              {segment.text}
            </span>
          ))}
    </span>
  )
}

const firstPaint = 240

type LinesProps = { lines: DiffLine[]; view: DiffView; language: CodeBlockLanguage; words: boolean }

/* Keep earlier chunks mounted while a long diff fills in. Split the whole hunk before
   chunking so old and new lines still pair up across a chunk boundary. */
function DiffViewerLines(inputProps: LinesProps) {
  const [visible, setVisible] = createSignal(firstPaint)
  const size = () => inputProps.view === "split" ? splitOf(inputProps.lines).length : inputProps.lines.length
  createEffect(size, count => {
    if (count <= firstPaint) return
    let frame = requestAnimationFrame(function more() {
      setVisible(n => n + firstPaint)
      if (visible() < count) frame = requestAnimationFrame(more)
    })
    return () => cancelAnimationFrame(frame)
  })
  const rows = (start: number, end: number) => inputProps.view === "split"
    ? splitOf(inputProps.lines).slice(start, end).map(row => <SplitLine row={row} language={inputProps.language} words={inputProps.words} />)
    : inputProps.lines.slice(start, end).map(line => <UnifiedLine line={line} language={inputProps.language} words={inputProps.words} />)
  const chunks = () => Array.from({ length: Math.ceil(Math.min(visible(), size()) / chunk) }, (_, i) => i * chunk)
  return <>
    {size() <= chunk * 2 ? rows(0, size()) : (
      <For each={chunks()}>{start => (
        <div data-slot="diff-viewer-chunk" class="[content-visibility:auto] [contain-intrinsic-size:auto_calc(64*1.7em)]">
          {rows(start, start + chunk)}
        </div>
      )}</For>
    )}
  </>
}

const chunk = 64

function UnifiedLine(inputProps: { line: DiffLine; language: CodeBlockLanguage; words: boolean }) {
  return (
    <div data-slot="diff-viewer-line" data-kind={inputProps.line.kind}>
      <span data-slot="diff-viewer-line-number" data-side="old" aria-hidden="true">
        {inputProps.line.old}
      </span>
      <span data-slot="diff-viewer-line-number" data-side="new" aria-hidden="true">
        {inputProps.line.new}
      </span>
      <span data-slot="diff-viewer-line-sign" aria-hidden="true">
        {signs[inputProps.line.kind]}
      </span>
      <LineText line={inputProps.line} language={inputProps.language} words={inputProps.words} />
    </div>
  )
}

const splitCache = new WeakMap<DiffLine[], SplitRow[]>()
function splitOf(lines: DiffLine[]) {
  let rows = splitCache.get(lines)
  if (!rows) splitCache.set(lines, (rows = splitRows(lines)))
  return rows
}

function SplitCell(inputProps: { line?: DiffLine; side: "old" | "new"; language: CodeBlockLanguage; words: boolean }) {
  return (
    <div data-slot="diff-viewer-cell" data-side={inputProps.side} data-kind={inputProps.line ? inputProps.line.kind : "empty"}>
      <span data-slot="diff-viewer-line-number" data-side={inputProps.side} aria-hidden="true">
        {inputProps.line ? (inputProps.side === "old" ? inputProps.line.old : inputProps.line.new) : null}
      </span>
      <span data-slot="diff-viewer-line-sign" aria-hidden="true">
        {inputProps.line ? signs[inputProps.line.kind] : null}
      </span>
      {inputProps.line ? <LineText line={inputProps.line} language={inputProps.language} words={inputProps.words} /> : <span data-slot="diff-viewer-line-content" />}
    </div>
  )
}

function SplitLine(inputProps: { row: SplitRow; language: CodeBlockLanguage; words: boolean }) {
  return (
    <div data-slot="diff-viewer-row">
      <SplitCell line={inputProps.row.left} side="old" language={inputProps.language} words={inputProps.words} />
      <SplitCell line={inputProps.row.right} side="new" language={inputProps.language} words={inputProps.words} />
    </div>
  )
}

/* ---------- Hunks and folds ---------- */

function DiffViewerHunk(inputProps: { value: string } & Omit<PartProps<"div", StateOf<typeof diffViewer, "hunk">>, "value">) {
  const props = omit(inputProps, "value", "class")
  return usePart(
    diffViewer,
    "hunk",
    () => ({ value: inputProps.value }),
    merge(props, {
      get class() { return withClass(cn("relative transition-[opacity,filter] duration-[calc(240ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none", cascade), inputProps.class) },
    }),
    "div",
  )
}

function DiffViewerHunkHeader(inputProps: { value: string } & Omit<PartProps<"div", StateOf<typeof diffViewer, "hunk-header">>, "value">) {
  const props = omit(inputProps, "value", "class")
  return usePart(diffViewer, "hunk-header", () => ({ value: inputProps.value }), merge(props, {  get class() { return withClass(cascade, inputProps.class) } }), "div")
}

function DiffViewerGap(inputProps: { value: string } & Omit<PartProps<"div", StateOf<typeof diffViewer, "gap">>, "value">) {
  const props = omit(inputProps, "value", "class")
  return usePart(diffViewer, "gap", () => ({ value: inputProps.value }), merge(props, {  get class() { return withClass(cascade, inputProps.class) } }), "div")
}

function UnfoldIcon(inputProps: { class?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class={inputProps.class}>
      <path d="M5 5.5 8 2.5l3 3M5 10.5l3 3 3-3M8 2.5v4M8 13.5v-4" />
    </svg>
  )
}

function DiffViewerFold(inputProps: { value: string } & Omit<PartProps<"button", StateOf<typeof diffViewer, "fold">>, "value">) {
  const props = omit(inputProps, "value", "class", "children")
  return usePart(
    diffViewer,
    "fold",
    () => ({ value: inputProps.value }),
    merge(props, {
      get class() { return withClass(
        cn(
          "transition-[color,background-color,scale] duration-[calc(160ms*var(--kf-speed,1))] ease-house active:scale-[calc(1-0.015*var(--kf-flourish,1))] motion-reduce:transition-none",
          "[&_svg]:transition-[translate,scale] [&_svg]:duration-[calc(260ms*var(--kf-speed,1))] [&_svg]:ease-pop hover:[&_svg]:scale-[calc(1+0.12*var(--kf-flourish,1))]",
        ),
        inputProps.class,
      ) },
      get children() { return inputProps.children ??
        ((state) => (
          <>
            <UnfoldIcon />
            <span>
              {state.lines} <span data-slot="diff-viewer-fold-word">unchanged </span>
              {state.lines === 1 ? "line" : "lines"}
            </span>
          </>
        )) },
    }),
    "button",
  )
}

/* An opened fold: grows from the fold row's height (`--diff-fold-height`) to its lines, which fade in. */
function DiffViewerExpanded(inputProps: { value: string } & Omit<PartProps<"div", StateOf<typeof diffViewer, "expanded">>, "value">) {
  const props = omit(inputProps, "value", "class", "children")
  return usePart(
    diffViewer,
    "expanded",
    () => ({ value: inputProps.value }),
    merge(props, {
      get class() { return withClass(
        cn(
          "grid grid-rows-[1fr] starting:grid-rows-[0fr] starting:min-h-[var(--diff-fold-height,2rem)]",
          "transition-[grid-template-rows,min-height] duration-[calc(380ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none",
        ),
        inputProps.class,
      ) },
      children: (state: StateOf<typeof diffViewer, "expanded">) => (
        <div
          data-slot="diff-viewer-expanded-lines"
          class="min-h-0 overflow-hidden opacity-100 transition-opacity delay-[calc(60ms*var(--kf-speed,1))] duration-[calc(320ms*var(--kf-speed,1))] ease-house starting:opacity-0 motion-reduce:transition-none"
        >
          {renderContent(inputProps.children, state, undefined)}
        </div>
      ),
    }),
    "div",
  )
}

/* ---------- Review ---------- */

const press =
  "transition-[color,background-color,box-shadow,scale] duration-[calc(160ms*var(--kf-speed,1))] ease-pop active:scale-[calc(1-0.05*var(--kf-flourish,1))] motion-reduce:transition-none"
const arrive = cn(
  "transition-[opacity,translate] duration-[calc(300ms*var(--kf-speed,1))] ease-spring motion-reduce:transition-none",
  "starting:opacity-0 starting:translate-y-[calc(4px+4px*var(--kf-flourish,1))]",
)

function DiffViewerAccept(inputProps: { value: string } & Omit<PartProps<"button", StateOf<typeof diffViewer, "accept">>, "value">) {
  const props = omit(inputProps, "value", "class", "children")
  return usePart(diffViewer, "accept", () => ({ value: inputProps.value }), merge(props, {  get class() { return withClass(cn(press, arrive), inputProps.class) }, get children() { return inputProps.children ?? "Accept" } }), "button")
}

function DiffViewerReject(inputProps: { value: string } & Omit<PartProps<"button", StateOf<typeof diffViewer, "reject">>, "value">) {
  const props = omit(inputProps, "value", "class", "children")
  return usePart(diffViewer, "reject", () => ({ value: inputProps.value }), merge(props, {  get class() { return withClass(cn(press, arrive), inputProps.class) }, get children() { return inputProps.children ?? "Reject" } }), "button")
}

function DiffViewerStatus(inputProps: { value: string } & Omit<PartProps<"span", StateOf<typeof diffViewer, "status">>, "value">) {
  const props = omit(inputProps, "value", "class", "children")
  return usePart(
    diffViewer,
    "status",
    () => ({ value: inputProps.value }),
    merge(props, {
      get class() { return withClass(arrive, inputProps.class) },
      get children() { return inputProps.children ??
        ((state) => (
          <>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              {state.decision === "accepted" ? (
                <path
                  d="M3.5 8.5 6.5 11.5 12.5 4.75"
                  pathLength={1}
                  class="[stroke-dasharray:1] animate-[kf-diff-tick_calc(320ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house)_calc(120ms*var(--kf-speed,1)*var(--kf-flourish,1))_backwards] motion-reduce:animate-none"
                />
              ) : (
                <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
              )}
            </svg>
            {state.decision === "accepted" ? "Accepted" : "Rejected"}
          </>
        )) },
    }),
    "span",
  )
}

function DiffViewerUndo(inputProps: { value: string } & Omit<PartProps<"button", StateOf<typeof diffViewer, "undo">>, "value">) {
  const props = omit(inputProps, "value", "class", "children")
  return usePart(diffViewer, "undo", () => ({ value: inputProps.value }), merge(props, {  get class() { return withClass(cn(press, arrive), inputProps.class) }, get children() { return inputProps.children ?? "Undo" } }), "button")
}

/* ---------- Content ---------- */

/* The review actions for one hunk: Reject and Accept, or the decision and Undo. */
function Review(inputProps: { value: string }) {
  return (
    <span data-slot="diff-viewer-review">
      <DiffViewerReject value={inputProps.value} />
      <DiffViewerAccept value={inputProps.value} />
      <DiffViewerStatus value={inputProps.value} />
      <DiffViewerUndo value={inputProps.value} />
    </span>
  )
}

type BlocksProps = { blocks: DiffBlock[]; view: DiffView; expanded: string[]; review: boolean; language: CodeBlockLanguage; words: boolean }

/* Every block of the diff: folds, opened folds, hunk headers and hunks. */
function DiffViewerBlocks(inputProps: BlocksProps) {
  return inputProps.blocks.map((block) => {
    const gap = block.gap
    const open = gap && inputProps.expanded.includes(gap.key)
    const lines = gap && open && gap.lines ? (
      <DiffViewerExpanded value={gap.key}>
        <DiffViewerLines lines={gap.lines} view={inputProps.view} language={inputProps.language} words={inputProps.words} />
      </DiffViewerExpanded>
    ) : null
    if (block.type === "gap") {
      return lines ?? (
        <DiffViewerGap value={block.gap.key}>
          <DiffViewerFold value={block.gap.key} />
        </DiffViewerGap>
      )
    }
    const value = String(block.hunk.index)
    const header = (gap && !open) || inputProps.review
    return (
      <>
        {lines}
        {header && (
          <DiffViewerHunkHeader value={value}>
            {gap && !open && <DiffViewerFold value={gap.key} />}
            <span data-slot="diff-viewer-range">
              {block.hunk.range}
              {block.hunk.section && <span data-slot="diff-viewer-section"> {block.hunk.section}</span>}
            </span>
            {inputProps.review && <Review value={value} />}
          </DiffViewerHunkHeader>
        )}
        <DiffViewerHunk value={value}>
          <DiffViewerLines lines={block.hunk.lines} view={inputProps.view} language={inputProps.language} words={inputProps.words} />
        </DiffViewerHunk>
      </>
    )
  })
}

/* The scrolling body. With no children it renders the whole diff. Switching views remounts the body,
   which arrives from the side of the view chosen (split from the right, unified from the left). */
function DiffViewerContent(inputProps: PartProps<"div", StateOf<typeof diffViewer, "content">>) {
  const props = omit(inputProps, "class", "children")
  return usePart(
    diffViewer,
    "content",
    () => ({}),
    merge(props, {
      get class() { return withClass("isolate", inputProps.class) },
      get children() { return inputProps.children ??
        ((state) => (
          <div
            data-slot="diff-viewer-body"
            data-view={state.view}
            class={cn(
              "[--diff-from:calc(-1*(6px+10px*var(--kf-flourish,1)))] data-[view=split]:[--diff-from:calc(6px+10px*var(--kf-flourish,1))]",
              "group-data-switched/diff-viewer:animate-[kf-diff-view_calc(300ms*var(--kf-speed,1))_var(--ease-house)_both] motion-reduce:animate-none!",
            )}
          >
            <DiffViewerBlocks blocks={state.model.blocks} view={state.view} expanded={state.expanded} review={state.review} language={state.language} words={state.wordDiff} />
          </div>
        )) },
    }),
    "div",
  )
}

export {
  DiffViewer,
  DiffViewerAccept,
  DiffViewerActions,
  DiffViewerBlocks,
  DiffViewerContent,
  DiffViewerCopyButton,
  DiffViewerExpanded,
  DiffViewerFold,
  DiffViewerGap,
  DiffViewerHeader,
  DiffViewerHunk,
  DiffViewerHunkHeader,
  DiffViewerLines,
  DiffViewerReject,
  DiffViewerStats,
  DiffViewerStatus,
  DiffViewerTitle,
  DiffViewerUndo,
  DiffViewerViewOption,
  DiffViewerViewSwitch,
}
export {
  buildDiff,
  type DiffBlock,
  type DiffDecision,
  type DiffHunk,
  type DiffLine,
  type DiffModel,
  type DiffView,
  diffWords,
  parsePatch,
} from "../../../src/components/core/diff-viewer"
