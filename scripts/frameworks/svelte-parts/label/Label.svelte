<script module lang="ts">
  import { Label as SdkLabel } from "@ui-sdk/svelte/label"
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type LabelProps = PartProps<ComponentProps<typeof SdkLabel>> & SpeedProps
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"
  import { createAttachmentKey } from "svelte/attachments"
  import { speedValue, useSpeed, withSpeedStyle } from "$lib/keyframery"

  let { class: className, children: content, for: htmlFor, speed, style, ...rest }: LabelProps = $props()
  let node = $state<HTMLElement>()
  let focused = $state(false)
  let invalid = $state(false)

  const classes = @@CLASS(Label)
  const invalidSelector = '[aria-invalid="true"],[data-invalid]'
  const attachment = {
    [createAttachmentKey()](element: HTMLElement) {
      node = element
      return () => { node = undefined }
    },
  }
  useSpeed(() => speed)

  $effect(() => {
    const label = node
    if (!label) return
    const doc = label.ownerDocument
    const control = () => (htmlFor ? doc.getElementById(htmlFor) : null) ?? label
    const readFocus = () => {
      const active = doc.activeElement
      focused = !!active && active !== doc.body && (control().contains(active) || label.contains(active))
    }
    const readInvalid = () => {
      const element = control()
      invalid = element.matches(invalidSelector) || !!element.querySelector(invalidSelector)
    }
    let listening = true
    // Removing a focused element can dispatch focusout while Svelte is updating the DOM.
    const onFocusChange = () => queueMicrotask(() => { if (listening) readFocus() })
    readFocus()
    readInvalid()
    doc.addEventListener("focusin", onFocusChange)
    doc.addEventListener("focusout", onFocusChange)
    const target = htmlFor ? doc.getElementById(htmlFor) : label
    const observer = new MutationObserver(readInvalid)
    if (target) observer.observe(target, { attributes: true, subtree: true, attributeFilter: ["aria-invalid", "data-invalid"] })
    return () => {
      listening = false
      doc.removeEventListener("focusin", onFocusChange)
      doc.removeEventListener("focusout", onFocusChange)
      observer.disconnect()
    }
  })
</script>

<SdkLabel data-focused={focused || undefined} data-invalid={invalid || undefined} {...rest} {...attachment} for={htmlFor} style={withSpeedStyle(style, speedValue(speed))} class={cn(classes, className)} children={content} />
