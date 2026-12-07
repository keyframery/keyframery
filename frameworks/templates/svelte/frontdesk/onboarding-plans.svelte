<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"
  import { Radio, RadioGroup } from "$lib/components/keyframery/radio"

  import { dashboardFormat } from "./dashboard-widgets"
  import { count } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { storageUsed, useStore } from "./store.svelte"
  import { useDataText } from "./team-kit"
  import { counted, fill } from "./team-strings"

  let { value, onChange }: { value: string; onChange: (id: string) => void } = $props()
  const store = useStore()
  const t = useT()
  const dt = useDataText()
  const language = useLanguage()
  let format = $derived(dashboardFormat(language()))
  let used = $derived(storageUsed(store.state))
</script>

<RadioGroup aria-label={t("Plan")} {value} onValueChange={(next) => { if (typeof next === "string") onChange(next) }} class="grid gap-3 md:grid-cols-3">
  {#each store.state.plans as plan (plan.id)}
    {@const fewSeats = plan.seats < store.state.team.length}
    {@const littleStorage = plan.storageGb * 1e9 < used}
    {@const tooSmall = fewSeats || littleStorage}
    <label data-disabled={tooSmall ? "" : undefined} class="flex cursor-pointer flex-col gap-3 rounded-[12px] p-4 text-[13px] shadow-[inset_0_0_0_1px_var(--border)] has-data-checked:shadow-[inset_0_0_0_1.5px_var(--foreground)] data-disabled:cursor-not-allowed data-disabled:opacity-50">
      <span class="flex items-center gap-2.5">
        <Radio value={plan.id} disabled={tooSmall} />
        <span class="font-semibold">{plan.name}</span>
        {#if plan.id === store.state.workspacePlanId}<Badge variant="secondary" class="ms-auto">{t("Current")}</Badge>{/if}
      </span>
      <span class="flex items-baseline gap-1">
        <bdi class="text-[22px] leading-none font-semibold tracking-tight tabular-nums">{format.money(plan.price)}</bdi>
        <span class="text-muted-foreground">{t("/ month")}</span>
      </span>
      <span class="text-muted-foreground">{fewSeats ? t("Your team needs more seats.") : littleStorage ? t("Choose a plan with enough storage for your files.") : dt(plan.description)}</span>
      <span class="mt-auto flex flex-col gap-1 border-t border-border pt-3 text-[12px]">
        <span>{counted(t, plan.seats, "{count} seat", "{count} seats")}</span>
        <span>{fill(t("{count} GB storage"), { count: count(plan.storageGb, language()) })}</span>
      </span>
    </label>
  {/each}
</RadioGroup>
