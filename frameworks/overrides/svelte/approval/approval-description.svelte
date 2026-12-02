<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type ApprovalDescriptionProps = PartProps<ComponentProps<typeof parts.Description>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"

  let { class: className, ...rest }: ApprovalDescriptionProps = $props()
  const base = "text-[length:var(--approval-font,13px)] leading-relaxed text-muted-foreground"
</script>

<parts.Description {...rest} class={cn(base, className)} />
