<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type AttachmentProgressProps = PartProps<ComponentProps<typeof parts.Progress>>
</script>

<script lang="ts">
  /* The upload line along the foot: fills on a spring to progress, fades once the upload is over. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: AttachmentProgressProps = $props()

  const base = "origin-left rtl:origin-right [scale:var(--attachment-progress,0)_1] [transition:scale_calc(620ms*var(--kf-speed,1))_var(--ease-spring),opacity_calc(260ms*var(--kf-speed,1))_var(--ease-house)_calc(200ms*var(--kf-speed,1))] opacity-0 group-data-[status=uploading]/attachment:opacity-100 motion-reduce:[transition:none]! pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-foreground/70"
</script>

<parts.Progress {...rest} class={cn(base, className)} children={content} />
