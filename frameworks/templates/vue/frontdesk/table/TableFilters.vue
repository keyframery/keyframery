<script setup lang="ts">
/* The table's filter chips in the reader's language: counts in local digits, the list's changes announced
   and "Clear filter" translated. English keeps the component's own chips. */
import { CirclePlus } from "@lucide/vue"

import { DataTableFilters, useDataTable } from "@/components/keyframery/data-table"
import { parts } from "@/components/keyframery/data-table/parts"
import { Filter, FilterClear, FilterContent, FilterEmpty, FilterInput, FilterList, FilterOption, FilterSeparator, FilterTrigger } from "@/components/keyframery/filter"

import { count, fill } from "../format"
import { useListAnnouncement, useT } from "../i18n"
import { icon } from "../kit"

const api = useDataTable()
const t = useT()
const announcement = useListAnnouncement()
const setFilter = (id: string, value: string[]) => api.setFilter(id, value, new Event("change"))
const chosen = (item: { selected: string[]; options: { value: string; label: string }[] }) =>
  item.selected.map((value) => item.options.find((option) => option.value === value)?.label ?? value)
</script>

<template>
  <DataTableFilters v-if="t.language === 'en'" />
  <parts.Filters v-else class="contents">
    <template #default="{ state }">
      <Filter
        v-for="item in state.items"
        :key="item.id"
        :data-filter="item.id"
        :label="item.title"
        :value="item.selected"
        :combobox-props="{ announcement }"
        :options="item.options.map((option) => ({ value: option.value, label: option.label, icon: option.icon as any }))"
        @value-change="(value: string[]) => setFilter(item.id, value)"
      >
        <FilterTrigger>
          <CirclePlus v-bind="icon" />
          {{ item.title }}
          <span v-if="item.selected.length" class="ms-1 border-s border-border ps-2 text-xs">
            {{ item.selected.length > 2 ? fill(t("{count} selected"), { count: count(item.selected.length, t.language) }) : chosen(item).join(", ") }}
          </span>
        </FilterTrigger>
        <FilterContent>
          <FilterInput :aria-label="item.title" :placeholder="item.title" />
          <FilterEmpty>{{ t("No results") }}</FilterEmpty>
          <FilterList>
            <FilterOption v-for="option in item.options" :key="option.value" :data-value="option.value" :value="option.value" :label="option.label" :icon="option.icon as any">
              <span class="flex items-center justify-between gap-2">
                <span class="truncate">{{ option.label }}</span>
                <span class="tabular-nums text-muted-foreground">{{ count(option.count, t.language) }}</span>
              </span>
            </FilterOption>
            <FilterSeparator class="hidden has-[+[data-slot=combobox-item]]:block" />
            <FilterClear :label="t('Clear filter')">{{ t("Clear filter") }}</FilterClear>
          </FilterList>
        </FilterContent>
      </Filter>
    </template>
  </parts.Filters>
</template>
