/* The description list's parts and its copy button, made once from the core definitions (as in the React primitive). */
import { createParts } from "@ui-sdk/svelte/primitive"

import { descriptionList, descriptionListCopy } from "$lib/components/keyframery/core/description-list-core"

export const parts = createParts(descriptionList, { root: "dl", item: "div", term: "dt", details: "dd", value: "span", actions: "span" })
export const copyParts = createParts(descriptionListCopy, { root: "button" })
