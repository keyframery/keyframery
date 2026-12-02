<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type ApprovalTitleProps = PartProps<ComponentProps<typeof parts.Title>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"

  let { class: className, ...rest }: ApprovalTitleProps = $props()
  const base = "min-w-0 truncate text-[length:var(--approval-title-font,14px)] leading-[1.35] font-semibold tracking-tight text-foreground"
</script>

<parts.Title {...rest} class={cn(base, className)} />
