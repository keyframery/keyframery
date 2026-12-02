/* The direction's parts, made once from the core definition (as in the React primitive). */
import { createParts } from "@ui-sdk/svelte/primitive"

import { direction } from "$lib/components/keyframery/core/direction-core"

export const parts = createParts(direction, { root: "div", toggle: "button" })
