/* The form's parts, made once from the core definition (as in the React primitive). */
import { createParts } from "@ui-sdk/svelte/primitive"

import { form } from "$lib/components/keyframery/core/form-core"

export const parts = createParts(form, { root: "form", submit: "button", status: "p" })
