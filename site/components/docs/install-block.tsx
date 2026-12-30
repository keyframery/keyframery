"use client"

/* A component page's Installation: one card instead of three nested tab boxes.

   Above the card sit the framework, motion engine and install method. The card holds
   the command, with the package manager chosen in its header, and what the command adds, as one row of
   files and one row of the components it builds on.

   The framework and the package manager are shared choices. They join the same groups the page's other
   tabs use (Fumadocs `groupId` "framework" and "package-manager"), so picking Vue here switches Usage and
   Examples to Vue too, and picking pnpm switches every npm block on every page. The groups live in
   Fumadocs' tabs module, so each choice is relayed through a hidden Fumadocs tab list (see GroupRelay). */

import { Tabs as GroupTabs, TabsList as GroupList, TabsTrigger as GroupTrigger } from "fumadocs-ui/components/ui/tabs"
import { Check, Copy } from "lucide-react"
import Link from "next/link"
import * as React from "react"

import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { trackCopy } from "@site/lib/track-copy"
import { uiFrameworks } from "@site/lib/ui-frameworks"

type Dep = { name: string; href?: string }
export type InstallTarget = {
  name: string
  /** The command as npm runs it; the other package managers are derived from it. */
  command: string
  /** Where the files land, then the files under it. */
  root: string
  files: string[]
  /** Vue's folder holds one file per part; the card gives their number instead of every name. */
  fileCount?: number
  /** Packages and shared pieces the command sets up, such as "UI SDK". */
  installs: string[]
  buildsOn: Dep[]
  /** Components the command adds only for the preview and examples. */
  forExamples: Dep[]
  /** Without its own manual steps (Vue), the Manual view says where the files are. */
  registry?: string
  guide?: { label: string; href: string }
  /** Keyframery 4.0: the same component on Motion (motion.dev), installed at the same paths. */
  motion?: { command: string; installs: string[]; registry?: string; files?: string[] }
}

export const engines = ["CSS", "Motion"] as const
export type Engine = (typeof engines)[number]

const managers = ["npm", "pnpm", "yarn", "bun"] as const
type Manager = (typeof managers)[number]

/* The runner each package manager puts in front of a one-off package, and its install verb. Matches what
   Fumadocs' remark-npm prints in the page's other npm blocks. */
const runner: Record<Manager, string> = { npm: "npx", pnpm: "pnpm dlx", yarn: "yarn dlx", bun: "bun x" }
const adder: Record<Manager, string> = { npm: "npm install", pnpm: "pnpm add", yarn: "yarn add", bun: "bun add" }

function split(command: string, pm: Manager): [string, string] {
  if (command.startsWith("npx ")) return [runner[pm], command.slice(4)]
  if (command.startsWith("npm install ")) return [adder[pm], command.slice(12)]
  return ["", command]
}

/* ---- Shared choices ---- */

/* Keeps one value in a Fumadocs tab group. Fumadocs restores the stored choice on mount and tells every tab
   list in the group when one changes; a hidden list of triggers lets this component take part in both. */
const tabKey = (name: string) => name.toLowerCase().replaceAll(" ", "-")

export function useGroup<T extends string>(groupId: string, values: readonly T[], fallback: T) {
  const [value, setValue] = React.useState<T>(fallback)
  const triggers = React.useRef(new Map<string, HTMLButtonElement | null>())
  const select = React.useCallback((next: T) => {
    setValue(next)
    // A click on the hidden trigger runs Fumadocs' own change: it stores the choice and tells the group.
    triggers.current.get(tabKey(next))?.click()
  }, [])
  const relay = (
    <GroupTabs
      groupId={groupId}
      persist
      value={tabKey(value)}
      onValueChange={(next: string) => {
        const match = values.find((v) => tabKey(v) === next)
        if (match) setValue(match)
      }}
      hidden
    >
      <GroupList>
        {values.map((v) => (
          <GroupTrigger
            key={v}
            value={tabKey(v)}
            tabIndex={-1}
            ref={(el: HTMLButtonElement | null) => {
              triggers.current.set(tabKey(v), el)
            }}
          >
            {v}
          </GroupTrigger>
        ))}
      </GroupList>
    </GroupTabs>
  )
  return [value, select, relay] as const
}

/* ---- Pieces ---- */

