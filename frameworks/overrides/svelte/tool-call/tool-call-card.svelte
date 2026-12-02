<script module lang="ts">
  import type { ToolCallOptions } from "$lib/components/keyframery/core/tool-call-core"

  type ToolCallCardProps = Pick<ToolCallOptions, "name" | "title" | "status" | "input" | "output" | "error" | "duration"> & {
    startedAt?: number
  }
</script>

<script lang="ts">
  /* The card the props describe: header, then input and output (or the error). Internal to ToolCall. */

  import ToolCallTrigger from "./tool-call-trigger.svelte"
  import { formatDuration } from "$lib/components/keyframery/core/tool-call-core"
  import { Badge } from "$lib/components/keyframery/badge"
  import ToolCallContent from "./tool-call-content.svelte"
  import ToolCallDuration from "./tool-call-duration.svelte"
  import ToolCallError from "./tool-call-error.svelte"
  import ToolCallIcon from "./tool-call-icon.svelte"
  import ToolCallLabel from "./tool-call-label.svelte"
  import ToolCallName from "./tool-call-name.svelte"
  import ToolCallSection from "./tool-call-section.svelte"
  import ToolCallStatusText from "./tool-call-status-text.svelte"
  import ToolCallTitle from "./tool-call-title.svelte"

  import ToolCallValue from "./tool-call-value.svelte"

  let { name, title, status = "done", input, output, error, duration, startedAt }: ToolCallCardProps = $props()

  /* The time since `startedAt`, ticking while running. A clock, not an animation. */
  let now = $state<number>()
  $effect(() => {
    if (status !== "running" || startedAt === undefined) return
    now = Date.now()
    const timer = setInterval(() => (now = Date.now()), 100)
    return () => clearInterval(timer)
  })
  const elapsed = $derived(startedAt === undefined || now === undefined ? undefined : Math.max(0, now - startedAt))
  const time = $derived(status === "running" ? formatDuration(elapsed) : formatDuration(duration))
  const hasOutput = $derived(output !== undefined && output !== null && output !== "")
</script>

<ToolCallTrigger>
  <ToolCallIcon />
  <ToolCallTitle>{title || name}</ToolCallTitle>
  {#if title && name}
    <ToolCallName>{name}</ToolCallName>
  {/if}
  <span class="ms-auto flex shrink-0 items-center gap-2 ps-1">
    {#if status === 'approval'}
      <Badge variant="outline">
        <ToolCallStatusText />
      </Badge>
    {:else if status !== 'done' && status !== 'running'}
      <ToolCallStatusText />
    {/if}
    {#if status === 'running'}
      <span class="sr-only">
        <ToolCallStatusText />
      </span>
    {/if}
    {#if time && (status === 'done' || status === 'running')}
      <ToolCallDuration>{time}</ToolCallDuration>
    {/if}
  </span>
</ToolCallTrigger>
<ToolCallContent>
  {#if input !== undefined}
    <ToolCallSection kind="input">
      <ToolCallLabel>Input</ToolCallLabel>
      <ToolCallValue value={input} />
    </ToolCallSection>
  {/if}
  {#if status === 'error' && error}
    <ToolCallSection kind="error">
      <ToolCallLabel>Error</ToolCallLabel>
      <ToolCallError>{error}</ToolCallError>
    </ToolCallSection>
  {:else if hasOutput}
    <ToolCallSection kind="output">
      <ToolCallLabel>Output</ToolCallLabel>
      <ToolCallValue value={output} />
    </ToolCallSection>
  {:else if status === 'running' || status === 'pending' || status === 'approval'}
    <ToolCallSection kind="output">
      <ToolCallLabel>Output</ToolCallLabel>
      <p class="text-[12.5px] text-[color:var(--tool-call-muted,var(--muted-foreground))]">{status === "approval" ? "Waits for your approval." : status === "pending" ? "Not started yet." : "Waiting for the tool…"}</p>
    </ToolCallSection>
  {/if}
</ToolCallContent>
