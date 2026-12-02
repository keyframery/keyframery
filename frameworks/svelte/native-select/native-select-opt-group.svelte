<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { NativeSelectOptGroupPart, optionMotion } from "./parts"

  export type NativeSelectOptGroupProps = PartProps<ComponentProps<typeof NativeSelectOptGroupPart>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: NativeSelectOptGroupProps = $props()
</script>

<NativeSelectOptGroupPart {...rest} class={cn(optionMotion, className)} children={content} />
