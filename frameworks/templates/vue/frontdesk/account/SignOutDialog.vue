<script setup lang="ts">
import { LogOut } from "@lucide/vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "@/components/keyframery/alert-dialog"

import { useT } from "../i18n"
import { icon } from "../kit"
import { useRouter } from "../router"
import { useShellState } from "../shell-state"
import { me, useStore } from "../store"

defineOptions({ inheritAttrs: false })
const { open, setOpen } = useShellState()
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
function signOut() {
  actions.signOut()
  router.navigate("/signed-out")
}
</script>

<template>
  <AlertDialog :open="open.signOut" @open-change="setOpen('signOut', $event)">
    <AlertDialogBackdrop />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogMedia><LogOut v-bind="icon" class="rtl:-scale-x-100" /></AlertDialogMedia>
        <AlertDialogTitle>{{ t("Sign out of this workspace?") }}</AlertDialogTitle>
        <AlertDialogDescription>{{ t("Use your email and password to sign back in.") }}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogClose>{{ t("Stay signed in") }}</AlertDialogClose>
        <AlertDialogClose variant="destructive" :data-agent-confirm="`Signs ${me(state)?.name ?? 'you'} out of ${state.settings.name}`" @click="signOut">
          {{ t("Sign out") }}
        </AlertDialogClose>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
