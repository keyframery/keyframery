<script lang="ts">
  import { untrack } from "svelte"

  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Radio, RadioGroup } from "$lib/components/keyframery/radio"

  import { money } from "./format"
  import { translate, useT } from "./i18n"
  import { useStore } from "./store.svelte"

  let { onClose }: { onClose: () => void } = $props()
  const store = useStore()
  const t = useT()
  let language = $derived(store.state.appearance.language)
  let selected = $state(untrack(() => store.state.workspacePlanId))
  let plan = $derived(store.state.plans.find(({ id }) => id === selected))
  let yearly = $derived(store.state.workspacePlanInterval === "yearly")
</script>

<Dialog open onOpenChange={(next) => { if (!next) onClose() }}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:500px]">
    <div class="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{t("Change plan")}</DialogTitle>
        <DialogDescription>{t("Your new plan will apply on the next bill.")}</DialogDescription>
      </DialogHeader>
      <RadioGroup aria-label={t("Plan")} value={selected} onValueChange={(value) => { if (typeof value === "string") selected = value }} class="flex flex-col gap-2">
        {#each store.state.plans as item (item.id)}
          {@const tooSmall = item.seats < store.state.team.length}
          <label data-disabled={tooSmall ? "" : undefined} class="flex cursor-pointer items-start gap-3 rounded-[12px] p-3 text-[13px] shadow-[inset_0_0_0_1px_var(--border)] has-data-checked:shadow-[inset_0_0_0_1.5px_var(--foreground)] data-disabled:cursor-not-allowed data-disabled:opacity-50">
            <Radio value={item.id} disabled={tooSmall} class="mt-0.5" />
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="font-medium">{translate(language, item.name)}</span>
              <span class="text-xs text-muted-foreground">{tooSmall ? t("Your team needs more seats.") : item.description}</span>
            </span>
            <bdi class="shrink-0 font-medium tabular-nums">{money(yearly ? item.yearlyPrice : item.price, language)}</bdi>
          </label>
        {/each}
      </RadioGroup>
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <DialogClose
          variant="primary"
          disabled={!plan || plan.id === store.state.workspacePlanId || plan.seats < store.state.team.length}
          data-agent-confirm={`Changes the workspace plan to ${plan?.name ?? selected}`}
          onclick={() => { if (plan) store.actions.changePlan(plan.id) }}
        >
          {t("Switch plan")}
        </DialogClose>
      </DialogFooter>
    </div>
  </DialogContent>
</Dialog>
