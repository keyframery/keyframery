<script lang="ts">
  import { Plus } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { Input } from "$lib/components/keyframery/input"

  import type { Task } from "./data"
  import { count } from "./format"
  import { useLanguage } from "./i18n"
  import { icon } from "./kit"
  import { useStore } from "./store.svelte"
  import { useTaskText } from "./tasks-strings"

  let { task, writable }: { task: Task; writable: boolean } = $props()
  const store = useStore()
  const taskText = useTaskText()
  const language = useLanguage()
  let added = $state("")
  let completed = $derived(task.checklist.filter((item) => item.done).length)

  function add(event: SubmitEvent) {
    event.preventDefault()
    if (!added.trim()) return
    store.actions.updateTask(task.id, { checklist: [...task.checklist, { id: crypto.randomUUID(), title: added.trim(), done: false }] })
    added = ""
  }
</script>

<p class="text-muted-foreground">{taskText("{done} of {total} complete", { done: count(completed, language()), total: count(task.checklist.length, language()) })}</p>
{#if task.checklist.length}
  <ul class="divide-y divide-border rounded-xl border border-border">
    {#each task.checklist as item (item.id)}
      <li class="flex min-h-11 items-center gap-3 px-3 py-2">
        <Checkbox aria-label={item.title} checked={item.done} readOnly={!writable} onCheckedChange={(done) => store.actions.setTaskChecklistItem(task.id, item.id, done === true)} />
        <span dir="auto" class={item.done ? "text-muted-foreground line-through" : undefined}>{item.title}</span>
      </li>
    {/each}
  </ul>
{/if}
{#if writable}
  <form class="flex items-center gap-2" onsubmit={add}>
    <Input aria-label={taskText("New checklist item")} placeholder={taskText("New checklist item")} bind:value={added} maxlength={160} />
    <Button type="submit" disabled={!added.trim()}><Plus {...icon} /> {taskText("Add")}</Button>
  </form>
{/if}
