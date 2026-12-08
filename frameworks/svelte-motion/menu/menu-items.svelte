<script module lang="ts">
  import type { MenuData, MenuDataItem } from "@ui-sdk/svelte/menu"

  export type MenuItemsProps = { items: MenuData }

  function normalize(entry: MenuData[number]): MenuDataItem {
    return typeof entry === "string" ? { value: entry, label: entry } : entry
  }

  function keyFor(item: MenuDataItem, index: number) {
    if ("value" in item && (item.type === undefined || item.type === "item" || item.type === "checkbox")) {
      return item.value
    }
    if (item.type === "radio-group") return item.name
    return `${item.type}-${index}`
  }
</script>

<script lang="ts">
  import MenuCheckboxItem from "./menu-checkbox-item.svelte"
  import MenuGroup from "./menu-group.svelte"
  import MenuGroupLabel from "./menu-group-label.svelte"
  import MenuItem from "./menu-item.svelte"
  import MenuItemIndicator from "./menu-item-indicator.svelte"
  import MenuItems from "./menu-items.svelte"
  import MenuRadioGroup from "./menu-radio-group.svelte"
  import MenuRadioItem from "./menu-radio-item.svelte"
  import MenuSeparator from "./menu-separator.svelte"
  import MenuSub from "./menu-sub.svelte"
  import MenuSubContent from "./menu-sub-content.svelte"
  import MenuSubTrigger from "./menu-sub-trigger.svelte"

  let { items }: MenuItemsProps = $props()
</script>

{#each items.map(normalize) as item, index (keyFor(item, index))}
  {#if item.type === undefined || item.type === "item"}
    <MenuItem value={item.value} disabled={item.disabled} shortcut={item.shortcut} closeOnSelect={item.closeOnSelect} destructive={item.destructive}>
      {item.label}
    </MenuItem>
  {:else if item.type === "separator"}
    <MenuSeparator />
  {:else if item.type === "group"}
    <MenuGroup>
      {#if item.label}<MenuGroupLabel>{item.label}</MenuGroupLabel>{/if}
      <MenuItems items={item.items} />
    </MenuGroup>
  {:else if item.type === "checkbox"}
    <MenuCheckboxItem value={item.value} disabled={item.disabled} checked={item.checked} defaultChecked={item.defaultChecked} closeOnSelect={item.closeOnSelect}>
      {item.label}
      <MenuItemIndicator />
    </MenuCheckboxItem>
  {:else if item.type === "radio-group"}
    <MenuRadioGroup name={item.name} value={item.value} defaultValue={item.defaultValue}>
      {#if item.label}<MenuGroupLabel>{item.label}</MenuGroupLabel>{/if}
      {#each item.items as radio (radio.value)}
        <MenuRadioItem value={radio.value} disabled={radio.disabled}>
          {radio.label}
          <MenuItemIndicator />
        </MenuRadioItem>
      {/each}
    </MenuRadioGroup>
  {:else if item.type === "submenu"}
    <MenuSub>
      <MenuSubTrigger disabled={item.disabled}>{item.label}</MenuSubTrigger>
      <MenuSubContent>
        <MenuItems items={item.items} />
      </MenuSubContent>
    </MenuSub>
  {/if}
{/each}
