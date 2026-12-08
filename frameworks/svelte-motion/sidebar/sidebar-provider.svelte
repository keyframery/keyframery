<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps, SpeedProps } from "$lib/keyframery"
  import type { SidebarOptions } from "$lib/components/keyframery/core/sidebar-core"

  export type SidebarProviderProps = SidebarOptions & PartProps<SdkProps<"div", StateOf<typeof sidebar, "provider">>> & SpeedProps
</script>

<script lang="ts">
  import { Part, usePart, usePrimitive } from "@ui-sdk/svelte/primitive"
  import { setContext } from "svelte"
  import { sidebar } from "$lib/components/keyframery/core/sidebar-core"
  import { useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import { providerClass } from "./parts"

  let { collapsed = $bindable(), openMobile = $bindable(), defaultCollapsed, defaultOpenMobile, onCollapsedChange, onOpenMobileChange, mobileBreakpoint, speed, style, class: className, ...rest }: SidebarProviderProps = $props()
  const id = $props.id()
  const handle = usePrimitive(sidebar, () => ({
    id, collapsed, openMobile, defaultCollapsed, defaultOpenMobile, mobileBreakpoint,
    onCollapsedChange: (next, details) => {
      onCollapsedChange?.(next, details)
      if (!details.canceled) collapsed = next
    },
    onOpenMobileChange: (next, details) => {
      onOpenMobileChange?.(next, details)
      if (!details.canceled) openMobile = next
    },
  }))
  setContext(sidebar, handle)
  const provider = usePart(handle, "provider")
  const readSpeed = useSpeed(() => speed)
</script>

{#if provider.present}
  <Part tag="div" part={provider} props={{ ...rest, class: cn(providerClass, className), style: withSpeedStyle(style, readSpeed()) }} />
{/if}
