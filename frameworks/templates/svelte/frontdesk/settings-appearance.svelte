<script lang="ts">
  import { Card, CardContent } from "$lib/components/keyframery/card"

  import AppearanceSections from "./appearance-sections.svelte"

  const sectionsClass = "[&>*:first-child]:pt-0 [&>*:last-child]:pb-0"
</script>

<div class="grid gap-[var(--fd-gap,1rem)] xl:grid-cols-2 xl:items-start">
  <Card><CardContent><AppearanceSections group="look" class={sectionsClass} /></CardContent></Card>
  <Card><CardContent><AppearanceSections group="motion" class={sectionsClass} /></CardContent></Card>
</div>
