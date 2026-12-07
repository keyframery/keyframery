<script setup lang="ts">
import { Settings2 } from "@lucide/vue"

import { DataTableReset, DataTableSearch, useDataTable } from "@/components/keyframery/data-table"
import { parts } from "@/components/keyframery/data-table/parts"
import { Menu, MenuCheckboxItem, MenuContent, MenuGroup, MenuGroupLabel, MenuItemIndicator, MenuTrigger } from "@/components/keyframery/menu"

import { useT } from "../i18n"
import { icon } from "../kit"
import { tableSearchLabels } from "../table-labels"
import TableFilters from "./TableFilters.vue"

defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{ searchPlaceholder?: string; showView?: boolean }>(), { showView: true })
const t = useT()
const api = useDataTable()
const toggle = (id: string, checked: boolean) => (checked ? api.showColumn(id, new Event("change")) : api.hideColumn(id, new Event("change")))
</script>

<template>
  <parts.Toolbar class="flex flex-wrap items-center gap-2 [--filter-height:var(--data-table-control,2rem)]">
    <DataTableSearch :placeholder="searchPlaceholder ?? t('Search…')" :labels="tableSearchLabels(t, t.language)" />
    <TableFilters />
    <DataTableReset>{{ t("Reset") }}</DataTableReset>
    <div class="ms-auto flex items-center gap-2">
      <slot />
      <parts.View v-if="showView" v-slot="{ state }">
        <Menu>
          <MenuTrigger data-data-table-view="" class="h-[var(--data-table-control,2rem)] @max-[30rem]/data-table:px-2">
            <Settings2 v-bind="icon" />
            <span class="@max-[30rem]/data-table:sr-only">{{ t("View") }}</span>
          </MenuTrigger>
          <MenuContent align="end" class="w-48">
            <MenuGroup>
              <MenuGroupLabel>{{ t("Toggle columns") }}</MenuGroupLabel>
              <MenuCheckboxItem v-for="column in state.columns" :key="column.id" :value="column.id" :checked="column.visible"
                @checked-change="(checked: boolean) => toggle(column.id, checked)">
                {{ column.label }}
                <MenuItemIndicator />
              </MenuCheckboxItem>
            </MenuGroup>
          </MenuContent>
        </Menu>
      </parts.View>
    </div>
  </parts.Toolbar>
</template>
