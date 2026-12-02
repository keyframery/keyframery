<script lang="ts">
// Interactive
// `interactive` makes the whole card pressable: it lifts on hover and sinks on press. `spotlight` adds a soft light that follows the pointer.

import { Card, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"

const sections = [
  { id: "billing", title: "Billing", about: "Cards, invoices and tax details" },
  { id: "team", title: "Team", about: "Invite people and set roles" },
]

let opened = $state<string | null>(null)

function setOpened(next: typeof opened | ((previous: typeof opened) => typeof opened)) {
  opened = typeof next === "function" ? next(opened) : next
}
</script>

<div class="flex w-full max-w-[520px] flex-col gap-3">
  <div class="grid gap-3 sm:grid-cols-2">
    {#each sections as s (s.id)}
      <Card interactive spotlight role="button" tabindex={0} onclick={() => setOpened(s.title)} onkeydown={(e) => (e.key === "Enter" || e.key === " ") && setOpened(s.title)}>
        <CardHeader>
          <CardTitle>{s.title}</CardTitle>
          <CardDescription>{s.about}</CardDescription>
        </CardHeader>
      </Card>
    {/each}
  </div>
  <span class="text-[12px] text-muted-foreground">{opened ? `Opened ${opened}` : "Press a card"}</span>
</div>
