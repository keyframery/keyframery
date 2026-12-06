<script lang="ts">
  import { untrack } from "svelte"
  import {
    AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription,
    AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  } from "$lib/components/keyframery/alert-dialog"

  import type { Post } from "./data"
  import { useT } from "./i18n"
  import { toaster, useStore } from "./store.svelte"
  import { fill } from "./team-strings"

  let { post, close }: { post: Post; close: () => void } = $props()
  const { actions } = useStore()
  const t = useT()
  const subject = untrack(() => post)
  const live = subject.status === "published"
  let open = $state(true)

  function unpublish() {
    try {
      actions.unpublishPost(subject.id)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("Could not change this post."))
    }
  }
</script>

<AlertDialog {open} onOpenChange={(next) => { open = next }} onOpenChangeComplete={(next) => { if (!next) close() }}>
  <AlertDialogBackdrop />
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>{live ? fill(t("Unpublish {title}?"), { title: subject.title }) : fill(t("Cancel the schedule for {title}?"), { title: subject.title })}</AlertDialogTitle>
      <AlertDialogDescription>{live ? t("Readers can no longer open the post. It goes back to drafts with its text intact.") : t("The post stays a draft and won’t go out.")}</AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogClose>{t("Keep it")}</AlertDialogClose>
      <AlertDialogClose variant="destructive" data-agent-confirm={live ? `Unpublishes “${subject.title}”` : `Cancels the scheduled publish of “${subject.title}”`} onclick={unpublish}>
        {live ? t("Unpublish") : t("Cancel schedule")}
      </AlertDialogClose>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
