/* The input group's parts, made once from the core definition (as in the React primitive). */
import { createParts } from "@ui-sdk/svelte/primitive"

import { inputGroup } from "$lib/components/keyframery/core/input-group-core"

export const parts = createParts(inputGroup, { root: "div", addon: "div", text: "span", count: "span" })
