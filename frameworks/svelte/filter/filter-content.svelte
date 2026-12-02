<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type FilterContentProps = PartProps<ComponentProps<typeof ComboboxContent>>
</script>

<script lang="ts">
  import { setContext } from "svelte"
  import { ComboboxContent } from "@ui-sdk/svelte/combobox"
  import { cn } from "$lib/utils"
  import { comboboxContent, filterRollKey, useFilter } from "./primitive"
  import { useInheritedSpeed, withSpeedStyle } from "$lib/keyframery"
  let { align = "start", sideOffset = 6, style, class: className, ...rest }: FilterContentProps = $props()
  const { getAnchor } = useFilter("FilterContent")
  const speed = useInheritedSpeed()
  let countVersion = $state(0)
  setContext(filterRollKey, () => countVersion)

  // The native popover can cancel starting-style transitions already running on its children.
  // Once it is presented, give the existing digit columns one fresh mount if no roll survived.
  function restoreCountRolls(popup: Element) {
    let frame = 0
    function schedule() {
      cancelAnimationFrame(frame)
      if (!popup.hasAttribute("data-open")) return
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          if (!popup.isConnected || !popup.hasAttribute("data-open") ||
              !popup.querySelector("[data-slot=roll-digit][data-digit]") ||
              parseFloat(getComputedStyle(popup).getPropertyValue("--kf-flourish")) === 0 ||
              matchMedia("(prefers-reduced-motion: reduce)").matches) return
          const rolling = popup.getAnimations({ subtree: true }).some((animation) =>
            "transitionProperty" in animation && animation.transitionProperty === "translate" &&
            (animation.effect as KeyframeEffect | null)?.target?.matches("[data-slot=roll-digit]"),
          )
          if (!rolling) countVersion += 1
        })
      })
    }
    schedule()
    const observer = new MutationObserver(schedule)
    observer.observe(popup, { attributeFilter: ["data-open"] })
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }

  const base = cn(
    comboboxContent,
    "group/content flex w-[var(--filter-list-width,15rem)] flex-col overflow-hidden rounded-[14px] bg-[var(--filter-face,var(--popover))] text-[color:var(--filter-ink,var(--popover-foreground))] outline-none",
    "[--list-height:var(--available-height)]",
    "shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-2px_rgb(0_0_0/0.08),0_12px_32px_-8px_rgb(0_0_0/0.18)]",
    "dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),0_12px_32px_-8px_rgb(0_0_0/0.7)]",
  )
</script>

<ComboboxContent anchor={getAnchor()} {align} {sideOffset} {...rest} style={withSpeedStyle(style, speed())} class={cn(base, className)} {@attach restoreCountRolls} />