function FrameworkMark({ name }: { name: string }) {
  const mark = uiFrameworks.find((f) => f.name === name)
  if (!mark) return null
  return (
    <svg aria-hidden viewBox={mark.viewBox} className="size-3.5" fill="currentColor">
      {mark.paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}

/* The changing part of the command (the runner) rolls in; the rest of the line stays where it is and only
   slides by the difference in width, so the eye keeps its place in the command. */
function Runner({ text }: { text: string }) {
  const ghost = React.useRef<HTMLSpanElement>(null)
  const [width, setWidth] = React.useState<number | undefined>(undefined)
  // Only a change rolls: the first paint, and a restored choice, show the runner as it is.
  const [rolled, setRolled] = React.useState(false)
  const previous = React.useRef(text)
  React.useLayoutEffect(() => {
    if (ghost.current) setWidth(ghost.current.getBoundingClientRect().width)
    if (previous.current !== text) {
      previous.current = text
      setRolled(true)
    }
  }, [text])
  if (!text) return null
  return (
    <span className="kf-install-runner" style={width === undefined ? undefined : { width }}>
      <span ref={ghost} aria-hidden className="kf-install-ghost">
        {text}
      </span>
      <span key={text} className="kf-install-roll" data-rolled={rolled || undefined}>
        {text}
      </span>
    </span>
  )
}

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(t)
  }, [copied])
  return (
    <button
      type="button"
      onClick={async () => {
        const page = window.location.pathname
        try {
          await navigator.clipboard.writeText(text)
        } catch {
          setCopied(false)
          return
        }
        setCopied(true)
        trackCopy("install_copy", "docs-install", page)
      }}
      aria-label={copied ? "Copied" : "Copy command"}
      data-copied={copied || undefined}
      className="kf-install-copy"
    >
      <Copy aria-hidden className="kf-install-copy-icon" />
      <Check aria-hidden className="kf-install-check-icon" />
    </button>
  )
}

