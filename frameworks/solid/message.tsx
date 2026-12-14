import { type ComponentProps } from "@solidjs/web"
import { omit } from "solid-js"
export * from "./lib/message-parts"

/* Theming variables (set on a part or ancestor; absent values preserve the theme):
   --message-face: Incoming bubble surface; default: --muted.
   --message-muted: Sender and receipt; default: text-muted-foreground.
   --message-font: Sender size; default: text-[12px].
   --message-gap: Avatar gap; default: gap-2.5.
   --message-turn-gap: Turn spacing; default: gap-4.
   --message-content-gap: Bubble spacing; default: gap-1.
   --message-avatar-size: Avatar size; default: size-8.
*/

/* A styled chat message: the animated primitive plus the Keyframery look. The avatar sits at the
   foot of the turn, level with the last bubble; your own messages mirror to the other side. */

import {
  Message as MessagePrimitive,
  MessageAvatar as MessageAvatarPrimitive,
  MessageContent as MessageContentPrimitive,
  MessageFooter as MessageFooterPrimitive,
  MessageGroup as MessageGroupPrimitive,
  MessageHeader as MessageHeaderPrimitive,
} from "./lib/message-parts"
import { Speed, type SpeedProps } from "./lib/speed"
import { cn, withClass } from "./lib/utils"

function MessageGroup(inputProps: ComponentProps<typeof MessageGroupPrimitive> & SpeedProps) {
  const props = omit(inputProps, "speed", "class")
  return (
    <Speed speed={inputProps.speed}>
      <MessageGroupPrimitive class={withClass("flex min-w-0 flex-col gap-[var(--message-turn-gap,1rem)]", inputProps.class)} {...props} />
    </Speed>
  )
}

function Message(inputProps: ComponentProps<typeof MessagePrimitive> & SpeedProps) {
  const props = omit(inputProps, "speed", "class")
  return (
    <Speed speed={inputProps.speed}>
      <MessagePrimitive
        class={withClass("relative flex w-full min-w-0 gap-[var(--message-gap,0.625rem)] text-[14px] data-[align=end]:flex-row-reverse", inputProps.class)}
        {...props}
      />
    </Speed>
  )
}

/* A round picture at the foot of the turn. With a footer under the bubbles it rises to stay level
   with the last one. */
function MessageAvatar(inputProps: ComponentProps<typeof MessageAvatarPrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <MessageAvatarPrimitive
      class={withClass(
        cn(
          "flex size-[var(--message-avatar-size,2rem)] shrink-0 items-center justify-center self-end overflow-hidden rounded-full bg-[var(--message-face,var(--muted))] text-[length:var(--message-font,12px)] font-medium text-[color:var(--message-muted,var(--muted-foreground))]",
          "shadow-[0_0_0_1px_rgb(0_0_0/0.06)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]",
          "group-has-data-[slot=message-footer]/message:mb-[22px]",
          "[&_img]:size-full [&_img]:object-cover",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

function MessageContent(inputProps: ComponentProps<typeof MessageContentPrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <MessageContentPrimitive
      class={withClass(
        cn(
          "flex w-full min-w-0 flex-col gap-[var(--message-content-gap,0.25rem)] wrap-break-word",
          "group-data-[align=end]/message:items-end",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

/* The sender and the time, small, above the first bubble. */
function MessageHeader(inputProps: ComponentProps<typeof MessageHeaderPrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <MessageHeaderPrimitive
      class={withClass(
        cn(
          "flex max-w-full min-w-0 items-center gap-1.5 px-1 pb-0.5 text-[length:var(--message-font,12px)] leading-none font-medium text-[color:var(--message-muted,var(--muted-foreground))]",
          "group-data-[align=end]/message:justify-end group-has-data-[variant=ghost]/message:px-0",
          "[&_time]:font-normal [&_time]:tabular-nums",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

/* Read receipts, "Edited", a time: under the last bubble. */
function MessageFooter(inputProps: ComponentProps<typeof MessageFooterPrimitive>) {
  const props = omit(inputProps, "class")
  return (
    <MessageFooterPrimitive
      class={withClass(
        cn(
          "flex h-[18px] max-w-full min-w-0 items-center gap-[var(--message-content-gap,0.25rem)] px-1 text-[11px] leading-none text-[color:var(--message-muted,var(--muted-foreground))] tabular-nums",
          "group-data-[align=end]/message:justify-end group-has-data-[variant=ghost]/message:px-0",
          "[&_svg]:size-3.5 [&_svg]:shrink-0",
        ),
        inputProps.class,
      )}
      {...props}
    />
  )
}

export { Message, MessageAvatar, MessageContent, MessageFooter, MessageGroup, MessageHeader }
