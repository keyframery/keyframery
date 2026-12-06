<script lang="ts">
  /* Confirms a removal in the app and gives the agent bridge the same confirmation text. */
  import {
    AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  } from "$lib/components/keyframery/alert-dialog"

  import { useT } from "./i18n"
  import type { Removal } from "./settings-kit"

  let { removal, onClose }: { removal: Removal | null; onClose: () => void } = $props()
  const t = useT()
</script>

<AlertDialog open={!!removal} onOpenChange={(open) => { if (!open) onClose() }}>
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