function Chip({ dep }: { dep: Dep }) {
  return dep.href ? (
    <Link href={dep.href} className="kf-install-chip" data-link>
      {dep.name}
    </Link>
  ) : (
    <code className="kf-install-chip">{dep.name}</code>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="kf-install-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

export function FrameworkPicker({ names, value, onChange }: { names: string[]; value: string; onChange: (name: string) => void }) {
  return (
    <SegmentedControl aria-label="Framework" className="max-sm:w-full max-sm:[--segmented-control-item-padding:0.375rem]" value={value} onValueChange={(v) => v && onChange(v as string)}>
      {names.map((name) => (
        <SegmentedControlItem key={name} value={name} aria-label={name} title={name} className="kf-install-framework-item max-sm:flex-1">
          <FrameworkMark name={name} />
          <span className="kf-install-framework-label">{name}</span>
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}

export function EnginePicker({ value, onChange }: { value: Engine; onChange: (engine: Engine) => void }) {
  return (
    <SegmentedControl aria-label="Motion engine" value={value} onValueChange={(v) => v && onChange(v as Engine)} className="kf-install-engine">
      {engines.map((e) => (
        <SegmentedControlItem key={e} value={e}>
          {e}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
}

/* ---- The block ---- */

export function Install({ data, children }: { data: { frameworks: InstallTarget[] }; children?: React.ReactNode }) {
  const names = data.frameworks.map((f) => f.name)
  const [framework, setFramework, frameworkRelay] = useGroup("framework", names, names[0])
  const [pm, setPm, pmRelay] = useGroup<Manager>("package-manager", managers, "npm")
  const [method, setMethod] = React.useState<"cli" | "manual">("cli")
  /* The engine is a shared, remembered choice like the framework: pick Motion once and every component page
     shows its -motion install. A page without a Motion item keeps CSS. */
  const [engine, setEngine, engineRelay] = useGroup<Engine>("engine", engines, "CSS")
  const base = data.frameworks.find((f) => f.name === framework) ?? data.frameworks[0]
  const onMotion = engine === "Motion" && Boolean(base.motion)
  const target: InstallTarget = onMotion && base.motion
    ? { ...base, command: base.motion.command, installs: base.motion.installs, registry: base.motion.registry, files: base.motion.files ?? base.files }
    : base
  const [lead, rest] = split(target.command, pm)
  const command = lead ? `${lead} ${rest}` : rest

  return (
    <div className="kf-install not-prose">
      {frameworkRelay}
      {pmRelay}
      {engineRelay}
      <div className="kf-install-bar">
        {names.length > 1 ? (
          <FrameworkPicker names={names} value={framework} onChange={setFramework} />
        ) : (
          <span />
        )}
        {base.motion ? (
          <EnginePicker value={engine} onChange={setEngine} />
        ) : null}
        <SegmentedControl aria-label="Install method" value={method} onValueChange={(v) => v && setMethod(v as "cli" | "manual")}>
          <SegmentedControlItem value="cli">CLI</SegmentedControlItem>
          <SegmentedControlItem value="manual">Manual</SegmentedControlItem>
        </SegmentedControl>
      </div>

      {method === "cli" ? (
        <div className="kf-install-card" key={`cli-${target.name}-${onMotion ? "motion" : "css"}`}>
          <div className="kf-install-head">
            <SegmentedControl aria-label="Package manager" value={pm} onValueChange={(v) => v && setPm(v as Manager)} className="kf-install-pm">
              {managers.map((m) => (
                <SegmentedControlItem key={m} value={m}>
                  {m}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <CopyButton text={command} />
          </div>
          <div className="kf-install-line">
            <pre>
              <code>
                <span aria-hidden className="kf-install-prompt">
                  $
                </span>
                <Runner text={lead} /> {rest}
              </code>
            </pre>
          </div>
          <dl className="kf-install-facts">
            <Row label="Adds">
              <span className="kf-install-root">{target.root}</span>
              {target.files.map((f) => (
                <code key={f} className="kf-install-chip">
                  {f}
                </code>
              ))}
              {target.fileCount ? <span className="kf-install-root">{target.fileCount} files, one per part</span> : null}
            </Row>
            {target.installs.length > 0 && (
              <Row label="Sets up">
                {target.installs.map((i) => (
                  <span key={i} className="kf-install-chip" data-plain>
                    {i}
                  </span>
                ))}
              </Row>
            )}
            {target.buildsOn.length > 0 && (
              <Row label="Builds on">
                {target.buildsOn.map((d) => (
                  <Chip key={d.name} dep={d} />
                ))}
              </Row>
            )}
            {target.forExamples.length > 0 && (
              <Row label="For examples">
                {target.forExamples.map((d) => (
                  <Chip key={d.name} dep={d} />
                ))}
              </Row>
            )}
          </dl>
        </div>
      ) : target.registry ? (
        <div className="kf-install-card kf-install-manual-note" key={`manual-${target.name}-${onMotion ? "motion" : "css"}`}>
          {target.name === "Web Components" ? (
            <p>
              Copy the files from the <a href={target.registry} className="kf-install-link">component</a>,{" "}
              <a href={new URL(onMotion ? "runtime-motion.json" : "runtime.json", target.registry).href} className="kf-install-link">shared runtime</a>{" "}
              and <a href={new URL("styles.json", target.registry).href} className="kf-install-link">stylesheet</a> into{" "}
              <code>{target.root}</code>, keeping each file’s path. Follow the{" "}
              <Link href="/docs/installation/web" className="kf-install-link">Web Components guide</Link> to load them in HTML.
            </p>
          ) : (
            <p>
              Every file the CLI adds is listed, with its full source, in the registry item{" "}
              <a href={target.registry} className="kf-install-link">
                {target.registry.replace("https://", "")}
              </a>
              . Copy them into <code>{target.root}</code>
              {target.guide ? (
                <>
                  , then follow{" "}
                  <Link href={target.guide.href} className="kf-install-link">
                    {target.guide.label}
                  </Link>
                </>
              ) : null}
              .
            </p>
          )}
        </div>
      ) : null}
      {/* Mounted only when open, like a closed tab panel: the steps carry every source file, and rendering them
          hidden would put all of it in the page's HTML a second time (see scripts/check-page-weight.mjs). */}
      {method === "manual" && !target.registry ? <div className="kf-install-manual">{children}</div> : null}
      {onMotion && method === "cli" ? (
        <p className="kf-install-engine-note">
          The same component, run by Motion (motion.dev). It installs at the same paths as the CSS one, so switching is a
          reinstall. <Link href="/docs/motion-engine" className="kf-install-link">CSS or Motion</Link>
        </p>
      ) : null}
    </div>
  )
}
