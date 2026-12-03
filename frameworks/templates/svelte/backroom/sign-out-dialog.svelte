<script lang="ts">
  import { LogOut } from "@lucide/svelte"

  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"

  import { icon } from "./kit"
  import { useRouter } from "./router.svelte"
  import { useShellState } from "./shell-state.svelte"
  import { useStore } from "./store.svelte"

  const shell = useShellState()
  const store = useStore()
  const router = useRouter()
</script>

<AlertDialog open={shell.open.signOut} onOpenChange={(next) => shell.setOpen("signOut", next)}>
  <AlertDialogBackdrop />
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogMedia><LogOut {...icon} class="rtl:-scale-x-100" /></AlertDialogMedia>
      <AlertDialogTitle>Sign out of {store.state.settings.name}?</AlertDialogTitle>
      <AlertDialogDescription>You'll need your email and password to come back in. Nothing you've saved is lost.</AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogClose>Stay signed in</AlertDialogClose>
      <AlertDialogClose
        variant="destructive"
        data-agent-confirm="Signs the person out of the admin"
        onclick={() => {
          store.actions.signOut()
          if (router.exists("/sign-in")) router.navigate("/sign-in")
        }}
      >
        Sign out
      </AlertDialogClose>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
