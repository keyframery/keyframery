<script lang="ts">
  import {
    Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips, ComboboxContent, ComboboxControl,
    ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxItemIndicator, ComboboxItemText, ComboboxList, ComboboxTrigger,
  } from "$lib/components/keyframery/combobox"

  import { PersonAvatar } from "./kit"
  import { useStore } from "./store.svelte"
  import { useTaskText } from "./tasks-strings"

  let { ids, onChange }: { ids: string[]; onChange: (ids: string[]) => void } = $props()
  const store = useStore()
  const taskText = useTaskText()
  let people = $derived(store.state.team.filter((person) => person.status === "active"))
  let items = $derived(people.map((person) => ({ value: person.id, label: person.name, keywords: [person.email] })))
</script>

<Combobox multiple value={ids} {items} onValueChange={(value) => onChange(value ?? [])} autoHighlight>
  <ComboboxControl>
    <ComboboxChips>
      {#each ids as id (id)}
        {@const name = store.state.team.find((person) => person.id === id)?.name ?? taskText("Former teammate")}
        <ComboboxChip value={id}><bdi>{name}</bdi><ComboboxChipRemove aria-label={taskText("Remove {name}", { name })} /></ComboboxChip>
      {/each}
      <ComboboxInput aria-label={taskText("Assignees")} placeholder={taskText(ids.length ? "Add assignee" : "Choose teammates")} />
    </ComboboxChips>
    <ComboboxTrigger aria-label={taskText("Show teammates")} />
  </ComboboxControl>
  <ComboboxContent align="start">
    <ComboboxEmpty>{taskText("No teammates found")}</ComboboxEmpty>
    <ComboboxList>
      {#each people as person (person.id)}
        <ComboboxItem value={person.id} label={person.name} keywords={[person.email]}>
          <PersonAvatar {person} /><ComboboxItemText><bdi>{person.name}</bdi></ComboboxItemText><ComboboxItemIndicator />
        </ComboboxItem>
      {/each}
    </ComboboxList>
  </ComboboxContent>
</Combobox>
