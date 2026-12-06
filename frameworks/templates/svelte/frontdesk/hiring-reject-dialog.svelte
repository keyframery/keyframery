<script lang="ts">
  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"

  import type { Candidate } from "./data"
  import { useT } from "./i18n"
  import { fill } from "./team-strings"

  let { candidate, reject, close }: { candidate: Candidate; reject: (candidate: Candidate) => boolean; close: () => void } = $props()
  const t = useT()
  let open = $state(true)
</script>

<AlertDialog bind:open onOpenChangeComplete={(next) => { if (!next) close() }}>
  <AlertDialogBackdrop />
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>{fill(t("Reject {name}?"), { name: candidate.name })}</AlertDialogTitle>
      <AlertDialogDescription>{t("The candidate leaves the active pipeline. Their application and notes stay on file, and you can move them back later.")}</AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
      <Button variant="destructive" data-agent-confirm={`Rejects ${candidate.name}'s application`}
        onclick={() => { if (reject(candidate)) open = false }}>{t("Reject candidate")}</Button>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
