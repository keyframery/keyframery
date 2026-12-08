<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { Button } from "$lib/components/keyframery/button"

  export type InputGroupButtonSize = "xs" | "sm" | "icon-xs" | "icon-sm"

  type OwnProps = {
    size?: InputGroupButtonSize
    variant?: "primary" | "ghost" | "destructive" | "default"
    type?: "button" | "submit" | "reset"
  }

  export type InputGroupButtonProps = Omit<PartProps<ComponentProps<typeof Button>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Keyframery's Button, sized for a group: xs (24px) by default, ghost unless you pick a variant. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, size = "xs", variant = "ghost", type = "button", ...rest }: InputGroupButtonProps = $props()


  const buttonSizes: Record<InputGroupButtonSize, { size: "sm" | "icon-sm"; className: string }> = {
    xs: { size: "sm", className: "h-6 rounded-[7px] px-2 text-[12px]" },
    sm: { size: "sm", className: "" },
    "icon-xs": { size: "icon-sm", className: "size-6 rounded-[7px]" },
    "icon-sm": { size: "icon-sm", className: "" },
  }
</script>

<Button {type} {variant} size={buttonSizes[size].size} data-size={size} {...rest} class={cn(buttonSizes[size].className, className)} children={content} />
