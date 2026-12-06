<script lang="ts">
  import ErrorPage from "./error-page.svelte"
  import { useStore } from "./store.svelte"
  import TasksBoardPage from "./tasks-board-page.svelte"
  import { boardPath } from "./tasks-paths"
  import TasksTodo from "./tasks-todo.svelte"

  let { boardId, taskId, linkedTaskId, todo = false, from }: {
    boardId?: string; taskId?: string; linkedTaskId?: string; todo?: boolean; from?: string | null
  } = $props()

  const store = useStore()
  let task = $derived(store.state.tasks.find((item) => item.id === (taskId ?? linkedTaskId)))
  let board = $derived(task && store.state.boards.find((item) => item.id === task.boardId))
  let path = $derived(from?.split("?")[0])
  let destination = $derived(board && boardPath(board.id))
  let fromBoard = $derived(path === destination || (path === "/tasks" && store.state.boards[0]?.id === board?.id))
</script>

{#if task && board}
  {#if path === "/tasks/todo"}
    <TasksTodo detail={task} origin={from ?? undefined} />
  {:else}
    <TasksBoardPage boardId={path === "/tasks" && fromBoard ? undefined : board.id} detail={task}
      origin={linkedTaskId ? "/tasks" : fromBoard ? from ?? destination : destination} />
  {/if}
{:else if taskId}
  <ErrorPage code="404" />
{:else if todo}
  <TasksTodo />
{:else}
  <TasksBoardPage {boardId} />
{/if}
