<script module lang="ts">
  import type { SvelteHTMLElements } from "svelte/elements"
  import type { DataTableColumnLabels } from "./types"

  type OwnProps = {
    id: string
    label: string
    sort: "ascending" | "descending" | "none"
    sortable: boolean
    hideable: boolean
    align?: "start" | "center" | "end"
    labels?: DataTableColumnLabels
  }

  export type DataTableColumnHeaderProps = Omit<SvelteHTMLElements["span"] & { [attribute: `data-${string}`]: unknown }, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* A header that sorts and hides from a small menu: Asc, Desc, Hide. A column that doesn't sort or hide shows its label. */
  import type { MenuActionDetails } from "@ui-sdk/svelte/menu"
  import { Button } from "$lib/components/keyframery/button"
  import { Menu, MenuContent, MenuItem, MenuItemIcon, MenuSeparator, MenuTrigger } from "$lib/components/keyframery/menu"
  import { cn } from "$lib/utils"
  import Icon from "./icon.svelte"
  import { useDataTable } from "./parts"
  let { id, label, sort, sortable, hideable, align, labels }: DataTableColumnHeaderProps = $props()
  const api = useDataTable()
  const SortIcon = $derived(sort === "ascending" ? "ArrowUp" : sort === "descending" ? "ArrowDown" : "ChevronsUpDown")
  const iconClass = $derived(cn("size-3.5 transition-[opacity,rotate] duration-[calc(420ms*var(--kf-speed,1))] ease-spring motion-reduce:transition-none", sort === "none" && "opacity-45"))
  function onAction(value: string, { event }: MenuActionDetails) {
    if (value === "asc") api.setSort(id, "ascending", event)
    else if (value === "desc") api.setSort(id, "descending", event)
    else if (value === "hide") api.hideColumn(id, event)
  }
</script>

{#if !sortable && !hideable}
  <span class="px-0.5">{label}</span>
{:else}
  <Menu {onAction}>
    <MenuTrigger data-data-table-sort={id} aria-label={labels?.trigger?.(label, sort) ?? `${label}, ${sort === 'none' ? 'not sorted' : `sorted ${sort}`}. Sort or hide`} class="-mx-1.5 h-7 gap-1 bg-none px-1.5 text-[12px] font-medium text-[color:inherit] shadow-none dark:bg-none dark:shadow-none data-open:bg-accent">
      {#snippet render({ props, state, children })}
        <Button {...props} variant="ghost" size="sm">{@render children?.(state)}</Button>
      {/snippet}
      {#if align === "end"}<Icon name={SortIcon} class={iconClass} />{label}
      {:else}{label}<Icon name={SortIcon} class={iconClass} />{/if}
    </MenuTrigger>
    <MenuContent align={align === 'end' ? 'end' : 'start'} class="w-36">
      {#if sortable}
        <MenuItem value="asc" data-value="asc">
          <MenuItemIcon>
            <Icon name="ArrowUp" />
          </MenuItemIcon>
          {labels?.ascending ?? "Asc"}
        </MenuItem>
        <MenuItem value="desc" data-value="desc">
          <MenuItemIcon>
            <Icon name="ArrowDown" />
          </MenuItemIcon>
          {labels?.descending ?? "Desc"}
        </MenuItem>
      {/if}
      {#if sortable && hideable}
        <MenuSeparator />
      {/if}
      {#if hideable}
        <MenuItem value="hide" data-value="hide">
          <MenuItemIcon>
            <Icon name="EyeOff" />
          </MenuItemIcon>
          {labels?.hide ?? "Hide"}
        </MenuItem>
      {/if}
    </MenuContent>
  </Menu>
{/if}
