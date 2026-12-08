<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type ApprovalDetailsProps = PartProps<ComponentProps<typeof parts.Details>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"

  let { class: className, ...rest }: ApprovalDetailsProps = $props()
  const base = "min-w-0 text-[12.5px] text-muted-foreground"
</script>

<parts.Details {...rest} class={cn(base, className)} />
