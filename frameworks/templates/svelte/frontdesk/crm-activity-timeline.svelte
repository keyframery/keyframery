<script lang="ts">
  import { Timeline, TimelineConnector, TimelineDescription, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle } from "$lib/components/keyframery/timeline"

  import type { Activity } from "./data"
  import { date } from "./format"
  import { useLanguage, useT, type Message } from "./i18n"
  import { InlineLink } from "./kit"

  let { rows }: { rows: Activity[] } = $props()
  const t = useT()
  const language = useLanguage()
  const labels = { call: "Call", meeting: "Meeting", note: "Note" } as const satisfies Record<Activity["type"], Message>
</script>

{#if rows.length}
  <Timeline aria-label={t("Activities")}>
    {#each [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) as activity (activity.id)}
      <TimelineItem value={activity.id} class="max-sm:grid-cols-[20px_minmax(0,1fr)]">
        <TimelineMarker />
        <TimelineConnector class="rtl:start-[17.5px] rtl:left-auto" />
        <TimelineTitle><InlineLink to={`/crm/activities/${encodeURIComponent(activity.id)}`} class="max-w-full whitespace-normal text-start">{activity.title}</InlineLink></TimelineTitle>
        <TimelineTime class="max-sm:col-start-2 max-sm:row-start-2 max-sm:text-start">{t(labels[activity.type])} · {date(activity.createdAt, language())}</TimelineTime>
        {#if activity.body}<TimelineDescription class="max-sm:row-start-3 break-words">{activity.body}</TimelineDescription>{/if}
      </TimelineItem>
    {/each}
  </Timeline>
{:else}
  <p class="py-2 text-[13px] text-muted-foreground">{t("No activity has been logged yet.")}</p>
{/if}
