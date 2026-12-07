<script lang="ts">
  import { TODAY } from "./data"
  import { localeForLanguage } from "./format"
  import { useLanguage } from "./i18n"

  let { value, overdue = false, year = false, class: className }: {
    value?: string; overdue?: boolean; year?: boolean; class?: string
  } = $props()

  const language = useLanguage()
  let label = $derived(value && new Intl.DateTimeFormat(localeForLanguage(language()), {
    day: "numeric", month: "short", year: year ? "numeric" : undefined, timeZone: "UTC",
  }).format(new Date(value)))
  let pastDue = $derived(overdue && value && Date.parse(value.slice(0, 10)) < TODAY)
</script>

{#if value}
  <time datetime={value} class={className ?? (pastDue ? "text-destructive" : "text-muted-foreground")}>{label}</time>
{:else}
  <span class="text-muted-foreground">—</span>
{/if}
