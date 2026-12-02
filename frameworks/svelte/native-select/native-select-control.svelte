<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { controlMotion, NativeSelectControlPart } from "./parts"

  export type NativeSelectControlProps = PartProps<ComponentProps<typeof NativeSelectControlPart>>
</script>

<script lang="ts">
  /* The <select> itself. Its own text is transparent: the value part draws the label. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: NativeSelectControlProps = $props()
</script>

<NativeSelectControlPart {...rest} class={cn(controlMotion, className)} children={content} />
