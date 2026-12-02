/* The bubble's and bubble group's parts, made once from the core definitions (as in the React primitive). */
import { createParts } from "@ui-sdk/svelte/primitive"

import { bubble, bubbleGroup } from "$lib/components/keyframery/core/bubble-core"

export const parts = createParts(bubble, { root: "div", content: "div", reactions: "div" })
export const groupParts = createParts(bubbleGroup, { root: "div" })
