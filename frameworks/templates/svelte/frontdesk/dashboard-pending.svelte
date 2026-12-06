<script lang="ts">
  /* Phase (a) of the port: the Analytics, Sales and Revenue views arrive in phase (b). */
  import { LayoutGrid } from "@lucide/svelte"

  import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"

  import { translate, useLanguage } from "./i18n"
  import { icon } from "./kit"

  const language = useLanguage()
</script>

<Empty class="min-h-56 rounded-[14px] border border-dashed border-border">
  <EmptyHeader>
    <EmptyMedia variant="icon"><LayoutGrid {...icon} /></EmptyMedia>
    <EmptyTitle>{translate(language(), "This page is in preparation.")}</EmptyTitle>
  </EmptyHeader>
</Empty>
