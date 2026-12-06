import { createParts } from "@ui-sdk/svelte/primitive"
import { dataTable } from "$lib/components/keyframery/data-table"

export const parts = createParts(dataTable, { content: "div", toolbar: "div", view: "div", footer: "div" })
