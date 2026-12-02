import type { MenuData } from "@ui-sdk/svelte/menu"

export const menubarDataKey = Symbol("kf-menubar-data")
export type MenubarData = {
  readonly items: MenuData | undefined
  place(): () => void
}
