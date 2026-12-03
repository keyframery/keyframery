<script setup lang="ts">
import { LogOut } from "@lucide/vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "@/components/keyframery/alert-dialog"

import { icon } from "../kit"
import { useRouter } from "../router"
import { useShellState } from "../shell-state"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const { open, setOpen } = useShellState()
const { state, actions } = useStore()
const router = useRouter()

function signOut() {
  actions.signOut()
  if (router.exists("/sign-in")) router.navigate("/sign-in")
}
</script>

<template>
  <AlertDialog :open="open.signOut" @open-change="setOpen('signOut', $event)">
    <AlertDialogBackdrop />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogMedia><LogOut v-bind="icon" class="rtl:-scale-x-100" /></AlertDialogMedia>
        <AlertDialogTitle>Sign out of {{ state.settings.name }}?</AlertDialogTitle>
        <AlertDialogDescription>You'll need your email and password to come back in. Nothing you've saved is lost.</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogClose>Stay signed in</AlertDialogClose>
        <AlertDialogClose variant="destructive" data-agent-confirm="Signs the person out of the admin" @click="signOut">
          Sign out
        </AlertDialogClose>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
