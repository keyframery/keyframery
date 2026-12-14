import { omit, type ComponentProps } from "solid-js"
export * from "./lib/parts/context-menu"

/* Theming: set on a part or its ancestor; unset variables preserve the original theme.
   --context-menu-face: Menu sheet surface (default: --popover).
   --context-menu-ink: Menu text (default: --popover-foreground).
   --context-menu-accent: Row highlight (default: --accent).
   --context-menu-danger: Destructive row text and highlight (default: --destructive).
   --context-menu-radius: Sheet corners (default: 14px).
   --context-menu-item-radius: Row corners (default: 8px).
   --context-menu-row-height: Minimum row height (default: 2rem).
 */

/* Styled context menu: the styled menu (same sheet, rows, highlight and checks) with the
   context-menu unfold from `./lib/parts/context-menu`. */

import { contextMenuMotion } from "./lib/parts/context-menu"
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIcon,
  MenuItemIndicator,
  MenuItems,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
} from "./menu"
import { useSpeedStyle } from "./lib/speed"
import { cn, withClass } from "./lib/utils"

/* UI SDK accepts a class name or a function of state; keep both working. */

const contextTheme = "[--menu-surface:var(--context-menu-face,var(--popover))] [--menu-ink:var(--context-menu-ink,var(--popover-foreground))] [--menu-highlight:var(--context-menu-accent,var(--accent))] [--menu-danger:var(--context-menu-danger,var(--destructive))] [--menu-radius:var(--context-menu-radius,14px)] [--menu-item-radius:var(--context-menu-item-radius,8px)] [--menu-row-height:var(--context-menu-row-height,2rem)]"

function ContextMenuSubContent<Payload = unknown>(input: ComponentProps<typeof MenuSubContent>) {
  const props = omit(input, "class")
  return <MenuSubContent class={withClass(contextTheme, input.class)} {...props} />
}

/* Supply our sheet for the shared menu's data shorthand as well as composed content. */
function ContextMenu(input: ComponentProps<typeof Menu>) {
  const props = omit(input, "children")
  return (
    <Menu {...props}>
      {input.children}
      {props.items ? (
        <MenuContent class={contextTheme} />
      ) : null}
    </Menu>
  )
}

/* Opens right at the pointer, so only a hair of offset. */
function ContextMenuContent<Payload = unknown>(input: ComponentProps<typeof MenuContent>) {
  const props = omit(input, "class", "sideOffset", "style")
  return <MenuContent sideOffset={(input.sideOffset ?? 2)} class={withClass(
    cn(
      contextMenuMotion, contextTheme,
    ),
    input.class,
  )} {...props} style={useSpeedStyle(input.style)} />
}

export {
  ContextMenu,
  MenuCheckboxItem as ContextMenuCheckboxItem,
  ContextMenuContent,
  MenuGroup as ContextMenuGroup,
  MenuGroupLabel as ContextMenuGroupLabel,
  MenuItem as ContextMenuItem,
  MenuItemIcon as ContextMenuItemIcon,
  MenuItemIndicator as ContextMenuItemIndicator,
  MenuItems as ContextMenuItems,
  MenuRadioGroup as ContextMenuRadioGroup,
  MenuRadioItem as ContextMenuRadioItem,
  MenuSeparator as ContextMenuSeparator,
  MenuShortcut as ContextMenuShortcut,
  MenuSub as ContextMenuSub,
  ContextMenuSubContent,
  MenuSubTrigger as ContextMenuSubTrigger,
  MenuContextTrigger as ContextMenuTrigger,
}
