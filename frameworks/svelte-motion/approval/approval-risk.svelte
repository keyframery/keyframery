<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type ApprovalRiskProps = PartProps<ComponentProps<typeof parts.Risk>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { Badge } from "$lib/components/keyframery/badge"
  import { parts } from "./parts"

  let { class: className, children: content, ...rest }: ApprovalRiskProps = $props()
  const riskWords = { low: "Low risk", medium: "Medium risk", high: "High risk" } as const
  const base = cn(
    "transition-[opacity,scale] duration-[calc(200ms*var(--kf-speed,1))] ease-house group-data-resolved/approval:pointer-events-none group-data-resolved/approval:scale-[calc(1-0.1*var(--kf-flourish,1))] group-data-resolved/approval:opacity-0 motion-reduce:transition-none",
    "inline-flex",
  )
</script>

<parts.Risk {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    <Badge variant={state.risk === "high" ? "destructive" : "outline"} class="[--badge-ink:var(--approval-accent)]">
      {#if content}{@render content(state)}{:else}{riskWords[state.risk]}{/if}
    </Badge>
  {/snippet}
</parts.Risk>
