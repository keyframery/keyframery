<script lang="ts">
  import { untrack } from "svelte"
  import {
    AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  } from "$lib/components/keyframery/alert-dialog"

  import { fill } from "./crm-strings"
  import { useT } from "./i18n"

  let { name, description, onConfirm, onClose }: {
    name: string | null
    description: string
    onConfirm: () => void
    onClose: () => void
  } = $props()
  const t = useT()
  let shown = $state(untrack(() => name) ?? "")
  $effect(() => { if (name !== null) shown = name })
</script>

<AlertDialog open={name !== null} onOpenChange={(open) => { if (!open) onClose() }}>
  <AlertDialogBackdrop />
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>{fill(t("Delete {name}?"), { name: shown })}</AlertDialogTitle>
      <AlertDialogDescription>{description}</AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogClose>{t("Keep")}</AlertDialogClose>
      <AlertDialogClose variant="destructive" data-agent-confirm={`Deletes ${shown}`} onclick={onConfirm}>
        {t("Delete")}
      </AlertDialogClose>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
