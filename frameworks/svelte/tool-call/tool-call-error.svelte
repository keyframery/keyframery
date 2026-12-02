<script module lang="ts">
  import type { SvelteHTMLElements } from "svelte/elements"

  export type ToolCallErrorProps = SvelteHTMLElements["p"] & { [attribute: `data-${string}`]: unknown }
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: ToolCallErrorProps = $props()
</script>

<p
  data-slot="tool-call-error"
  {...rest}
  class={cn(
    "rounded-[10px] px-3 py-2 text-[12.5px] leading-relaxed text-[color:var(--tool-call-error,var(--destructive))]",
    "bg-[color-mix(in_oklab,var(--tool-call-error,var(--destructive))_7%,transparent)] dark:bg-[color-mix(in_oklab,var(--tool-call-error,var(--destructive))_12%,transparent)]",
    className,
  )}
>
  {@render content?.()}
</p>
