<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type SidebarProps = PartProps<ComponentProps<typeof parts.Root>>
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { sidebar } from "$lib/components/keyframery/core/sidebar-core"
  import { cn } from "$lib/utils"
  import { scrimClass, sidebarClass, type parts } from "./parts"

  let { class: className, ...rest }: SidebarProps = $props()
  const scrim = usePart(sidebar, "scrim")
  const root = usePart(sidebar, "root")
</script>

{#if scrim.present}<Part tag="div" part={scrim} props={{ class: scrimClass }} />{/if}
{#if root.present}<Part tag="aside" part={root} props={{ ...rest, class: cn(sidebarClass, className) }} />{/if}

<style>
  @keyframes -global-kf-sidebar-badge { from { scale: .6; opacity: 0 } }
</style>
