<script lang="ts">
  /* Confirms a removal in the app and gives the agent bridge the same confirmation text. */
  import {
    AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  } from "$lib/components/keyframery/alert-dialog"

  import { useT } from "./i18n"
  import type { Removal } from "./settings-kit"

  let { removal, onClose, waitForExit = false }: { removal: Removal | null; onClose: () => void; waitForExit?: boolean } = $props()
  const t = useT()
  let closing = $state(false)
  const requested = $derived(!!removal)
  $effect(() => { if (!requested) closing = false })
</script>

<AlertDialog open={requested && !closing}
  onOpenChange={(open) => {
    if (open) return
    if (waitForExit) closing = true
    else onClose()
  }}
  onOpenChangeComplete={(open) => {
    if (!open && closing) onClose()
  }}
>
  <AlertDialogBackdrop />
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>{removal?.title}</AlertDialogTitle>
      <AlertDialogDescription>{removal?.description}</AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
      <AlertDialogClose variant="destructive" data-agent-confirm={removal?.confirm} onclick={() => removal?.run()}>
        {removal?.label}
      </AlertDialogClose>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
