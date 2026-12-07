<script lang="ts">
  import { MousePointer2 } from "@lucide/svelte"

  import {
    AgentPointerAnnouncement, AgentPointerCursor, AgentPointerHighlight, AgentPointerOverlay, AgentPointerPanel, agentPointerMotion,
  } from "$lib/components/keyframery/agent-pointer/parts"
  import type { ApprovalRequest } from "$lib/components/keyframery/approval"
  import { cn } from "$lib/utils"

  import { useAsk } from "./ask.svelte"
  import AskDecision from "./ask-decision.svelte"
  import { portal, setAskPointerView, type PointerState } from "./ask-pointer-state.svelte"
  import AskRunControls from "./ask-run-controls.svelte"
  import ScopedMenuApproval from "./ask-scoped-menu-approval.svelte"
  import { useT } from "./i18n"
  import { useStore } from "./store.svelte"

  let { pointer: live }: { pointer: PointerState } = $props()
  const t = useT()
  const ask = useAsk()
  const store = useStore()
  let rtl = $derived(store.state.appearance.dir === "rtl")
  let controls = $derived(!!live.request || ask.working || (live.active && live.phase !== "done") || live.held)

  function visible(element: HTMLElement) {
    return !!element.getClientRects().length && !element.closest('[hidden],[inert],[aria-hidden="true"]')
  }

  /* beta.24 also renders aria-modal divs and pointer-modal menus, outside the native modal lookup. */
  let scope = $state<HTMLElement | null>(null)
  $effect.pre(() => {
    const active = controls
    const request: ApprovalRequest | undefined = live.request
    const nativeLayer = live.layer
    if (!active) {
      scope = null
      return
    }
    const refresh = () => {
      const menu = request?.step.confirm === undefined ? undefined : [...document.querySelectorAll<HTMLElement>("[data-agent-confirm]")].find(
        (element) => element.getAttribute("data-agent-confirm") === request.step.confirm &&
          element.closest('[role="menu"]') && visible(element),
      )?.closest<HTMLElement>('[role="menu"]')
      const modal = [...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"],[role="alertdialog"][aria-modal="true"]')]
        .filter((element) => !element.hasAttribute("data-ask-panel") && visible(element)).at(-1)
      scope = menu ?? (nativeLayer instanceof HTMLElement ? nativeLayer : null) ?? modal ?? null
    }
    refresh()
    const observer = new MutationObserver((records) => {
      if (records.some(({ target }) => target instanceof Element && !target.closest("[data-agent-pointer-chrome]"))) refresh()
    })
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "data-open", "aria-modal", "aria-hidden", "hidden", "inert"] })
    return () => observer.disconnect()
  })
  let menu = $derived(scope?.getAttribute("role") === "menu")

  $effect.pre(() => {
    const { request, message, frame } = live
    setAskPointerView({ request, message, frame, scope })
  })
</script>

{#snippet decision()}
  {#if live.request}{#key live.request.id}<AskDecision request={live.request} />{/key}{/if}
{/snippet}

{#snippet status()}
  <div class="pointer-events-auto flex min-w-0 items-center justify-between gap-2 text-[12px] text-muted-foreground">
    <p class="min-w-0 wrap-anywhere">{live.message || t("Working…")}</p>
    <AskRunControls includeStop held={live.held} />
  </div>
{/snippet}

{#snippet overlay()}
  {#if (live.active && live.frame) || (menu && live.request)}
    <AgentPointerOverlay class={agentPointerMotion.overlay}>
      {#if live.frame}
        <AgentPointerHighlight class={cn(agentPointerMotion.ring, "rounded-lg outline-2 outline-primary")} />
        <AgentPointerCursor class={agentPointerMotion.cursor}>
          <MousePointer2 size={23} fill="var(--primary)" stroke="var(--background)" strokeWidth={1.4} class="drop-shadow-sm" />
          <span class="absolute start-5 top-[15px] whitespace-nowrap rounded-md bg-primary px-2 py-1 text-[11px] leading-none font-semibold text-primary-foreground group-data-flip/pointer:start-auto group-data-flip/pointer:end-2">{t("Ask")}</span>
        </AgentPointerCursor>
      {/if}
      {#if menu && scope && live.request}<ScopedMenuApproval {scope} request={live.request} frame={live.frame} {rtl} />{/if}
    </AgentPointerOverlay>
  {/if}
{/snippet}

{#if scope}
  {#key scope}
    <div class="contents" {@attach portal(scope)}>
      <AgentPointerAnnouncement class="sr-only" />
      {#if controls && !menu}
        <AgentPointerPanel class="mt-3" data-ask-working="">
          {#if live.request}{@render decision()}{:else}{@render status()}{/if}
        </AgentPointerPanel>
      {/if}
      {@render overlay()}
    </div>
  {/key}
{:else}
  <AgentPointerAnnouncement class="sr-only" />
  {@render overlay()}
  {#if !ask.open && !ask.working && !!live.request}
    <AgentPointerPanel class="pointer-events-auto fixed end-3 bottom-3 z-[71] w-[min(344px,calc(100vw-24px))] rounded-[10px] border border-border bg-popover shadow-sm">
      {@render decision()}
    </AgentPointerPanel>
  {/if}
{/if}
