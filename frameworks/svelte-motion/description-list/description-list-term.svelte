<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type DescriptionListTermProps = PartProps<ComponentProps<typeof parts.Term>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: DescriptionListTermProps = $props()

  const base = "text-[12px] leading-[1.45] font-medium text-[color:var(--description-list-term,var(--muted-foreground))]"
</script>

<parts.Term {...rest} class={cn(base, className)} children={content} />
