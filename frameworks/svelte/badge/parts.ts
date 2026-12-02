import { createParts } from "@ui-sdk/svelte/primitive"

import { badge, roll } from "$lib/components/keyframery/core/badge-core"

export const parts = createParts(badge, { root: "span", dot: "span" })
export const rollParts = createParts(roll, { root: "span", digit: "span" })
