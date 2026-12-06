<script lang="ts">
  import { Ellipsis } from "@lucide/svelte"

  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"

  import { subscriptionMrr, type Subscription } from "./data"
  import { money } from "./format"
  import { useLanguage } from "./i18n"
  import { icon } from "./kit"
  import { usePeopleT } from "./people-strings"
  import { toaster, useStore } from "./store.svelte"

  let { subscription, customer }: { subscription: Subscription; customer: string } = $props()
  const store = useStore()
  const language = useLanguage()
  const t = usePeopleT()
  const transitions = {
    pause: { label: "Pause", action: "Pause subscription", title: "Pause subscription?", description: "Recurring billing stops until this subscription is resumed." },
    resume: { label: "Resume", action: "Resume subscription", title: "Resume subscription?", description: "Recurring billing restarts at the current plan rate." },
    cancel: { label: "Cancel", action: "Cancel subscription", title: "Cancel subscription?", description: "The subscription ends immediately and recurring billing stops." },
  } as const
  type Transition = keyof typeof transitions

  let pending = $state<Transition | null>(null)
  let open = $state(false)
  let choice = $derived(pending ? transitions[pending] : null)
  let current = $derived(subscriptionMrr(subscription))
  let projected = $derived(pending === "resume" ? subscription.mrr : 0)

  function confirm(action: Transition) {
    pending = action
    open = true
  }

  function submit() {
    try {
      if (pending === "pause") store.actions.pauseSubscription(subscription.id)
      if (pending === "resume") store.actions.resumeSubscription(subscription.id)
      if (pending === "cancel") store.actions.cancelSubscription(subscription.id)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("The subscription could not be changed."))
    }
    open = false
  }
</script>

{#if subscription.status !== "canceled"}
  <Menu>
    <MenuTrigger>
      {#snippet render({ props })}<Button {...props} size="icon" aria-label={t("Manage subscription")}><Ellipsis {...icon} /></Button>{/snippet}
    </MenuTrigger>
    <MenuContent align="end">
      {#if subscription.status === "active"}<MenuItem value="pause" onclick={() => confirm("pause")}>{t("Pause subscription")}</MenuItem>{/if}
      {#if subscription.status === "paused"}<MenuItem value="resume" onclick={() => confirm("resume")}>{t("Resume subscription")}</MenuItem>{/if}
      <MenuItem value="cancel" destructive onclick={() => confirm("cancel")}>{t("Cancel subscription")}</MenuItem>
    </MenuContent>
  </Menu>
{/if}
<AlertDialog {open} onOpenChange={(next) => { open = next }}>
  <AlertDialogBackdrop />
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>{choice && t(choice.title)}</AlertDialogTitle>
      <AlertDialogDescription>
        {customer}. {choice && t(choice.description)} {projected === current
          ? t("Workspace MRR will stay the same.")
          : t(projected > current ? "Workspace MRR will increase by {amount}." : "Workspace MRR will decrease by {amount}.", { amount: money(Math.abs(projected - current), language()) })}
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogClose>{t("Go back")}</AlertDialogClose>
      <AlertDialogClose variant={pending === "resume" ? "primary" : "destructive"}
        data-agent-confirm={choice ? choice.label + " the subscription for " + customer : undefined} onclick={submit}>
        {choice && t(choice.action)}
      </AlertDialogClose>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
