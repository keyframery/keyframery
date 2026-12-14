// Composed menus and menus supplied as data use the same styled parts. The SDK owns
// positioning, keyboard navigation, selection and touch-sheet presentation.
import { createContext, createSignal, For, onCleanup, useContext } from "solid-js"
import { Menu as MenuRoot, type MenuData } from "@ui-sdk/solid/menu"
import { Speed, type SpeedProps } from "./lib/speed"
import type { JSX as MenuJSX } from "@solidjs/web"

type MenuProps = Parameters<typeof MenuRoot>[0] & SpeedProps
const MenuContext = createContext<{ items: () => MenuProps["items"]; register: () => void }>()

export function Menu(props: MenuProps) {
  const rest = omit(props, "speed", "items", "children")
  const [placed, setPlaced] = createSignal(0, { ownedWrite: true })
  const context = {
    items: () => props.items,
    register() {
      setPlaced(count => count + 1)
      onCleanup(() => setPlaced(count => count - 1))
    },
  }
  return <Speed speed={props.speed}>
    <MenuContext value={context}>
      <MenuRoot presentation="auto" {...rest}>
        {props.children}
        {props.items && !placed() ? <MenuSheet><MenuItems items={props.items} /></MenuSheet> : null}
      </MenuRoot>
    </MenuContext>
  </Speed>
}

export function MenuContent(props: Parameters<typeof MenuContentPart>[0]) {
  const menu = useContext(MenuContext)
  menu?.register()
  const rest = omit(props, "children")
  return <MenuSheet {...rest}>{props.children ?? (menu?.items() && <MenuItems items={menu.items()!} />)}</MenuSheet>
}

export function MenuItems(props: { items: MenuData }): MenuJSX.Element {
  return <For each={props.items}>{entry => {
    if (typeof entry === "string") return <MenuItem value={entry}>{entry}</MenuItem>
    switch (entry.type) {
      case "separator": return <MenuSeparator />
      case "group": return <MenuGroup>
        {entry.label && <MenuGroupLabel>{entry.label}</MenuGroupLabel>}
        <MenuItems items={entry.items} />
      </MenuGroup>
      case "checkbox": return <MenuCheckboxItem {...omit(entry, "type", "label")}>{entry.label}</MenuCheckboxItem>
      case "radio-group": return <MenuRadioGroup {...omit(entry, "type", "label", "items")}>
        {entry.label && <MenuGroupLabel>{entry.label}</MenuGroupLabel>}
        <For each={entry.items}>{item => <MenuRadioItem value={item.value} disabled={item.disabled}>{item.label}</MenuRadioItem>}</For>
      </MenuRadioGroup>
      case "submenu": return <MenuSub>
        <MenuSubTrigger disabled={entry.disabled}>{entry.label}</MenuSubTrigger>
        <MenuSubContent><MenuItems items={entry.items} /></MenuSubContent>
      </MenuSub>
      default: return <MenuItem {...omit(entry, "type", "label")}>{entry.label}</MenuItem>
    }
  }}</For>
}
