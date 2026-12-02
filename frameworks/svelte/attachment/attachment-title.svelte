<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type AttachmentTitleProps = PartProps<ComponentProps<typeof parts.Title>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: AttachmentTitleProps = $props()

  const base = "block max-w-full min-w-0 truncate text-[length:var(--attachment-font,13px)] leading-none font-medium group-data-[size=xs]/attachment:text-[12px]"
</script>

<parts.Title {...rest} class={cn(base, className)} children={content} />
