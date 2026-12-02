/* The alert's parts, made once from the core definition (as in the React primitive). */
import { createParts } from "@ui-sdk/svelte/primitive"

import { alert } from "$lib/components/keyframery/core/alert-core"

export const parts = createParts(alert, { root: "div", title: "div", description: "div", close: "button" })
