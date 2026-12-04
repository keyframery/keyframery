"use client"

import { useShortcut } from "@ui-sdk/react/shortcuts"
import { ArrowRight, Check, Ellipsis, X } from "lucide-react"
import * as React from "react"
import { createPortal } from "react-dom"

import {
  AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent, DrawerGrip, DrawerTitle } from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItemIndicator, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/ui/menu"
import { ToastRegion } from "@/components/ui/toast"
import { cn } from "@/lib/utils"

import { askPermissionModes, type AskPermissionMode } from "./agent"
import { useAsk } from "./ask"
import { ASK_MAX_MESSAGE_LENGTH } from "./ask-contract"
import { AskDecision, AskRunControls, useAskPointer } from "./ask-pointer"
import { toaster } from "./store"

const mobileQuery = "(max-width: 768px)"
const panelId = "backroom-ask-panel"

function subscribeMobile(listener: () => void) {
  const media = window.matchMedia(mobileQuery)
  media.addEventListener("change", listener)
  return () => media.removeEventListener("change", listener)
}

const useMobile = () => React.useSyncExternalStore(subscribeMobile, () => window.matchMedia(mobileQuery).matches, () => false)

export function BackroomToasts() {
  const { open, undoWarning } = useAsk()
  const mobile = useMobile()
  const aboveUndo = mobile && !!undoWarning
  const [sheetHeight, setSheetHeight] = React.useState(0)

  React.useLayoutEffect(() => {
    if (!open || !mobile) return
    const selector = "[data-ask-toast-edge]"
    let surfaces: HTMLElement[] = []
    const measure = () => setSheetHeight(Math.max(0, ...surfaces.map((surface) => surface.offsetHeight)))
    const sizes = new ResizeObserver(measure)
    const refresh = () => {
      const next = Array.from(document.querySelectorAll<HTMLElement>(selector))
      if (next.length === surfaces.length && next.every((node, index) => node === surfaces[index])) return
      sizes.disconnect()
      surfaces = next
      surfaces.forEach((surface) => sizes.observe(surface))
      measure()
    }
    const mounts = new MutationObserver(refresh)
    mounts.observe(document.body, { childList: true, subtree: true })
    refresh()
    return () => {
      mounts.disconnect()
      sizes.disconnect()
      setSheetHeight(0)
    }
  }, [open, mobile])

  return (
    <ToastRegion
      toaster={toaster}
      side={aboveUndo ? "top" : "bottom"}
      data-backroom-toasts=""
      className={cn(
        open && !mobile && "right-[calc(min(360px,42vw)+24px)]! rtl:right-auto! rtl:left-[calc(min(360px,42vw)+24px)]!",
        open && mobile && !aboveUndo && "bottom-[calc(var(--ask-toast-offset)+var(--keyboard-inset,0px))]!",
      )}
      style={open && mobile ? { "--ask-toast-offset": `${sheetHeight + (sheetHeight ? 12 : 16)}px` } as React.CSSProperties : undefined}
    />
  )
}

export function AskTrigger() {
  const ask = useAsk()
  if (!ask.enabled) return null
  return (
    <Button
      data-agent-hidden=""
      data-ask-trigger=""
      type="button"
      variant="ghost"
      aria-keyshortcuts="Meta+J Control+J"
      aria-expanded={ask.open}
      aria-controls={ask.open ? panelId : undefined}
      onClick={() => ask.show()}
      className="border border-border bg-none px-2.5 aria-expanded:bg-muted"
    >
      Ask
    </Button>
  )
}

