<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import type { HelpCategory } from "./data"
  import { translate, useLanguage, useT } from "./i18n"
  import { useRouter } from "./router.svelte"

  let { topics, selected }: { topics: HelpCategory[]; selected: string | null } = $props()
  const t = useT()
  const language = useLanguage()
  const router = useRouter()
</script>

<div role="group" aria-label={t("Browse by topic")} class="flex flex-wrap gap-2">
  {#each [{ id: null, name: t("All topics") }, ...topics] as { id, name } (id ?? "all")}
    <Button size="sm" variant={selected === id ? "primary" : "default"} aria-pressed={selected === id} class="min-h-8"
      onclick={() => router.setQuery({ topic: id, question: null }, { replace: false })}>
      {translate(language(), name)}
    </Button>
  {/each}
</div>
