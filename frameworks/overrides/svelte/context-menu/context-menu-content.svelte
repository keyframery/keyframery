<script module lang="ts">
  import { MenuContent, type MenuContentProps } from "../menu"

  export type ContextMenuContentProps<Payload = unknown> = MenuContentProps<Payload>
</script>

<script lang="ts" generics="Payload = unknown">
  import { cn } from "$lib/utils"
  import { contextMenuMotion, contextTheme } from "./classes"

  let { class: className, sideOffset = 2, ...rest }: ContextMenuContentProps<Payload> = $props()
</script>

<MenuContent {...rest} {sideOffset} class={cn(contextMenuMotion, contextTheme, className)} />