export function AskPanel({ floating = false }: { floating?: boolean }) {
  const ask = useAsk()
  const pointer = useAskPointer()
  const mobile = useMobile()
  const [draft, setDraft] = React.useState("")

  React.useEffect(() => {
    if (ask.draftSuggestion) setDraft(ask.draftSuggestion)
  }, [ask.draftSuggestion])

  const close = () => {
    if (ask.working || pointer.request) return
    ask.close()
    document.querySelector<HTMLElement>("[data-ask-trigger]")?.focus({ preventScroll: true })
  }
  useShortcut(ask.enabled ? "mod+j" : null, () => ask.show(), { description: "Ask Backroom" })
  useShortcut(ask.open && !mobile && !ask.working && !pointer.request ? "escape" : null, close, { allowInInput: true })
  if (!ask.open) return null

  const decision = pointer.request && !pointer.scope ? <AskDecision key={pointer.request.id} request={pointer.request} /> : null
  const status = ask.working && !pointer.scope && !pointer.request ? (
    <div data-ask-working="" className="flex min-w-0 items-center justify-between gap-2 text-[12px] leading-5 text-muted-foreground">
      <p role="status" className="min-w-0 truncate" title={pointer.message || "Working…"}>{pointer.message || "Working…"}</p>
      <AskRunControls includeStop={mobile} />
    </div>
  ) : null

  const content = (
    <AskThread draft={draft} setDraft={setDraft} close={close} current={decision ?? status} mobile={mobile} />
  )
  return (
    <>
      {mobile ? (
        <>
          <Drawer
            open={!ask.working || !!decision}
            onOpenChange={(open) => { if (!open) close() }}
            side="bottom"
            modal={false}
            closeOnOutsidePress={false}
            dismissible={!ask.working && !pointer.request}
          >
            <DrawerContent
              id={panelId}
              initialFocus={decision ? '[data-action="deny"]' : "content"}
              finalFocus="none"
              data-agent-hidden=""
              data-ask-panel=""
              data-ask-toast-edge=""
              className="data-[side=bottom]:max-h-[min(74dvh,680px)] data-[side=bottom]:pb-[env(safe-area-inset-bottom)] [--drawer-face:var(--background)]"
            >
              <DrawerGrip />
              {decision ? (
                <div className="px-3 pt-1 pb-3">
                  <DrawerTitle className="sr-only">Ask Backroom</DrawerTitle>
                  {decision}
                </div>
              ) : content}
            </DrawerContent>
          </Drawer>
          {status && ask.working && createPortal(
            <div data-agent-hidden="" data-ask-strip="" data-ask-toast-edge="" className="fixed inset-x-0 bottom-0 z-[72] border-t border-border bg-background px-3 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] shadow-md">
              {status}
            </div>, document.body,
          )}
        </>
      ) : (
        <aside
          id={panelId}
          aria-label="Ask Backroom"
          data-agent-hidden=""
          data-ask-panel=""
          className={cn(
            "z-10 flex h-[calc(100dvh-3.5rem)] w-[min(360px,42vw)] min-w-0 shrink-0 flex-col self-start border-s border-border bg-background",
            floating ? "fixed inset-y-0 end-0 h-dvh" : "sticky top-14 group-data-[sidebar-style=inset]/shell:h-[calc(100dvh-4rem)]",
          )}
        >
          {content}
        </aside>
      )}
      {ask.undoWarning && (
        <AlertDialog open onOpenChange={(open) => { if (!open) ask.undoWarning?.cancel() }}>
          <AlertDialogBackdrop />
          <AlertDialogContent data-agent-hidden="">
            <AlertDialogHeader>
              <AlertDialogTitle>Undo this task?</AlertDialogTitle>
              <AlertDialogDescription>This also removes the changes you made since.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogClose>Cancel</AlertDialogClose>
              <AlertDialogClose variant="destructive" onClick={() => ask.undoWarning?.confirm()}>Undo changes</AlertDialogClose>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  )
}

function AskThread({
  draft, setDraft, close, current, mobile,
}: {
  draft: string
  setDraft: (draft: string) => void
  close: () => void
  current: React.ReactNode
  mobile: boolean
}) {
  const ask = useAsk()
  const { request } = useAskPointer()
  const thread = React.useRef<HTMLDivElement>(null)
  const composer = React.useRef<HTMLInputElement>(null)
  const following = React.useRef(true)
  React.useLayoutEffect(() => {
    if (following.current && thread.current) thread.current.scrollTop = thread.current.scrollHeight
  }, [ask.turns, ask.notice, current])
  React.useEffect(() => {
    if (!mobile) composer.current?.focus({ preventScroll: true })
  }, [mobile])

  const send = (text: string) => {
    if (!text.trim() || !ask.canSend) return
    following.current = true
    setDraft("")
    ask.send(text.trim())
  }
  const suggestions = (compact: boolean) => (
    <ul className={compact ? "flex flex-wrap gap-1.5" : "grid gap-1"}>
      {ask.suggestions.slice(0, compact ? 3 : undefined).map(({ id, text }) => (
        <li key={id}>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={!ask.canSend}
            onClick={() => send(text)}
            className={cn(
              "h-auto min-h-8 whitespace-normal bg-none py-1.5 text-start leading-tight",
              compact ? "max-w-full border border-border" : "w-full justify-between gap-3 bg-muted/55 text-[13px] hover:bg-muted",
            )}
          >
            <span className="min-w-0">{text}</span>
            {!compact && <ArrowRight className="text-muted-foreground rtl:rotate-180" aria-hidden />}
          </Button>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3 py-2">
        {mobile ? <DrawerTitle>Ask Backroom</DrawerTitle> : <h2 className="text-[14px] leading-5 font-semibold tracking-tight">Ask Backroom</h2>}
        <div className="flex items-center gap-1">
          <Menu modal={false}>
            <MenuTrigger
              render={<Button type="button" size="icon-sm" variant="ghost" className="bg-none" />}
              aria-label="Ask settings"
              disabled={ask.working || !!request}
            >
              <Ellipsis aria-hidden />
            </MenuTrigger>
            <MenuContent align="end" data-agent-hidden="" className="min-w-48">
              <MenuGroup>
                <MenuGroupLabel>Ask before changes</MenuGroupLabel>
                <MenuRadioGroup<AskPermissionMode> value={ask.permissionMode} onValueChange={ask.setPermissionMode}>
                  {(Object.keys(askPermissionModes) as AskPermissionMode[]).map((mode) => (
                    <MenuRadioItem closeOnSelect key={mode} value={mode} label={askPermissionModes[mode]}>
                      <span>{askPermissionModes[mode]}</span>
                      <MenuItemIndicator className="ms-auto" />
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuGroup>
            </MenuContent>
          </Menu>
          <Button type="button" size="icon-sm" variant="ghost" aria-label="Close Ask Backroom" onClick={close} disabled={ask.working || !!request} className="bg-none">
            <X aria-hidden />
          </Button>
        </div>
      </header>
      <div
        ref={thread}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3 text-[13px] leading-5"
        onScroll={(event) => {
          const { scrollTop, scrollHeight, clientHeight } = event.currentTarget
          following.current = scrollHeight - scrollTop - clientHeight < 48
        }}
      >
        {ask.turns.length ? (
          <ol className="space-y-4">
            {ask.turns.map((turn, index) => (
              <li data-ask-turn="" key={turn.id} className="space-y-2">
                <p className="ms-auto w-fit max-w-[90%] rounded-[10px] bg-muted px-2.5 py-1.5 whitespace-pre-wrap wrap-anywhere">{turn.request}</p>
                {index === ask.turns.length - 1 && current}
                {!!turn.changes.length && (
                  <ul aria-label="Completed changes" className="space-y-0.5 border-s border-border ps-2.5">
                    {turn.changes.map((change, changeIndex) => (
                      <li key={changeIndex} className="flex min-w-0 items-start gap-2 text-muted-foreground">
                        <Check className="mt-[3px] size-3.5 shrink-0 text-foreground" aria-hidden />
                        <span className="min-w-0 wrap-anywhere">{change}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {turn.answer && <p data-ask-answer="" className="whitespace-pre-wrap wrap-anywhere">{turn.answer}</p>}
                {turn.undone ? <p className="text-[12px] text-muted-foreground">Undone</p> : turn.undoLabel && (
                  <Button type="button" size="sm" variant="ghost" onClick={() => ask.undo(turn.id)} className="border border-border bg-none">
                    {turn.undoLabel}
                  </Button>
                )}
                {turn.refused && index === ask.turns.length - 1 && suggestions(true)}
              </li>
            ))}
          </ol>
        ) : (
          <div className="space-y-3">
            <p className="text-muted-foreground">Ask Backroom to find or change things in this shop.</p>
            {suggestions(false)}
            {current}
          </div>
        )}
        {ask.notice && (
          <div className="mt-3 space-y-2 border-t border-border pt-3">
            <p role="status" className="text-muted-foreground">{ask.notice}</p>
            {ask.playExample && (
              <Button type="button" size="sm" variant="ghost" onClick={() => ask.playExample?.()} disabled={ask.working} className="border border-border bg-none">
                Watch a recorded example
              </Button>
            )}
          </div>
        )}
      </div>
      <div className="shrink-0 space-y-2 border-t border-border p-3">
        {ask.challenge}
        {ask.remainingTries !== undefined && ask.remainingTries <= 3 && (
          <p className="text-[12px] text-muted-foreground">
            {ask.remainingTries} {ask.remainingTries === 1 ? "try" : "tries"} left today
          </p>
        )}
        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            if (ask.working) ask.stop()
            else send(draft)
          }}
        >
          <Input
            ref={composer}
            value={draft}
            onValueChange={setDraft}
            aria-label="Ask about this shop"
            placeholder="Ask about this shop…"
            maxLength={ASK_MAX_MESSAGE_LENGTH}
            disabled={!ask.canSend}
            className="min-w-0 flex-1 text-[16px] min-[769px]:text-[13px]"
          />
          <Button variant={ask.working ? "default" : "primary"} type="submit" disabled={!ask.working && (!ask.canSend || !draft.trim())}>
            {ask.working ? "Stop" : "Send"}
          </Button>
        </form>
      </div>
    </div>
  )
}
