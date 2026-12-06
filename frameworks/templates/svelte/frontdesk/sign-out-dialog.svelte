<script lang="ts">
  import { LogOut } from "@lucide/svelte"

  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"

  import { useT } from "./i18n"
  import { icon } from "./kit"
  import { useRouter } from "./router.svelte"
  import { useShellState } from "./shell-state.svelte"
  import { me, useStore } from "./store.svelte"

  const shell = useShellState()
  const store = useStore()
  const router = useRouter()
  const t = useT()
</script>

<AlertDialog open={shell.open.signOut} onOpenChange={(next) => shell.setOpen("signOut", next)}>
  <AlertDialogBackdrop />
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogMedia><LogOut {...icon} class="rtl:-scale-x-100" /></AlertDialogMedia>
      <AlertDialogTitle>{t("Sign out of this workspace?")}</AlertDialogTitle>
      <AlertDialogDescription>{t("Use your email and password to sign back in.")}</AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogClose>{t("Stay signed in")}</AlertDialogClose>
      <AlertDialogClose
        variant="destructive"
        data-agent-confirm={`Signs ${me(store.state)?.name ?? "you"} out of ${store.state.settings.name}`}
        onclick={() => { store.actions.signOut(); router.navigate("/signed-out") }}
      >
        {t("Sign out")}
      </AlertDialogClose>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
