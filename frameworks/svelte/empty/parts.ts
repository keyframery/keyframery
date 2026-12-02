/* The empty state's parts, made once from the core definition (as in the React primitive). */
import { createParts } from "@ui-sdk/svelte/primitive"

import { empty } from "$lib/components/keyframery/core/empty-core"

export const parts = createParts(empty, { root: "div", header: "div", media: "div", title: "div", description: "p", content: "div" })
