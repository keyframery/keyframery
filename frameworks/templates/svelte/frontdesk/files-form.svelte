<script lang="ts">
  import type { Snippet } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"

  import { useT } from "./i18n"

  let { title, description, verb, onClose, onSave, children, disabled, pending, confirm }: {
    title: string; description: string; verb: string; onClose: () => void; onSave: () => void
    children: Snippet; disabled?: boolean; pending?: boolean; confirm?: string
  } = $props()
  const t = useT()
</script>

<Dialog open onOpenChange={(open) => { if (!open && !pending) onClose() }}>
  <DialogBackdrop />
  <DialogContent class="max-h-[calc(100dvh-2rem)] overflow-y-auto">
    <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription class="wrap-break-word">{description}</DialogDescription></DialogHeader>
    <form onsubmit={(event) => { event.preventDefault(); if (!disabled && !pending) onSave() }} class="grid min-w-0 gap-4">
      {@render children()}
      <DialogFooter>
        <DialogClose disabled={pending}>{t("Cancel")}</DialogClose>
        <Button type="submit" variant="primary" disabled={disabled || pending} data-agent-confirm={confirm}>{verb}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
