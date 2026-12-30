import { createElement, type ComponentProps } from "react"
import { GuitarLab } from "@/labs/guitar/ui"
import { register } from "../frameworks/web/element.js"

if (typeof customElements !== "undefined") {
  register("kf-guitar", GuitarLab, { boolean: [], number: [], events: [] })
}

// The site passes its controls and the CLI passes the local bridge. Both must
// render inside the element's Guitar provider to share the instrument's state.
export function GuitarElement(props: ComponentProps<typeof GuitarLab>) {
  return createElement("kf-guitar", { props, style: { display: "contents" } })
}
