import { getContext, onDestroy } from "svelte"
import type { MenuData } from "@ui-sdk/svelte/menu"

type MenuPartKind = "content" | "trigger" | "context"

export interface MenuShared {
  readonly items: MenuData | undefined
  readonly fromPointer: boolean
  register: (kind: MenuPartKind) => () => void
}

export const menuSharedKey = Symbol("kf-menu-shared")

export function useMenuPart(kind: MenuPartKind) {
  const shared = getContext<MenuShared | undefined>(menuSharedKey)
  const unregister = shared?.register(kind)
  if (unregister) onDestroy(unregister)
}
