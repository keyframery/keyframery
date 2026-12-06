<script lang="ts">
  import { ChevronDown, LayoutGrid, Plus } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { cn } from "$lib/utils"

  import type { Task } from "./data"
  import ErrorPage from "./error-page.svelte"
  import { count } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, PageHeader, pageStack } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"
  import TaskBoard from "./tasks-board.svelte"
  import { boardPath, taskAddress } from "./tasks-paths"
  import TaskSheet from "./tasks-sheet.svelte"
  import { useTaskText } from "./tasks-strings"
  import TaskViews from "./tasks-views.svelte"

  let { boardId, detail, origin }: { boardId?: string; detail?: Task; origin?: string } = $props()
  const router = useRouter()
  const store = useStore()
  const t = useT()
  const taskText = useTaskText()
  const language = useLanguage()
  const number = (value: number) => count(value, language())
  let creating = $state(false)
  let board = $derived(boardId ? store.state.boards.find((item) => item.id === boardId) : store.state.boards[0])
  let items = $derived(store.state.tasks.filter((task) => task.boardId === board?.id))
  let done = $derived(items.filter((task) => task.status === "done").length)
  let back = $derived(origin ?? taskAddress(router))
  let writable = $derived(can(store.state, "tasks:write"))
</script>

{#snippet title()}<bdi>{board?.title}</bdi>{/snippet}
{#snippet actions()}<Button variant="primary" onclick={() => (creating = true)}><Plus {...icon} /> {taskText("New task")}</Button>{/snippet}

{#if boardId && !board}
  <ErrorPage code="404" />
{:else}
  <div class={pageStack}>
    <PageHeader title={boardId && board ? title : t("Tasks")}
      back={boardId ? { to: "/tasks", label: t("Tasks") } : undefined}
      description={board ? taskText("{open} open · {done} complete", { open: number(items.length - done), done: number(done) }) : undefined}
      actions={board && writable ? actions : undefined} />
    <div class="flex flex-wrap items-center justify-between gap-3">
      <TaskViews view="board" />
      {#if board}
        <Menu>
          <MenuTrigger aria-label={`${t("Board")}: ${board.title}`}>
            <bdi class="truncate">{board.title}</bdi><ChevronDown {...icon} />
            {#snippet render({ props, state, children })}<Button {...props} class={cn(typeof props.class === "string" ? props.class : undefined, "max-w-full")}>{@render children?.(state)}</Button>{/snippet}
          </MenuTrigger>
          <MenuContent align="end" class="min-w-44">
            {#each store.state.boards as item (item.id)}
              {@const link = linkProps(router, boardPath(item.id))}
              <MenuItem value={item.id} aria-current={board.id === item.id ? "page" : undefined} onclick={link.onclick}>
                {#snippet render({ props })}<a {...props} href={link.href}><bdi>{item.title}</bdi></a>{/snippet}
              </MenuItem>
            {/each}
          </MenuContent>
        </Menu>
      {/if}
    </div>
    {#if board}
      {#key board.id}<TaskBoard {board} origin={back} />{/key}
    {:else}
      <Empty class="min-h-52 rounded-[14px] border border-dashed"><EmptyHeader><EmptyMedia variant="icon"><LayoutGrid {...icon} /></EmptyMedia><EmptyTitle>{taskText("No task boards yet")}</EmptyTitle></EmptyHeader></Empty>
    {/if}
    {#if creating && board}<TaskSheet {board} onClose={() => (creating = false)} />{/if}
    {#if detail && board}
      {#key detail.id}<TaskSheet {board} task={detail} onClose={() => router.navigate(back, { replace: true })} />{/key}
    {/if}
  </div>
{/if}
