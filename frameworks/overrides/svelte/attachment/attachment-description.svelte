<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type AttachmentDescriptionProps = PartProps<ComponentProps<typeof parts.Description>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: AttachmentDescriptionProps = $props()

  const base = "block max-w-full min-w-0 truncate text-[11.5px] leading-none text-[color:var(--attachment-muted,var(--muted-foreground))] tabular-nums group-data-[status=error]/attachment:text-destructive group-data-[size=xs]/attachment:hidden"
</script>

<parts.Description {...rest} class={cn(base, className)} children={content} />
