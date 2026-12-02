<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { Button } from "$lib/components/keyframery/button"

  type OwnProps = {
    variant?: "primary" | "ghost" | "destructive" | "default"
    size?: "md" | "sm" | "lg" | "icon-sm" | "icon" | "icon-lg"
  }

  export type AttachmentActionProps = Omit<PartProps<ComponentProps<typeof Button>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* One action: a Keyframery button, ghost and small unless you say otherwise. On a picture tile it sits on a key so it
     reads over the image. Mark it data-action="remove" to remove the attachment with it, or use AttachmentRemove. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, variant, size = "icon-sm", ...rest }: AttachmentActionProps = $props()

  const base = cn(
    "text-[color:var(--attachment-muted,var(--muted-foreground))] hover:text-[color:var(--attachment-ink,var(--foreground))]",
    "group-data-[orientation=vertical]/attachment:bg-background/90 group-data-[orientation=vertical]/attachment:text-[color:var(--attachment-ink,var(--foreground))] group-data-[orientation=vertical]/attachment:backdrop-blur-sm",
    "group-data-[orientation=vertical]/attachment:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-2px_rgb(0_0_0/0.2)]",
    "group-data-[size=xs]/attachment:size-5 group-data-[size=xs]/attachment:rounded-[6px]",
  )
</script>

<Button data-slot="attachment-action" variant={variant ?? 'ghost'} {size} {...rest} class={cn(base, className)} children={content} />
