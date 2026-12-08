<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type FilterRootProps = PartProps<ComponentProps<typeof filterParts.Root>> & {
    comboboxProps?: Omit<ComponentProps<typeof Combobox<string, true>>, "value" | "defaultValue" | "onValueChange" | "open" | "onOpenChange" | "query" | "onQueryChange" | "multiple">
  }
</script>

<script lang="ts">
  import { Combobox } from "@ui-sdk/svelte/combobox"
  import { Part, usePart, usePrimitive } from "@ui-sdk/svelte/primitive"
  import { setContext } from "svelte"

  import { filter } from "$lib/components/keyframery/core/filter-core"
  import { filterKey, type FilterContext, type filterParts } from "./primitive"

  let { label, options, value = $bindable(), defaultValue, onValueChange, multiple, open = $bindable(), defaultOpen,
    onOpenChange, comboboxProps, children: content, ...rest }: FilterRootProps = $props()
  const id = $props.id()
  const handle = usePrimitive(filter, () => ({
    id, label, options, value, defaultValue, multiple, open, defaultOpen,
    onValueChange: (next, details) => {
      onValueChange?.(next, details)
      if (!details.canceled) value = next
    },
    onOpenChange: (next, details) => {
      onOpenChange?.(next, details)
      if (!details.canceled) open = next
    },
  }))
  let anchor: HTMLElement | undefined = $state()
  setContext<FilterContext>(filterKey, { handle, getAnchor: () => anchor, setAnchor: (element) => { anchor = element } })
  setContext(filter, handle)
  const root = usePart(handle, "root")

  function labelOf(entry: string) {
    return handle.state.options.find((option) => option.value === entry)?.label ?? entry
  }

  function onOpenChangeComplete(isOpen: boolean) {
    comboboxProps?.onOpenChangeComplete?.(isOpen)
    const active = typeof document === "undefined" ? undefined : document.activeElement
    if (!isOpen && (!active || active === document.body)) anchor?.focus()
  }
</script>

{#snippet children(state: typeof root.state)}
  <Combobox
    multiple loop autoHighlight itemToLabel={labelOf}
    {...comboboxProps}
    value={state.value}
    onValueChange={(next, details) => handle.api.choose(next, details)}
    open={state.open}
    onOpenChange={(next, details) => handle.api.setOpen(next, details)}
    query={state.query}
    onQueryChange={(next) => handle.api.search(next)}
    {onOpenChangeComplete}
  >
    {@render content?.(state)}
  </Combobox>
{/snippet}
{#if root.present}<Part tag="div" part={root} props={{ ...rest, children }} />{/if}
