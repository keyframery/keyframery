<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import type { parts } from "./parts"

  export type SidebarMenuButtonProps = PartProps<ComponentProps<typeof parts.MenuButton>> & { href?: string }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { sidebar } from "$lib/components/keyframery/core/sidebar-core"
  import { cn } from "$lib/utils"
  import { menuButtonClass } from "./parts"

  let { id, href, isActive, tooltip, class: className, ...rest }: SidebarMenuButtonProps = $props()
  const item = usePart(sidebar, "menu-button", () => ({ id, href, isActive, tooltip }))
</script>

{#if item.present}
  <Part tag={href === undefined ? "button" : "a"} part={item} props={{ ...rest, id, href, class: cn(menuButtonClass, className) }} />
{/if}
