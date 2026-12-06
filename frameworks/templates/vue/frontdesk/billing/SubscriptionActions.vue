<script setup lang="ts">
import { Ellipsis } from "@lucide/vue"
import { computed, mergeProps, ref } from "vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Button } from "@/components/keyframery/button"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"

import { subscriptionMrr, type Subscription } from "../data"
import { money } from "../format"
import { useLanguage } from "../i18n"
import { icon } from "../kit"
import { usePeopleT } from "../people-strings"
import { toaster, useStore } from "../store"

const { subscription } = defineProps<{ subscription: Subscription; customer: string }>()
const readerLanguage = useLanguage()
const { actions } = useStore()
const t = usePeopleT()
const transition = {
  pause: { label: "Pause", action: "Pause subscription", title: "Pause subscription?", description: "Recurring billing stops until this subscription is resumed." },
  resume: { label: "Resume", action: "Resume subscription", title: "Resume subscription?", description: "Recurring billing restarts at the current plan rate." },
  cancel: { label: "Cancel", action: "Cancel subscription", title: "Cancel subscription?", description: "The subscription ends immediately and recurring billing stops." },
} as const

const pending = ref<keyof typeof transition | null>(null)
const choice = computed(() => pending.value ? transition[pending.value] : null)
const current = computed(() => subscriptionMrr(subscription))
const projected = computed(() => pending.value === "resume" ? subscription.mrr : 0)

function submit() {
  try {
    if (pending.value === "pause") actions.pauseSubscription(subscription.id)
    if (pending.value === "resume") actions.resumeSubscription(subscription.id)
    if (pending.value === "cancel") actions.cancelSubscription(subscription.id)
  } catch (error) {
    toaster.error(error instanceof Error ? error.message : t("The subscription could not be changed."))
  }
  pending.value = null
}
</script>

<template>
  <Menu>
      <MenuTrigger><template #render="{ props, children }"><Button v-bind="mergeProps(props, { 'size': 'icon' }, { 'aria-label': t('Manage subscription') })"><component :is="children" /></Button></template><Ellipsis v-bind="icon" /></MenuTrigger>
      <MenuContent align="end">
        <MenuItem v-if="subscription.status === 'active'" @click="pending = 'pause'">{{ t("Pause subscription") }}</MenuItem>
        <MenuItem v-if="subscription.status === 'paused'" @click="pending = 'resume'">{{ t("Resume subscription") }}</MenuItem>
        <MenuItem destructive @click="pending = 'cancel'">{{ t("Cancel subscription") }}</MenuItem>
      </MenuContent>
    </Menu>
    <AlertDialog :open="!!choice" @open-change="(open: boolean) => { if (!open) pending = null }">
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ choice && t(choice.title) }}</AlertDialogTitle>
          <AlertDialogDescription>
            {{ customer }}. {{ choice && t(choice.description) }} {{ projected === current ? t("Workspace MRR will stay the same.") : t(projected > current ? "Workspace MRR will increase by {amount}." : "Workspace MRR will decrease by {amount}.", { amount: money(Math.abs(projected - current), readerLanguage) }) }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{{ t("Go back") }}</AlertDialogClose>
          <AlertDialogClose :variant="pending === 'resume' ? 'primary' : 'destructive'" :data-agent-confirm="`${choice?.label} the subscription for ${customer}`" @click="submit">
            {{ choice && t(choice.action) }}
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
</template>
