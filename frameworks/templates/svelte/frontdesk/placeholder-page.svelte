<script lang="ts">
  import { LayoutGrid } from "@lucide/svelte"

  import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"

  import { translate, useLanguage } from "./i18n"
  import { icon, PageHeader, pageStack } from "./kit"

  let { title, bare = false }: { title: string; bare?: boolean } = $props()
  const language = useLanguage()
</script>

{#snippet body()}
  <div class={pageStack}>
    <PageHeader title={translate(language(), title)} />
    <Empty class="min-h-56 rounded-[14px] border border-dashed border-border">
      <EmptyHeader>
        <EmptyMedia variant="icon"><LayoutGrid {...icon} /></EmptyMedia>
        <EmptyTitle>{translate(language(), "This page is in preparation.")}</EmptyTitle>
      </EmptyHeader>
    </Empty>
  </div>
{/snippet}

{#if bare}
  <main class="mx-auto w-full max-w-5xl px-4 py-8 [--fd-section:1.75rem] sm:px-8">{@render body()}</main>
{:else}
  {@render body()}
{/if}
