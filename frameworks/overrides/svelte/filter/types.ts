import type { Component } from "svelte"
import type { FilterOption as FilterOptionData } from "$lib/components/keyframery/core/filter-core"

export type FilterItem = FilterOptionData & { icon?: Component; count?: number }
