/** Shared navigation, search and table controls for the Solid admin templates.
 * Hash URLs work on a static host. Set basePath when the server serves app routes.
 */
import { createMemo, createSignal, For, onSettled } from "solid-js"
import { Ask } from "./ask"
import type { JSX } from "@solidjs/web"
import { Button } from "@/components/keyframery/button"
import { NativeSelect, NativeSelectOption } from "@/components/keyframery/native-select"
import { Input } from "@/components/keyframery/input"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from "@/components/keyframery/dialog"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"

export type Link = { label: string; to: string; hint?: string }
export type Navigation = { label: string; links: Link[] }[]

export function createRouter(basePath?: string) {
  const base = basePath?.replace(/\/$/, "")
  const read = () => {
    if (typeof location === "undefined") return "/"
    return (base === undefined ? location.hash.slice(1) : location.pathname.slice(base.length)).split("?")[0] || "/"
  }
  const [path, setPath] = createSignal(read())
  const href = (to: string) => (base ?? "#") + to
  const go = (to: string) => {
    if (base === undefined) location.hash = to
    else history.pushState(null, "", href(to))
    setPath(read())
    window.scrollTo(0, 0)
  }
  onSettled(() => {
    const sync = () => setPath(read())
    window.addEventListener("hashchange", sync)
    window.addEventListener("popstate", sync)
    return () => {
      window.removeEventListener("hashchange", sync)
      window.removeEventListener("popstate", sync)
    }
  })
  return { path, href, go }
}
export type Router = ReturnType<typeof createRouter>

