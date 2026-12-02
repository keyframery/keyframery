/* The aspect ratio's parts, made once from the core definition (as in the React primitive). */
import { createParts } from "@ui-sdk/svelte/primitive"

import { aspectRatio } from "$lib/components/keyframery/core/aspect-ratio-core"

export const parts = createParts(aspectRatio, { root: "div" })
