/* The breadcrumb's parts, made once from the core definition (as in the React primitive). */
import { createParts } from "@ui-sdk/svelte/primitive"

import { breadcrumb } from "$lib/components/keyframery/core/breadcrumb-core"

export const parts = createParts(breadcrumb, {
  root: "nav",
  list: "ol",
  item: "li",
  link: "a",
  page: "span",
  separator: "li",
  ellipsis: "span",
})
