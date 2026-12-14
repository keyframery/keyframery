import { type ComponentProps } from "@solidjs/web"
import { omit } from "solid-js"
/* An animated chat message, on UI SDK's core. UI SDK ships no message, so the behaviour is defined in
   `../../../src/components/core/message` with `definePrimitive` and rendered here. This file adds motion only.
   Colours, radii, shadows and spacing stay yours (style `data-align`).

   - Rise: a new message's header, content and footer rise into place one after another
     (Cascade), the header first and the footer, with its "Read" or time, last.
   - The avatar pops in with `ease-pop` as the first line lands.
   Bubbles inside a message pop by themselves (see `../bubble`). */

import { createParts } from "@ui-sdk/solid/primitive"

import { message, messageGroup } from "../../../src/components/core/message"
import { cn, withClass } from "./utils"

const {
  Root: MessageRoot,
  Avatar: MessageAvatarPart,
  Content: MessageContentPart,
  Header: MessageHeaderPart,
  Footer: MessageFooterPart,
} = createParts(message, { root: "div", avatar: "div", content: "div", header: "div", footer: "div" })
const { Root: MessageGroupRoot } = createParts(messageGroup, { root: "div" })

/* Rise: what each line does while its message has `data-starting-style`. Only opacity, translate
   and filter transition, and nothing transitions during that first frame. The blur, the stagger and
   all but 8px of the rise scale with --kf-flourish; at 0 a new message fades up 8px as one. */
const rise = cn(
  "transition-[opacity,translate,filter] duration-[calc(460ms*var(--kf-speed,1))] ease-spring",
  "group-data-starting-style/message:translate-y-[calc(8px+4px*var(--kf-flourish,1))] group-data-starting-style/message:opacity-0 group-data-starting-style/message:blur-[calc(4px*var(--kf-flourish,1))]",
  "group-data-starting-style/message:transition-none motion-reduce:transition-none!",
)

function MessageGroup(inputProps: ComponentProps<typeof MessageGroupRoot>) {
  const props = omit(inputProps, "class")
  return <MessageGroupRoot class={inputProps.class} {...props} />
}

function Message(inputProps: ComponentProps<typeof MessageRoot>) {
  const props = omit(inputProps, "class")
  return <MessageRoot class={withClass("group/message", inputProps.class)} {...props} />
}

function MessageAvatar(inputProps: ComponentProps<typeof MessageAvatarPart>) {
  const props = omit(inputProps, "class")
  return (
    <MessageAvatarPart
      class={withClass(
        cn(
          "origin-bottom transition-[scale,opacity] duration-[calc(520ms*var(--kf-speed,1))] ease-pop delay-[calc(60ms*var(--kf-speed,1)*var(--kf-flourish,1))]",
          "group-data-starting-style/message:scale-[calc(0.95-0.45*var(--kf-flourish,1))] group-data-starting-style/message:opacity-0 group-data-starting-style/message:transition-none",
          "motion-reduce:transition-none!",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

function MessageHeader(inputProps: ComponentProps<typeof MessageHeaderPart>) {
  const props = omit(inputProps, "class")
  return <MessageHeaderPart class={withClass(rise, inputProps.class)} {...props} />
}

function MessageContent(inputProps: ComponentProps<typeof MessageContentPart>) {
  const props = omit(inputProps, "class")
  return <MessageContentPart class={withClass(
    cn(
      rise, "delay-[calc(50ms*var(--kf-speed,1)*var(--kf-flourish,1))]",
    ),
    inputProps.class,
  )} {...props} />
}

function MessageFooter(inputProps: ComponentProps<typeof MessageFooterPart>) {
  const props = omit(inputProps, "class")
  return <MessageFooterPart class={withClass(
    cn(
      rise, "delay-[calc(320ms*var(--kf-speed,1)*var(--kf-flourish,1))]",
    ),
    inputProps.class,
  )} {...props} />
}

export { Message, MessageAvatar, MessageContent, MessageFooter, MessageGroup, MessageHeader }
