<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type ApprovalIconProps = PartProps<ComponentProps<typeof parts.Icon>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"

  let { class: className, children: content, ...rest }: ApprovalIconProps = $props()
  const base = cn(
    "grid size-8 shrink-0 place-items-center rounded-[9px] text-[color:var(--approval-tone)] [&_svg]:size-4",
    "bg-[color-mix(in_oklab,var(--approval-tone)_9%,transparent)] dark:bg-[color-mix(in_oklab,var(--approval-tone)_16%,transparent)]",
    "transition-[color,background-color] duration-[calc(240ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none",
    "group-data-resolved/approval:bg-muted group-data-resolved/approval:text-muted-foreground",
  )
</script>

<parts.Icon {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8 1.75 13 3.6v3.9c0 3.05-2.15 5.25-5 6.75-2.85-1.5-5-3.7-5-6.75V3.6Z" />
        <path d="M8 5.5v2.75M8 10.5v.01" />
      </svg>
    {/if}
  {/snippet}
</parts.Icon>
