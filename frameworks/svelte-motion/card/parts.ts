/* The card's parts, made once from the core definition (as in the React primitive). */
import { createParts } from "@ui-sdk/svelte/primitive"

import { card } from "$lib/components/keyframery/core/card-core"

export const parts = createParts(card, {
  root: "div",
  header: "div",
  title: "div",
  description: "div",
  action: "div",
  content: "div",
  footer: "div",
})
