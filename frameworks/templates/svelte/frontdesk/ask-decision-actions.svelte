<script lang="ts">
  import type { Attachment } from "svelte/attachments"

  import { parts, useApproval } from "$lib/components/keyframery/approval/parts"
  import { Button } from "$lib/components/keyframery/button"

  import AskRunControls from "./ask-run-controls.svelte"
  import { useT } from "./i18n"

  let { label, destructive, onEscape, approveAll }: {
    label: string; destructive: boolean; onEscape?: () => void; approveAll?: () => void
  } = $props()
  const { api } = useApproval()
  const t = useT()

  const keepFocus: Attachment<HTMLElement> = (actions) => {
    const button = actions.querySelector<HTMLButtonElement>('[data-action="deny"]')
    if (!button) return
    const doc = button.ownerDocument
    const previous = doc.activeElement
    const focus = () => button.focus({ preventScroll: !button.closest('[aria-modal="true"],[data-ask-compact]') })
    focus()
    const frame = doc.defaultView?.requestAnimationFrame(() => {
      if (!actions.contains(doc.activeElement)) focus()
    })
    // The approval may be inside a menu. Leave the key on its button, not the menu's roving focus.
    const ownKeys = (event: KeyboardEvent) => { if (event.key !== "Escape") event.stopPropagation() }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !onEscape) return
      event.preventDefault()
      event.stopImmediatePropagation()
      onEscape()
    }
    actions.addEventListener("keydown", ownKeys)
    doc.defaultView?.addEventListener("keydown", escape, true)
    return () => {
      if (frame !== undefined) doc.defaultView?.cancelAnimationFrame(frame)
      actions.removeEventListener("keydown", ownKeys)
      doc.defaultView?.removeEventListener("keydown", escape, true)
      if ((actions.contains(doc.activeElement) || doc.activeElement === doc.body) && previous instanceof HTMLElement && previous.isConnected) {
        previous.focus({ preventScroll: true })
      }
    }
  }
</script>

<parts.Actions {@attach keepFocus} class="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-border bg-muted/35 px-2.5 py-2">
  <AskRunControls />
  <div class="ms-auto flex items-center gap-1.5">
    <Button type="button" size="sm" data-action="deny" onclick={(event) => api.pressDeny(event)}>{t("Decline")}</Button>
    <Button type="button" size="sm" variant={destructive ? "destructive" : "primary"} data-action="approve" onclick={(event) => api.approve(event)}>
      {label}
    </Button>
  </div>
  {#if approveAll}
    <div class="flex basis-full justify-end">
      <Button type="button" size="sm" variant="ghost" onclick={approveAll} class="text-muted-foreground hover:text-foreground">
        {t("Approve all for this task")}
      </Button>
    </div>
  {/if}
</parts.Actions>
