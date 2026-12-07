<script lang="ts">
  import { ArrowRight, Repeat2 } from "@lucide/svelte"
  import { untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "$lib/components/keyframery/dialog"

  import { monthlyPlanRevenue, subscriptionMrr, type Plan, type Subscription } from "./data"
  import { count, money } from "./format"
  import { useLanguage } from "./i18n"
  import { Choice, icon, LabelledField } from "./kit"
  import { usePeopleT } from "./people-strings"
  import { useStore } from "./store.svelte"
  import { subscriptionIntervals, subscriptionOptions } from "./subscription-values"

  let { subscription, plans, customer, totalMrr }: { subscription: Subscription; plans: Plan[]; customer: string; totalMrr: number } = $props()
  const store = useStore()
  const language = useLanguage()
  const t = usePeopleT()
  let open = $state(false)
  let planId = $state(untrack(() => subscription.planId))
  let interval = $state(untrack(() => subscription.interval))
  let error = $state("")
  let plan = $derived(plans.find((row) => row.id === planId))
  let current = $derived(subscriptionMrr(subscription))
  let projected = $derived(subscription.status === "active" && plan ? monthlyPlanRevenue(plan, interval) : 0)
  let changed = $derived(planId !== subscription.planId || interval !== subscription.interval)

  function onOpenChange(next: boolean) {
    if (next) {
      planId = subscription.planId
      interval = subscription.interval
      error = ""
    }
    open = next
  }

  function save(event: SubmitEvent) {
    event.preventDefault()
    if (!plan || !changed) return
    try {
      store.actions.changeSubscriptionPlan(subscription.id, plan.id, interval)
      open = false
    } catch (cause) {
      error = cause instanceof Error ? cause.message : t("The plan could not be changed.")
    }
  }
</script>

<Dialog {open} {onOpenChange}>
  <DialogTrigger>
    {#snippet render({ props })}<Button {...props} variant="primary"><Repeat2 {...icon} />{t("Change plan")}</Button>{/snippet}
  </DialogTrigger>
  <DialogBackdrop />
  <DialogContent>
    <form class="flex flex-col gap-4" onsubmit={save}>
      <DialogHeader>
        <DialogTitle>{t("Change plan")}</DialogTitle>
        <DialogDescription>{t("Update the subscription for {customer}.", { customer })}</DialogDescription>
      </DialogHeader>
      <div class="grid gap-3 sm:grid-cols-2">
        <LabelledField label={t("Plan")}>
          <Choice label={t("Plan")} value={planId} onChange={(value) => { planId = value }} options={plans.map((row) => ({ value: row.id, label: row.name }))} />
        </LabelledField>
        <LabelledField label={t("Billing cycle")}>
          <Choice label={t("Billing cycle")} value={interval} onChange={(value) => { interval = value === "yearly" ? "yearly" : "monthly" }}
            options={subscriptionOptions(subscriptionIntervals, t)} />
        </LabelledField>
      </div>
      <div class="rounded-xl border border-border bg-muted/40 px-3 py-3 text-[13px]" aria-live="polite">
        <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span>{t("Workspace MRR")}</span>
          <span class="inline-flex items-center gap-2 tabular-nums">
            <bdi dir="ltr" class="text-muted-foreground">{money(totalMrr, language())}</bdi>
            <ArrowRight {...icon} class="rtl:-scale-x-100" />
            <bdi dir="ltr" class="font-semibold">{money(totalMrr + projected - current, language())}</bdi>
          </span>
        </div>
        <p class="mt-1 text-xs text-muted-foreground">
          {projected === current ? t("No change in monthly recurring revenue.") : t(projected > current ? "{amount} increase per month." : "{amount} decrease per month.", { amount: money(Math.abs(projected - current), language()) })}
        </p>
      </div>
      {#if plan && plan.seats < subscription.seats}
        <p class="text-xs text-muted-foreground">{t("Included seats will change from {from} to {to}.", { from: count(subscription.seats, language()), to: count(plan.seats, language()) })}</p>
      {/if}
      {#if error}<p role="alert" class="text-[13px] text-destructive">{error}</p>{/if}
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <Button variant="primary" type="submit" disabled={!plan || !changed}
          data-agent-confirm={"Changes " + customer + " to " + (plan?.name ?? planId) + ", billed " + interval}>{t("Save plan")}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
