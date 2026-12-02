<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { NativeSelectOptionPart, optionMotion } from "./parts"

  type OwnProps = { value: string }

  export type NativeSelectOptionProps = Omit<PartProps<ComponentProps<typeof NativeSelectOptionPart>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, value, ...rest }: NativeSelectOptionProps = $props()
</script>

<NativeSelectOptionPart {...rest} {value} class={cn(optionMotion, className)} children={content} />
