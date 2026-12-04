<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Textarea } from "$lib/components/keyframery/textarea"
  import { Timeline, TimelineConnector, TimelineDescription, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle } from "$lib/components/keyframery/timeline"
  import type { Order } from "./data"
  import { day, time } from "./format"
  import { useStore } from "./store.svelte"

  let { order }: { order: Order } = $props()
  const { actions } = useStore()
  let note = $state("")
  const events = $derived([...order.events].reverse())
  const add = () => {
    const text = note.trim()
    if (!text) return
    actions.addOrderNote(order.number, text)
    note = ""
  }
</script>

<Card>
  <CardHeader>
    <CardTitle>Timeline</CardTitle>
    <CardDescription>Everything that happened to this order, newest first</CardDescription>
  </CardHeader>
  <CardContent class="flex flex-col gap-5">
    <div class="flex flex-col gap-2">
      <Textarea
        aria-label="Add a note"
        placeholder="Add a note for the team"
        value={note}
        onValueChange={(next) => note = next}
        onkeydown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) add()
        }}
        class="min-h-[72px]"
      />
      <div class="flex items-center justify-between gap-3">
        <span class="text-[12px] text-muted-foreground">Only the team sees notes.</span>
        <Button size="sm" disabled={!note.trim()} onclick={add}>
          Add note
        </Button>
      </div>
    </div>
    <Timeline aria-label={`Order ${order.number} timeline`}>
      {#each events as event, i (event.id)}
        <TimelineItem status={i === 0 ? "current" : "complete"}>
          <TimelineMarker />
          {#if i < events.length - 1}
            <TimelineConnector />
          {/if}
          <TimelineTitle>{event.text}</TimelineTitle>
          <TimelineTime>
            {day(event.at)}, {time(event.at)}
          </TimelineTime>
          {#if event.by}
            <TimelineDescription>{event.by}</TimelineDescription>
          {/if}
        </TimelineItem>
      {/each}
    </Timeline>
  </CardContent>
</Card>
