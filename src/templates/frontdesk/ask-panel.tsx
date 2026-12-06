"use client"

import { useShortcut } from "@ui-sdk/react/shortcuts"
import { ArrowRight, Check, Ellipsis, MessageSquare, X } from "lucide-react"
import * as React from "react"

import {
  AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItemIndicator, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/ui/menu"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

import { useAsk } from "./ask"
import { askConfig, askPermissionModes, type AskPermissionMode } from "./ask-config"
import { ASK_MAX_MESSAGE_LENGTH } from "./ask-contract"
import { placeAsk } from "./ask-placement"
import { AskDecision, AskRunControls, useAskPointer } from "./ask-pointer"
import { translate, useT } from "./i18n"
import { useStore } from "./store"

const panelId = "frontdesk-ask-panel"
const launcherSize = 44
const panelGap = 8

function subscribeViewport(listener: () => void) {
  const visual = window.visualViewport
  visual?.addEventListener("resize", listener)
  visual?.addEventListener("scroll", listener)
  window.addEventListener("resize", listener)
  return () => {
    visual?.removeEventListener("resize", listener)
    visual?.removeEventListener("scroll", listener)
    window.removeEventListener("resize", listener)
  }
}

function viewportKey() {
  const view = window.visualViewport
  return [view?.offsetLeft ?? 0, view?.offsetTop ?? 0, view?.width ?? window.innerWidth, view?.height ?? window.innerHeight].join(",")
}

export function AskWidget() {
  const ask = useAsk()
  const pointer = useAskPointer()
  const t = useT()
  const rtl = useStore().state.appearance.dir === "rtl"
  const [left, top, width, height] = React.useSyncExternalStore(subscribeViewport, viewportKey, () => "0,0,0,0").split(",").map(Number)
  const [draft, setDraft] = React.useState("")
  const launcher = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    if (ask.draftSuggestion) setDraft(ask.draftSuggestion)
  }, [ask.draftSuggestion])

  function close() {
    ask.close()
    launcher.current?.focus({ preventScroll: true })
  }

  useShortcut(ask.enabled ? "mod+j" : null, () => ask.show(), { description: "Ask Larkspur" })
  useShortcut(ask.open && !ask.undoWarning && !pointer.scope && !pointer.request ? "escape" : null, close, { allowInInput: true })

  if (!ask.enabled) return null
  const viewport = { left, top, width, height }
  const decision = pointer.request && !pointer.scope
  const frame = ask.working || decision ? pointer.frame : null
  const panelWidth = width <= 640 ? Math.min(390, width - 24) : 366
  const panelHeight = Math.min(ask.turns.length ? 432 : 354, height * 0.7, height - launcherSize - 32)
  const extra = launcherSize + panelGap
  const full = ask.open && placeAsk(viewport, frame, rtl, {
    width: panelWidth, height: panelHeight + extra, minWidth: 294, minHeight: 265 + extra,
  })
  const compact = ask.open && !full && placeAsk(viewport, frame, rtl, {
    width: panelWidth, height: (decision ? 172 : 98) + extra, minWidth: 270, minHeight: (decision ? 120 : 94) + extra,
  })
  const status = decision ? t("Approval needed") : ask.working ? t("Working…") : ask.unread ? t("New reply") : ""
  const label = status ? `${t("Ask Larkspur")}, ${status}` : t("Ask Larkspur")
  const launcherWidth = decision ? 168 : ask.unread || ask.working ? 132 : 76
  const fit = full || compact || (width > 24 && height > 24 && placeAsk(viewport, frame, rtl, {
    width: launcherWidth, height: launcherSize, minWidth: launcherWidth, minHeight: launcherSize,
  }))
  const showPanel = !!(full || compact)
  const stopOnly = ask.open && !showPanel && ask.working
  const current = decision ? <AskDecision key={pointer.request!.id} request={pointer.request!} closeOnEscape={false} /> :
    ask.working && !pointer.scope ? (
      <div data-ask-working="" className="flex min-w-0 items-center justify-between gap-2 text-[12px] leading-5 text-muted-foreground">
        <p role="status" className="min-w-0 truncate" title={pointer.message || t("Working…")}>{pointer.message || t("Working…")}</p>
        <AskRunControls includeStop={!!compact} />
      </div>
    ) : null

  return (
    <>
      <style href="fd-ask" precedence="default">{styles}</style>
      <div data-agent-hidden="" data-fd-ask="" data-ask-positioned={frame ? "" : undefined}
        className="pointer-events-none fixed z-[65] flex flex-col items-end justify-end gap-2"
        style={fit ? { left: fit.left, top: fit.top, width: fit.width, height: fit.height }
          : width ? { visibility: "hidden" } : { insetInlineEnd: 12, bottom: 12 }}
      >
        {showPanel && (
          <aside id={panelId} aria-label={t("Ask Larkspur")} data-ask-panel="" data-ask-compact={compact ? "" : undefined}
            className="pointer-events-auto flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-[14px] border border-border bg-popover text-popover-foreground shadow-[0_2px_6px_-2px_rgb(0_0_0/.12),0_16px_40px_-12px_rgb(0_0_0/.26)] dark:shadow-[0_16px_40px_-12px_rgb(0_0_0/.72)]">
            <AskThread draft={draft} setDraft={setDraft} current={current} enterFocus={!decision && !compact} compact={!!compact} />
          </aside>
        )}
        <Button
          ref={launcher}
          data-ask-trigger=""
          data-working={ask.working ? "" : undefined}
          data-unread={ask.unread ? "" : undefined}
          data-approval={decision ? "" : undefined}
          aria-label={showPanel ? t("Close Ask") : stopOnly ? t("Stop") : label}
          aria-keyshortcuts="Meta+J Control+J"
          aria-expanded={showPanel}
          aria-controls={showPanel ? panelId : undefined}
          type="button"
          variant={showPanel ? "default" : "primary"}
          onClick={showPanel ? close : stopOnly ? ask.stop : ask.show}
          className={cn("pointer-events-auto h-11 max-w-full shrink-0 gap-2 rounded-[12px] px-3.5", showPanel && "w-11 px-0")}
        >
          {showPanel ? <X aria-hidden /> : ask.working && !decision ? <Spinner aria-hidden className="size-3.5" /> : <MessageSquare aria-hidden />}
          {showPanel ? <span className="sr-only">{t("Close Ask")}</span> : stopOnly ? t("Stop") : status && !ask.unread ? status : t("Ask")}
          {!showPanel && ask.unread && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
        </Button>
        <span role="status" className="sr-only">{!showPanel && (decision || ask.unread || ask.working) ? label : ""}</span>
      </div>
      {ask.undoWarning && (
        <AlertDialog open onOpenChange={(open) => { if (!open) ask.undoWarning?.cancel() }}>
          <AlertDialogBackdrop />
          <AlertDialogContent data-agent-hidden="">
            <AlertDialogHeader>
              <AlertDialogTitle>{t("Undo this task?")}</AlertDialogTitle>
              <AlertDialogDescription>{t("This also removes the changes you made since.")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
              <AlertDialogClose variant="destructive" onClick={() => ask.undoWarning?.confirm()}>{t("Undo changes")}</AlertDialogClose>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  )
}

const styles = `
[data-fd-ask]:not([data-ask-positioned]) { translate: 0 calc(-1 * env(safe-area-inset-bottom, 0px)); }
[data-ask-panel] { transform-origin: right bottom; }
[dir="rtl"] [data-ask-panel] { transform-origin: left bottom; }
@media (prefers-reduced-motion: no-preference) {
  [data-fd-ask]:not([data-ask-positioned]) [data-ask-panel] {
    transition: opacity, transform, filter;
    transition-duration: calc(220ms * var(--kf-speed, 1));
    transition-timing-function: var(--ease-house, ease-out);
    @starting-style { opacity: 0; transform: translateY(4px) scale(.96); filter: blur(4px); }
  }
}
`

function AskThread({
  draft, setDraft, current, enterFocus, compact,
}: {
  draft: string
  setDraft: (draft: string) => void
  current: React.ReactNode
  enterFocus: boolean
  compact: boolean
}) {
  const ask = useAsk()
  const { request } = useAskPointer()
  const t = useT()
  const { language } = useStore().state.appearance
  const thread = React.useRef<HTMLDivElement>(null)
  const composer = React.useRef<HTMLInputElement>(null)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const following = React.useRef(true)
  React.useLayoutEffect(() => {
    if (following.current && thread.current) thread.current.scrollTop = thread.current.scrollHeight
  }, [ask.turns, ask.notice, current])
  React.useEffect(() => {
    if (!enterFocus) return
    const field = composer.current
    const target = window.matchMedia("(max-width: 640px)").matches || !field || field.disabled ? heading.current : field
    target?.focus({ preventScroll: true })
    // Focus belongs to the opening interaction, even when a task finishes in the background.
  }, [])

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
            onClick={() => send(translate(language, text))}
            className={cn(
              "h-auto min-h-8 whitespace-normal bg-none py-1.5 text-start leading-tight",
              compact ? "max-w-full border border-border" : "w-full justify-between gap-3 bg-muted/55 text-[13px] hover:bg-muted",
            )}
          >
            <span className="min-w-0">{translate(language, text)}</span>
            {!compact && <ArrowRight className="text-muted-foreground rtl:rotate-180" aria-hidden />}
          </Button>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {(!compact || !request) && <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-3 py-1.5">
        <h2 ref={heading} tabIndex={-1} className="ms-1 text-[14px] leading-5 font-semibold tracking-tight outline-none">{t("Ask Larkspur")}</h2>
        <div className="flex items-center gap-1">
          <Menu modal={false}>
            <MenuTrigger
              render={<Button type="button" size="icon-sm" variant="ghost" className="bg-none" />}
              aria-label={t("Ask settings")}
              disabled={ask.working || !!request}
            >
              <Ellipsis aria-hidden />
            </MenuTrigger>
            <MenuContent align="end" data-agent-hidden="" className="min-w-48">
              <MenuGroup>
                <MenuGroupLabel>{t("Ask before changes")}</MenuGroupLabel>
                <MenuRadioGroup<AskPermissionMode> value={ask.permissionMode} onValueChange={ask.setPermissionMode}>
                  {askConfig.modes.map((mode) => (
                    <MenuRadioItem closeOnSelect key={mode} value={mode} label={translate(language, askPermissionModes[mode])}>
                      <span>{translate(language, askPermissionModes[mode])}</span>
                      <MenuItemIndicator className="ms-auto" />
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuGroup>
            </MenuContent>
          </Menu>
        </div>
      </header>}
      {compact ? <div className="overflow-y-auto px-3 py-2">{current}</div> : <>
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
                <p className="ms-auto w-fit max-w-[90%] rounded-[10px] bg-muted px-2.5 py-1.5 whitespace-pre-wrap wrap-anywhere" dir="auto">{turn.request}</p>
                {index === ask.turns.length - 1 && current}
                {!!turn.changes.length && (
                  <ul aria-label={t("Completed changes")} className="space-y-0.5 border-s border-border ps-2.5">
                    {turn.changes.map((change, changeIndex) => (
                      <li key={changeIndex} className="flex min-w-0 items-start gap-2 text-muted-foreground">
                        <Check className="mt-[3px] size-3.5 shrink-0 text-foreground" aria-hidden />
                        <span className="min-w-0 wrap-anywhere">{change}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {turn.answer && <p data-ask-answer="" dir="auto" className="whitespace-pre-wrap wrap-anywhere">{turn.answer}</p>}
                {turn.undone ? <p className="text-[12px] text-muted-foreground">{t("Undone")}</p> : turn.undoLabel && (
                  <Button type="button" size="sm" variant="ghost" onClick={() => ask.undo(turn.id)} className="border border-border bg-none">
                    {t("Undo changes")}
                  </Button>
                )}
                {turn.refused && index === ask.turns.length - 1 && suggestions(true)}
              </li>
            ))}
          </ol>
        ) : (
          <div className="space-y-3">
            <p className="text-muted-foreground">{t("Find records or make changes in Larkspur.")}</p>
            {suggestions(false)}
            {current}
          </div>
        )}
        {ask.notice && (
          <div className="mt-3 space-y-2 border-t border-border pt-3">
            <p role="status" className="text-muted-foreground">{ask.notice}</p>
            {ask.fallbackAction && (
              <Button type="button" size="sm" variant="ghost" onClick={ask.fallbackAction.run} disabled={ask.working} className="border border-border bg-none">
                {ask.fallbackAction.label}
              </Button>
            )}
          </div>
        )}
      </div>
      <div className="shrink-0 space-y-2 border-t border-border p-3">
        {ask.accessControls}
        {ask.footer}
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
            aria-label={t("Ask about Larkspur")}
            placeholder={`${t("Ask about Larkspur")}…`}
            maxLength={ASK_MAX_MESSAGE_LENGTH}
            disabled={!ask.canSend}
            className="min-w-0 flex-1 text-[16px] min-[769px]:text-[13px]"
          />
          <Button variant={ask.working ? "default" : "primary"} type="submit" disabled={!ask.working && (!ask.canSend || !draft.trim())}>
            {ask.working ? t("Stop") : t("Send")}
          </Button>
        </form>
      </div>
      </>}
    </div>
  )
}
