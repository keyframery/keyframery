/* The button group's parts, made once from the core definition (as in the React primitive). */
import { createParts } from "@ui-sdk/svelte/primitive"

import { buttonGroup } from "$lib/components/keyframery/core/button-group-core"

export const parts = createParts(buttonGroup, { root: "div", text: "div" })
