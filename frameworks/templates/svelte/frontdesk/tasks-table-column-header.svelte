<script lang="ts">
  import { ArrowDown, ArrowUp, ChevronsUpDown, EyeOff } from "@lucide/svelte"
  import type { MenuActionDetails } from "@ui-sdk/svelte/menu"
  import { Button } from "$lib/components/keyframery/button"
  import { useDataTable } from "$lib/components/keyframery/data-table"
  import { Menu, MenuContent, MenuItem, MenuItemIcon, MenuSeparator, MenuTrigger } from "$lib/components/keyframery/menu"
  import { cn } from "$lib/utils"

  import { fill } from "./format"
  import { useT } from "./i18n"
  import { icon } from "./kit"

  let { id, label, sort, sortable, hideable, align }: {
    id: string; label: string; sort: "ascending" | "descending" | "none";
    sortable: boolean; hideable: boolean; align?: "start" | "center" | "end"
  } = $props()

  const api = useDataTable()
  const t = useT()
  let SortIcon = $derived(sort === "ascending" ? ArrowUp : sort === "descending" ? ArrowDown : ChevronsUpDown)
  let sortLabel = $derived(t(sort === "ascending" ? "Sorted ascending" : sort === "descending" ? "Sorted descending" : "Not sorted"))
  let iconClass = $derived(cn("size-3.5 transition-[opacity,rotate] duration-[calc(420ms*var(--kf-speed,1))] ease-spring motion-reduce:transition-none", sort === "none" && "opacity-45"))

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
    <MenuTrigger data-data-table-sort={id} aria-label={fill(t("{column}, {sort}. Column options"), { column: label, sort: sortLabel })}
      class="-mx-1.5 h-7 gap-1 bg-none px-1.5 text-[12px] font-medium text-[color:inherit] shadow-none dark:bg-none dark:shadow-none data-open:bg-accent">
      {#snippet render({ props, state, children })}
        <Button {...props} variant="ghost" size="sm">{@render children?.(state)}</Button>
      {/snippet}
      {#if align === "end"}<SortIcon {...icon} class={iconClass} />{label}
      {:else}{label}<SortIcon {...icon} class={iconClass} />{/if}
    </MenuTrigger>
    <MenuContent align={align === "end" ? "end" : "start"} class="w-36">
      {#if sortable}
        <MenuItem value="asc" data-value="asc"><MenuItemIcon><ArrowUp {...icon} /></MenuItemIcon>{t("Asc")}</MenuItem>
        <MenuItem value="desc" data-value="desc"><MenuItemIcon><ArrowDown {...icon} /></MenuItemIcon>{t("Desc")}</MenuItem>
      {/if}
      {#if sortable && hideable}<MenuSeparator />{/if}
      {#if hideable}<MenuItem value="hide" data-value="hide"><MenuItemIcon><EyeOff {...icon} /></MenuItemIcon>{t("Hide")}</MenuItem>{/if}
    </MenuContent>
  </Menu>
{/if}