export function Shell(props: {
  template: "frontdesk" | "backroom"; askEndpoint?: string | null
  router: Router; workspace: string; user: string; nav: Navigation
  search: () => Link[]; children: JSX.Element; appearance?: JSX.Element
}) {
  let content!: HTMLDivElement
  const { path, go, href } = props.router
  const [open, setOpen] = createSignal(false)
  const [query, setQuery] = createSignal("")
  const [collapsed, setCollapsed] = createSignal(false)
  const [dark, setDark] = createSignal(typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches)
  const [compact, setCompact] = createSignal(false)
  const [rtl, setRtl] = createSignal(false)
  const [speed, setSpeed] = createSignal("1")
  const pages = createMemo(() => props.nav.flatMap(group => group.links))
  const current = () => pages().find(link => link.to === path()) ?? pages().find(link => link.to !== "/" && path().startsWith(link.to + "/"))
  const results = createMemo(() => {
    const find = query().toLowerCase().trim()
    return (find ? [...pages(), ...props.search()] : pages())
      .filter(item => (item.label + " " + (item.hint ?? "")).toLowerCase().includes(find)).slice(0, 16)
  })
  const visit = (to: string) => {
    setOpen(false)
    setQuery("")
    go(to)
  }
  onSettled(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen(value => !value)
      }
    }
    window.addEventListener("keydown", shortcut)
    return () => window.removeEventListener("keydown", shortcut)
  })
  const nav = () => <nav aria-label="Workspace" class="space-y-5">
    <For each={props.nav}>{group => <section>
      <h2 class="mb-1 px-2 text-xs text-muted-foreground">{group.label}</h2>
      <For each={group.links}>{link => <a href={href(link.to)} aria-current={current()?.to === link.to ? "page" : undefined}
        class="flex min-h-8 items-center justify-between gap-2 rounded-md px-2 text-[13px] font-medium hover:bg-muted aria-[current=page]:bg-background aria-[current=page]:shadow-sm"
        onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          visit(link.to)
        }}>{link.label}<span class="text-xs text-muted-foreground">{link.hint}</span></a>}</For>
    </section>}</For>
  </nav>
  return <div dir={rtl() ? "rtl" : "ltr"} class={(dark() ? "dark " : "") + "min-h-screen bg-muted/40 text-sm text-foreground md:flex"}
    style={{ "--kf-speed": speed(), "--row-pad": compact() ? "6px" : "12px" }}>
    {!collapsed() && <aside class="sticky top-0 hidden h-screen w-56 shrink-0 flex-col gap-6 overflow-y-auto p-3 md:flex print:hidden">
      <a href={href("/")} class="flex items-center gap-2 p-2 font-semibold">
        <span class="grid size-7 place-content-center rounded-lg bg-foreground text-background">{props.workspace[0]}</span>{props.workspace}
      </a>
      {nav()}
      <div class="mt-auto border-t border-border p-2 text-xs">{props.user}</div>
    </aside>}
    <main class="min-w-0 flex-1 bg-background md:m-2 md:rounded-xl md:border border-border md:shadow-xs">
      <header class="flex h-14 items-center gap-1 border-b border-border px-2 sm:gap-3 sm:px-4 print:hidden">
        <Button variant="ghost" aria-label="Toggle sidebar" class="hidden md:inline-flex" onClick={() => setCollapsed(v => !v)}>☰</Button>
        <Button variant="ghost" aria-label="Open menu" class="md:hidden" onClick={() => setOpen(true)}>☰</Button>
        <span class="truncate font-medium max-[360px]:hidden">{current()?.label ?? props.workspace}</span>
        <div class="ms-auto flex items-center gap-1">
          {props.askEndpoint && <Ask template={props.template} endpoint={props.askEndpoint} content={() => content} />}
          <Button variant="ghost" onClick={() => setOpen(true)}>Search <kbd class="hidden text-muted-foreground sm:inline">⌘K</kbd></Button>
          <Button variant="ghost" aria-label="Notifications" onClick={() => go("/notifications")}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M5 10a7 7 0 0 1 14 0c0 4 2 6 2 7H3c0-1 2-3 2-7M10 20q2 3 4 0"/></svg>
          </Button>
          <Button variant="ghost" aria-label="Toggle theme" onClick={() => setDark(v => !v)}>{dark() ? "☀" : "☾"}</Button>
        </div>
      </header>
      <div ref={el => { content = el }} class="mx-auto max-w-[1480px] space-y-6 p-4 sm:p-6 lg:p-8">
        {path() === "/settings/appearance" ? <>
          <Heading title="Appearance" />
          <Panel title="Display">
            <div class="flex flex-wrap gap-2">
              <Button onClick={() => setDark(v => !v)}>{dark() ? "Light mode" : "Dark mode"}</Button>
              <Button onClick={() => setCompact(v => !v)}>{compact() ? "Comfortable rows" : "Compact rows"}</Button>
              <Button onClick={() => setRtl(v => !v)}>{rtl() ? "Left to right" : "Right to left"}</Button>
              <SegmentedControl aria-label="Motion speed" value={speed()} onValueChange={v => v && setSpeed(String(v))}>
                {["0.6", "1", "1.35"].map((v, i) => <SegmentedControlItem value={v}>{["Fast", "Normal", "Slow"][i]}</SegmentedControlItem>)}
              </SegmentedControl>
            </div>
          </Panel>
          {props.appearance}
        </> : props.children}
      </div>
    </main>
    <Dialog open={open()} onOpenChange={setOpen}>
      <DialogBackdrop />
      <DialogContent class="max-h-[85dvh] overflow-y-auto">
        <div class="flex items-center justify-between"><DialogTitle>Search pages and records</DialogTitle><DialogClose>Close</DialogClose></div>
        <Input aria-label="Search pages and records" placeholder="Search…" value={query()} onInput={event => setQuery(event.currentTarget.value)}
          onKeyDown={event => { if (event.key === "Enter" && results()[0]) visit(results()[0].to) }} />
        <div class="max-h-[52dvh] overflow-auto">
          {query() ? <For each={results()} fallback={<p>No matches</p>}>{item =>
            <Button variant="ghost" class="w-full justify-start" onClick={() => visit(item.to)}>{item.label}</Button>}</For> : nav()}
        </div>
      </DialogContent>
    </Dialog>
  </div>
}

export function Heading(props: { title: string; children?: JSX.Element }) {
  return <div class="flex flex-wrap items-center justify-between gap-3">
    <h1 class="text-2xl font-semibold tracking-tight">{props.title}</h1>
    <div class="flex flex-wrap items-center gap-2">{props.children}</div>
  </div>
}

export function Panel(props: { title?: string; children: JSX.Element }) {
  return <section class="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
    {props.title && <h2 class="font-semibold">{props.title}</h2>}
    {props.children}
  </section>
}

