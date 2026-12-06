<script lang="ts">
  import { CircleCheck, Clock3 } from "@lucide/svelte"
  import type { Ticket } from "./data"
  import { useLanguage } from "./i18n"
  import { icon } from "./kit"
  import { duration, usePeopleT } from "./people-strings"
  import { ticketSla } from "./ticket-metrics"

  let { ticket, now }: { ticket: Ticket; now: number } = $props()
  const t = usePeopleT()
  const language = useLanguage()
  const sla = $derived(ticketSla(ticket, now))
</script>

{#if sla === "none"}
  <span class="text-muted-foreground">—</span>
{:else if sla === "met"}
  <span class="inline-flex items-center gap-1.5 text-muted-foreground"><CircleCheck {...icon} class="size-3.5" />{t("On time")}</span>
{:else if sla === "breached"}
  <span class="inline-flex items-center gap-1.5 text-destructive"><Clock3 {...icon} class="size-3.5" />{t("Breached")}</span>
{:else}
  {@const remaining = duration(Math.ceil((Date.parse(ticket.slaDueAt) - now) / 60_000), t, language())}
  <span class="inline-flex items-center gap-1.5 whitespace-nowrap text-amber-700 tabular-nums dark:text-amber-400"><Clock3 {...icon} class="size-3.5" />{t("{time} left", { time: remaining })}</span>
{/if}
