<script lang="ts">
  /* The table's filter chips in the reader's language: counts in local digits, the list's changes announced
     and "Clear filter" translated. English keeps the component's own chips. */
  import { CirclePlus } from "@lucide/svelte"
  import { DataTableFilters, useDataTable } from "$lib/components/keyframery/data-table"
  import { parts } from "$lib/components/keyframery/data-table/parts"
  import { Filter, FilterClear, FilterContent, FilterEmpty, FilterInput, FilterList, FilterOption, FilterSeparator, FilterTrigger } from "$lib/components/keyframery/filter"

  import { count, fill } from "./format"
  import { useListAnnouncement, useT } from "./i18n"
  import { icon } from "./kit"

  const api = useDataTable()
  const t = useT()
  const announcement = useListAnnouncement()
  const chosen = (item: { selected: string[]; options: { value: string; label: string }[] }) =>
    item.selected.map((value) => item.options.find((option) => option.value === value)?.label ?? value)
</script>

{#if t.language === "en"}
  <DataTableFilters />
{:else}
  <parts.Filters class="contents">
    {#snippet children(state)}
      {#each state.items as item (item.id)}
        <Filter data-filter={item.id} label={item.title} value={item.selected} comboboxProps={{ announcement: announcement() }}
          options={item.options.map((option) => ({ value: option.value, label: option.label, icon: option.icon as any }))}
          onValueChange={(value, details) => api.setFilter(item.id, value, details?.event ?? new Event("change"))}>
          {#snippet children()}
            <FilterTrigger>
              <CirclePlus {...icon} />
              {item.title}
              {#if item.selected.length}
                <span class="ms-1 border-s border-border ps-2 text-xs">
                  {item.selected.length > 2 ? fill(t("{count} selected"), { count: count(item.selected.length, t.language) }) : chosen(item).join(", ")}
                </span>
              {/if}
            </FilterTrigger>
            <FilterContent>
              <FilterInput aria-label={item.title} placeholder={item.title} />
              <FilterEmpty>{t("No results")}</FilterEmpty>
              <FilterList>
                {#each item.options as option (option.value)}
                  <FilterOption data-value={option.value} value={option.value} label={option.label} icon={option.icon as any}>
                    <span class="flex items-center justify-between gap-2">
                      <span class="truncate">{option.label}</span>
                      <span class="tabular-nums text-muted-foreground">{count(option.count, t.language)}</span>
                    </span>
                  </FilterOption>
                {/each}
                <FilterSeparator class="hidden has-[+[data-slot=combobox-item]]:block" />
                <FilterClear label={t("Clear filter")}>{t("Clear filter")}</FilterClear>
              </FilterList>
            </FilterContent>
          {/snippet}
        </Filter>
      {/each}
    {/snippet}
  </parts.Filters>
{/if}