export function Numbers(props: { items: [string, string | number][] }) {
  return <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
    {props.items.map(([label, value]) => <Panel>
      <p class="text-[13px] text-muted-foreground">{label}</p>
      <p class="text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">{value}</p>
    </Panel>)}
  </div>
}

export function Trend(props: { title: string; values: number[]; format: (value: number) => string; labels: string[] }) {
  const [index, setIndex] = createSignal<number | null>(null)
  const max = () => Math.max(1, ...props.values)
  return <Panel title={props.title}>
    <p class="min-h-5 text-xs text-muted-foreground" aria-live="polite">{index() != null && props.values[index()!] != null
      ? props.labels[index()!] + " · " + props.format(props.values[index()!]) : props.labels[0] + " – " + props.labels.at(-1)}</p>
    <div class="flex h-48 items-end gap-1 border-b border-border" onPointerLeave={() => setIndex(null)}>
      {props.values.map((value, i) => <button type="button" aria-label={props.labels[i] + " " + props.format(value)}
        onFocus={() => setIndex(i)} onPointerEnter={() => setIndex(i)} onClick={() => setIndex(i)}
        style={{ height: Math.max(1, 100 * value / max()) + "%" }}
        class="min-w-0 flex-1 rounded-t-sm bg-primary/70 transition-colors duration-150 hover:bg-primary focus-visible:bg-primary" />)}
    </div>
  </Panel>
}

export type Row = { cells: (string | number)[]; to?: string; control?: JSX.Element }
export function Grid(props: { columns: string[]; rows: Row[]; go: Router["go"]; label: string; limit?: number }) {
  const [query, setQuery] = createSignal("")
  const [sort, setSort] = createSignal({ column: -1, direction: 1 })
  const [page, setPage] = createSignal(0)
  const size = () => props.limit ?? 15
  const filtered = createMemo(() => {
    const rows = props.rows.filter(row => row.cells.join(" ").toLowerCase().includes(query().toLowerCase()))
    const { column, direction } = sort()
    if (column >= 0) rows.sort((a, b) => direction * String(a.cells[column]).localeCompare(String(b.cells[column]), "en", { numeric: true }))
    return rows
  })
  const last = () => Math.max(0, Math.ceil(filtered().length / size()) - 1)
  const start = () => Math.min(page(), last()) * size()
  return <Panel title={props.label}>
    {!props.limit && <Input aria-label={"Filter " + props.label} class="max-w-xs" placeholder="Filter…" value={query()}
      onInput={event => { setQuery(event.currentTarget.value); setPage(0) }} />}
    <div class="overflow-auto">
      <table class="w-full text-start text-[13px] tabular-nums max-sm:block">
        <thead class="max-sm:sr-only"><tr>{props.columns.map((name, column) => <th class="text-start font-medium text-muted-foreground">
          <button class="whitespace-nowrap py-2 pe-4" onClick={() => setSort(s => ({ column, direction: s.column === column ? -s.direction : 1 }))}>
            {name}{sort().column === column ? (sort().direction === 1 ? " ↑" : " ↓") : ""}
          </button>
        </th>)}</tr></thead>
        <tbody class="max-sm:block"><For each={filtered().slice(start(), start() + size())}>{row => <tr class="border-t border-border hover:bg-muted/40 max-sm:grid max-sm:gap-1.5 max-sm:py-3">
          {row.cells.map((cell, i) => <td class="max-sm:flex max-sm:justify-between max-sm:gap-3 max-sm:text-end max-sm:[overflow-wrap:anywhere] sm:whitespace-nowrap sm:py-[var(--row-pad)] sm:pe-4">
            <span aria-hidden="true" class="shrink-0 text-muted-foreground sm:hidden">{props.columns[i]}</span>
            {i === 0 && row.to ? <button class="text-end font-medium hover:underline sm:text-start" onClick={() => props.go(row.to!)}>{cell}</button> : cell}
          </td>)}
          {row.control && <td>{row.control}</td>}
        </tr>}</For></tbody>
      </table>
      {!filtered().length && <p class="p-6 text-center text-muted-foreground">No matching records</p>}
    </div>
    {!props.limit && <div class="flex items-center gap-2 text-xs text-muted-foreground">
      <span class="me-auto">{filtered().length} records</span>
      <Button disabled={start() === 0} onClick={() => setPage(start() / size() - 1)}>Previous</Button>
      <Button disabled={page() >= last()} onClick={() => setPage(page() + 1)}>Next</Button>
    </div>}
  </Panel>
}

