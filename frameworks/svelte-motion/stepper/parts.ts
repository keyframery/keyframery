import { createParts } from "@ui-sdk/svelte/primitive"

import { stepper } from "$lib/components/keyframery/core/stepper-core"

export const parts = createParts(stepper, {
  root: "div",
  list: "ol",
  item: "li",
  step: "button",
  indicator: "span",
  title: "span",
  description: "span",
  connector: "span",
  panel: "div",
})

/* An indicator or connector without an explicit value belongs to its containing item. */
export const itemValueKey = Symbol("kf-stepper-item")
