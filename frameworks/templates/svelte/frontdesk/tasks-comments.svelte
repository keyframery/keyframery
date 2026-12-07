<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import type { Task } from "./data"
  import { LabelledField, PersonAvatar } from "./kit"
  import { useStore } from "./store.svelte"
  import TasksDate from "./tasks-date.svelte"
  import { useTaskText } from "./tasks-strings"

  let { task, writable }: { task: Task; writable: boolean } = $props()
  const store = useStore()
  const taskText = useTaskText()
  let body = $state("")

  function post(event: SubmitEvent) {
    event.preventDefault()
    if (!body.trim()) return
    store.actions.addTaskComment(task.id, body.trim())
    body = ""
  }
</script>

{#if task.comments.length}
  <ul class="divide-y divide-border rounded-xl border border-border">
    {#each task.comments as comment (comment.id)}
      {@const person = store.state.team.find((item) => item.id === comment.authorId)}
      <li class="flex items-start gap-3 p-3">
        <PersonAvatar {person} />
        <div class="min-w-0 space-y-1">
          <div class="flex flex-wrap items-baseline gap-x-2">
            <span class="font-semibold"><bdi>{person?.name ?? taskText("Former teammate")}</bdi></span>
            <TasksDate value={comment.at} year class="text-xs text-muted-foreground" />
          </div>
          <p dir="auto" class="whitespace-pre-wrap wrap-anywhere">{comment.body}</p>
        </div>
      </li>
    {/each}
  </ul>
{:else}
  <p class="text-muted-foreground">{taskText("No comments yet")}</p>
{/if}
{#if writable}
  <form class="flex flex-col gap-2" onsubmit={post}>
    <LabelledField label={taskText("Comment")}><Textarea dir="auto" bind:value={body} maxlength={4000} /></LabelledField>
    <Button type="submit" class="self-start" disabled={!body.trim()}>{taskText("Post comment")}</Button>
  </form>
{/if}
