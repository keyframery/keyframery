<script lang="ts">
  import type { Snippet } from "svelte"
  import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"

  import { usePeopleT } from "./people-strings"

  let { title, items, empty }: { title: string; items: [string, string | Snippet | undefined | false, string?][]; empty?: string } = $props()
  const t = usePeopleT()
  let present = $derived(items.filter(([, value]) => !!value))
</script>

<Card class="gap-3">
  <CardHeader>
    <CardTitle>{#snippet render({ props, state, children })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}{title}</CardTitle>
  </CardHeader>
  <CardContent>
    {#if present.length}
      <dl class="divide-y divide-border/70">
        {#each present as [label, value, suffix], index (`${label}-${index}`)}
          <div class="grid gap-0.5 py-3 first:pt-0 last:pb-0 sm:grid-cols-[8.25rem_minmax(0,1fr)] sm:gap-3">
            <dt class="text-xs/5 text-muted-foreground">{label}</dt>
            <dd class="min-w-0 text-[13px]/5 wrap-anywhere">{#if typeof value === "function"}{@render value()}{:else if suffix !== undefined}<span><bdi>{value}</bdi> · <bdi>{suffix}</bdi></span>{:else}{value}{/if}</dd>
          </div>
        {/each}
      </dl>
    {:else}
      <p class="text-[13px] text-muted-foreground">{empty ?? t("No details available.")}</p>
    {/if}
  </CardContent>
</Card>