export function Form(props: { submit: (fields: FormData) => void; children: JSX.Element; label?: string }) {
  return <form class="grid max-w-xl gap-4" onSubmit={event => {
    event.preventDefault()
    props.submit(new FormData(event.currentTarget))
  }}>
    {props.children}
    <div><Button type="submit" variant="primary">{props.label ?? "Save changes"}</Button></div>
  </form>
}

export function Field(props: { label: string; name: string; value?: string | number; type?: "number" | "email" | "text" | "password" | "date"; min?: number; max?: number }) {
  return <label class="grid gap-1.5 text-[13px] font-medium">{props.label}
    <Input name={props.name} defaultValue={String(props.value ?? "")} type={props.type ?? "text"} required min={props.min} max={props.max} />
  </label>
}
export const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim()

export function Choices(props: { label: string; name: string; options: [string, string][]; value?: string }) {
  return <label class="grid gap-1.5 text-[13px] font-medium">{props.label}
    <NativeSelect name={props.name} defaultValue={props.value ?? props.options[0]?.[0]} wrapperClassName="w-full" required aria-label={props.label}>
      {props.options.map(([value, label]) => <NativeSelectOption value={value}>{label}</NativeSelectOption>)}
    </NativeSelect>
  </label>
}

export function Account(props: { twoStep?: boolean; email: string; password: string; router: Router; signIn: (email: string, name: string) => void }) {
  const [error, setError] = createSignal("")
  const [email, setEmail] = createSignal(props.email)
  const [password, setPassword] = createSignal(props.password)
  const [name, setName] = createSignal("")
  const { path, go } = props.router
  const title = () => ({
    "/sign-up": "Sign up", "/forgot-password": "Forgot password", "/reset-password": "Reset password",
    "/verify": "Two-step code", "/two-step": "Two-step code",
  }[path()] ?? "Sign in")
  const next = (to: string) => { setError(""); go(to) }
  const submit = (fields: FormData) => {
    const person = text(fields, "email")
    const secret = text(fields, "password")
    if (title() === "Two-step code") {
      if (text(fields, "code") !== "246810") return setError("That code didn't match.")
      props.signIn(email(), name())
      next("/")
    } else if (title() === "Forgot password") {
      if (person !== email()) return setError("Use the sample account email.")
      next("/reset-password")
    } else if (title() === "Reset password") {
      setPassword(secret)
      next("/sign-in")
    } else {
      if (title() === "Sign up") {
        setName(text(fields, "name"))
        setEmail(person)
        setPassword(secret)
      } else if (person !== email() || secret !== password()) return setError("Check the sample email and password.")
      if (props.twoStep === false) {
        props.signIn(person, text(fields, "name"))
        next("/")
      } else next("/verify")
    }
  }
  return <main class="grid min-h-screen place-items-center bg-muted/40 p-5 text-sm text-foreground">
    <div class="w-full max-w-sm">
      <Panel title={title()}>
        <Form submit={submit} label={title() === "Two-step code" ? "Verify" : "Continue"}>
          {title() === "Sign up" && <Field label="Name" name="name" />}
          {title() === "Two-step code" ? <Field label="Sample code 246810" name="code" /> : <>
            {title() !== "Reset password" && <Field label="Email" type="email" name="email" value={title() === "Sign up" ? "" : email()} />}
            {title() !== "Forgot password" && <Field label="Password" type="password" name="password" />}
          </>}
          {error() && <p role="alert" class="text-destructive">{error()}</p>}
        </Form>
        <p class="text-xs text-muted-foreground">Sample account only. Use fictional details. Demo password {props.password}.</p>
        <div class="flex flex-wrap gap-3">
          {["/sign-in", "/sign-up", "/forgot-password"].map((to, i) =>
            <button class="text-xs underline" onClick={() => next(to)}>{["Sign in", "Sign up", "Forgot password"][i]}</button>)}
        </div>
      </Panel>
    </div>
  </main>
}
