<script lang="ts">
  import { Check, Minus } from "@lucide/svelte"
  import { Card } from "$lib/components/keyframery/card"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"
  import { cn } from "$lib/utils"

  import type { Plan } from "./data/billing"
  import { count } from "./format"
  import { translate, useLanguage, useT } from "./i18n"
  import { icon } from "./kit"

  let { plans }: { plans: Plan[] } = $props()
  const language = useLanguage()
  const t = useT()
  const inherits = "Everything in "
  const header = "h-10 px-2 text-center whitespace-normal wrap-anywhere sm:px-4"
  const label = "h-10 px-2 text-start whitespace-normal sm:px-4"
  let byPlan = $derived(plans.map((plan) => includedFeatures(plan)))
  let features = $derived([...new Set(byPlan.flatMap((items) => [...items]))])

  function includedFeatures(plan: Plan, visited = new Set<string>()): Set<string> {
    if (visited.has(plan.id)) return new Set()
    visited.add(plan.id)
    const features = new Set<string>()
    for (const item of plan.features) {
      const parent = item.startsWith(inherits) && plans.find(({ name }) => name === item.slice(inherits.length))
      if (parent) {
        for (const feature of includedFeatures(parent, visited)) features.add(feature)
      } else {
        features.add(item)
      }
    }
    return features
  }
</script>

<section aria-labelledby="fd-plan-comparison">
  <h2 id="fd-plan-comparison" class="mb-3 text-lg font-semibold tracking-tight">{t("Compare plans")}</h2>
  <Card class="min-w-0 gap-0 overflow-hidden p-0">
    <Table aria-labelledby="fd-plan-comparison" class="table-fixed max-sm:text-xs">
      <TableHeader class="bg-muted/50">
        <TableRow>
          <TableHead scope="col" class={cn(label, "w-[43%] sm:w-[40%]")}>{t("Feature")}</TableHead>
          {#each plans as plan (plan.id)}<TableHead scope="col" class={header}>{plan.name}</TableHead>{/each}
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableHead scope="row" class={cn(label, "font-normal text-foreground")}>{t("Team seats")}</TableHead>
          {#each plans as plan (plan.id)}
            <TableCell class="px-1 text-center"><bdi>{count(plan.seats, language())}</bdi></TableCell>
          {/each}
        </TableRow>
        <TableRow>
          <TableHead scope="row" class={cn(label, "font-normal text-foreground")}>{t("Storage allowance")}</TableHead>
          {#each plans as plan (plan.id)}
            <TableCell class="px-1 text-center whitespace-normal">{t("{amount} GB").replace("{amount}", count(plan.storageGb, language()))}</TableCell>
          {/each}
        </TableRow>
        {#each features as feature (feature)}
          <TableRow>
            <TableHead scope="row" class={cn(label, "font-normal text-foreground")}>{translate(language(), feature)}</TableHead>
            {#each plans as plan, index (plan.id)}
              {@const included = byPlan[index].has(feature)}
              <TableCell class="px-1 text-center">
                {#if included}
                  <Check {...icon} class="mx-auto text-[#3c6c5d] dark:text-[#a4cbbb]" />
                {:else}
                  <Minus {...icon} class="mx-auto text-muted-foreground" />
                {/if}
                <span class="sr-only">{t(included ? "Included" : "Unavailable")}</span>
              </TableCell>
            {/each}
          </TableRow>
        {/each}
      </TableBody>
    </Table>
  </Card>
</section>
