<script lang="ts">
  import { Bot } from "@lucide/svelte"
  import { onMount } from "svelte"

  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"

  import { currentAsk, subscribeAsk } from "./agent"
  import { icon } from "./kit"

  /* Keep the departing question's text while the dialog animates out. */
  let ask = $state.raw<ReturnType<typeof currentAsk>>(null)
  let shown = $state("")
  onMount(() => {
    const update = () => {
      ask = currentAsk()
      if (ask) shown = ask.text
    }
    const unsubscribe = subscribeAsk(update)
    update()
    return unsubscribe
  })
</script>

<AlertDialog open={!!ask} onOpenChange={(next) => { if (!next) ask?.resolve(false) }}>
  <AlertDialogBackdrop />
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogMedia><Bot {...icon} /></AlertDialogMedia>
      <AlertDialogTitle>Allow the assistant to do this?</AlertDialogTitle>
      <AlertDialogDescription>{shown}. It asked to do this for you; nothing happens unless you allow it.</AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogClose onclick={() => ask?.resolve(false)}>Don't allow</AlertDialogClose>
      <AlertDialogClose variant="destructive" onclick={() => ask?.resolve(true)}>Allow</AlertDialogClose>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
