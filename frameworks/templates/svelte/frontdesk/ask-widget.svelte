<script lang="ts">
  import { MessageSquare, X } from "@lucide/svelte"
  import { useShortcut } from "@ui-sdk/svelte/shortcuts"
  import { onMount } from "svelte"

  import {
    AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription,
    AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"
  import { Spinner } from "$lib/components/keyframery/spinner"
  import { cn } from "$lib/utils"

  import { useAsk } from "./ask.svelte"
  import AskDecision from "./ask-decision.svelte"
  import { placeAsk } from "./ask-placement"
  import { useAskPointer } from "./ask-pointer-state.svelte"
  import AskRunControls from "./ask-run-controls.svelte"
  import AskThread from "./ask-thread.svelte"
  import { useT } from "./i18n"
  import { useStore } from "./store.svelte"

  const panelId = "frontdesk-ask-panel"
  const launcherSize = 44
  const panelGap = 8

  const ask = useAsk()
  const pointer = useAskPointer()
  const t = useT()
  const store = useStore()
  let rtl = $derived(store.state.appearance.dir === "rtl")
  let viewport = $state({ left: 0, top: 0, width: 0, height: 0 })
  let draft = $state("")
  let launcher = $state<HTMLElement>()

  onMount(() => {
    const read = () => {
      const view = window.visualViewport
      viewport = {
        left: view?.offsetLeft ?? 0, top: view?.offsetTop ?? 0,
        width: view?.width ?? window.innerWidth, height: view?.height ?? window.innerHeight,
      }
    }
    read()
    const visual = window.visualViewport
    visual?.addEventListener("resize", read)
    visual?.addEventListener("scroll", read)
    window.addEventListener("resize", read)
    return () => {
      visual?.removeEventListener("resize", read)
      visual?.removeEventListener("scroll", read)
      window.removeEventListener("resize", read)
    }
  })

  $effect(() => {
    if (ask.draftSuggestion) draft = ask.draftSuggestion
  })

  function close() {
    ask.close()
    launcher?.querySelector("button")?.focus({ preventScroll: true })
  }

  useShortcut(() => ask.enabled ? "mod+j" : null, () => ask.show(), { description: "Ask Larkspur" })
  useShortcut(() => ask.open && !ask.undoWarning && !pointer.scope && !pointer.request ? "escape" : null, close, { allowInInput: true })

  let width = $derived(viewport.width)
  let height = $derived(viewport.height)
  let decision = $derived(!!pointer.request && !pointer.scope)
  let frame = $derived(ask.working || decision ? pointer.frame : null)
  let panelWidth = $derived(width <= 640 ? Math.min(390, width - 24) : 366)
  let panelHeight = $derived(Math.min(ask.turns.length ? 432 : 354, height * 0.7, height - launcherSize - 32))
  const extra = launcherSize + panelGap
  let full = $derived(ask.open && placeAsk(viewport, frame, rtl, {
    width: panelWidth, height: panelHeight + extra, minWidth: 294, minHeight: 265 + extra,
  }))
  let compact = $derived(ask.open && !full && placeAsk(viewport, frame, rtl, {
    width: panelWidth, height: (decision ? 172 : 98) + extra, minWidth: 270, minHeight: (decision ? 120 : 94) + extra,
  }))
  let status = $derived(decision ? t("Approval needed") : ask.working ? t("Working…") : ask.unread ? t("New reply") : "")
  let label = $derived(status ? `${t("Ask Larkspur")}, ${status}` : t("Ask Larkspur"))
  let launcherWidth = $derived(decision ? 168 : ask.unread || ask.working ? 132 : 76)
  let fit = $derived(full || compact || (width > 24 && height > 24 && placeAsk(viewport, frame, rtl, {
    width: launcherWidth, height: launcherSize, minWidth: launcherWidth, minHeight: launcherSize,
  })))
  let showPanel = $derived(!!(full || compact))
  let stopOnly = $derived(ask.open && !showPanel && ask.working)
  let position = $derived(fit ? `left:${fit.left}px;top:${fit.top}px;width:${fit.width}px;height:${fit.height}px`
    : width ? "visibility:hidden" : "inset-inline-end:12px;bottom:12px")
</script>

{#snippet current()}
  {#if decision && pointer.request}
    {#key pointer.request.id}<AskDecision request={pointer.request} closeOnEscape={false} />{/key}
  {:else if ask.working && !pointer.scope}
    <div data-ask-working="" class="flex min-w-0 items-center justify-between gap-2 text-[12px] leading-5 text-muted-foreground">
      <p role="status" class="min-w-0 truncate" title={pointer.message || t("Working…")}>{pointer.message || t("Working…")}</p>
      <AskRunControls includeStop={!!compact} />
    </div>
  {/if}
{/snippet}

{#if ask.enabled}
  <div data-agent-hidden="" data-fd-ask="" data-ask-positioned={frame ? "" : undefined}
    class="pointer-events-none fixed z-[65] flex flex-col items-end justify-end gap-2"
    style={position}
  >
    {#if showPanel}
      <aside id={panelId} aria-label={t("Ask Larkspur")} data-ask-panel="" data-ask-compact={compact ? "" : undefined}
        class="pointer-events-auto flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-[14px] border border-border bg-popover text-popover-foreground shadow-[0_2px_6px_-2px_rgb(0_0_0/.12),0_16px_40px_-12px_rgb(0_0_0/.26)] dark:shadow-[0_16px_40px_-12px_rgb(0_0_0/.72)]">
        <AskThread bind:draft {current} enterFocus={!decision && !compact} compact={!!compact} />
      </aside>
    {/if}
    <span bind:this={launcher} class="contents">
      <Button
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
        onclick={showPanel ? close : stopOnly ? ask.stop : ask.show}
        class={cn("pointer-events-auto h-11 max-w-full shrink-0 gap-2 rounded-[12px] px-3.5", showPanel && "w-11 px-0")}
      >
        {#if showPanel}<X aria-hidden="true" />{:else if ask.working && !decision}<Spinner aria-hidden="true" class="size-3.5" />{:else}<MessageSquare aria-hidden="true" />{/if}
        {#if showPanel}<span class="sr-only">{t("Close Ask")}</span>{:else if stopOnly}{t("Stop")}{:else if status && !ask.unread}{status}{:else}{t("Ask")}{/if}
        {#if !showPanel && ask.unread}<span aria-hidden="true" class="size-1.5 rounded-full bg-current"></span>{/if}
      </Button>
    </span>
    <span role="status" class="sr-only">{!showPanel && (decision || ask.unread || ask.working) ? label : ""}</span>
  </div>
  {#if ask.undoWarning}
    <AlertDialog open onOpenChange={(open) => { if (!open) ask.undoWarning?.cancel() }}>
      <AlertDialogBackdrop />
      <AlertDialogContent data-agent-hidden="">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("Undo this task?")}</AlertDialogTitle>
          <AlertDialogDescription>{t("This also removes the changes you made since.")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
          <AlertDialogClose variant="destructive" onclick={() => ask.undoWarning?.confirm()}>{t("Undo changes")}</AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  {/if}
{/if}

<style>
  :global {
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
  }
</style>
