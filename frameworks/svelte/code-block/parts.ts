/* The code block's parts, made once from the core definition (as in the React primitive). */
import { createParts } from "@ui-sdk/svelte/primitive"

import { codeBlock } from "$lib/components/keyframery/core/code-block-core"

export const parts = createParts(codeBlock, {
  root: "div",
  header: "div",
  title: "div",
  actions: "div",
  footer: "div",
  copy: "button",
  content: "pre",
  line: "span",
})
