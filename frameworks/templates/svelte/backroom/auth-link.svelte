<script lang="ts">
  import type { Snippet } from "svelte"
  import { Button, type ButtonProps } from "$lib/components/keyframery/button"
  import { cn } from "$lib/utils"
  import { linkLook } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"

  let { to, children, variant = "ghost", size = "sm", class: className }: {
    to: string
    children: Snippet
    variant?: ButtonProps["variant"]
    size?: ButtonProps["size"]
    class?: string
  } = $props()

  const router = useRouter()
  let link = $derived(linkProps(router, to))
</script>

<Button {variant} {size} class={cn(variant === "ghost" && `${linkLook} font-medium text-foreground`, className)} onclick={link.onclick}>
  {@render children()}
  {#snippet render({ props, state, children: content })}
    <a {...props} href={link.href}>{@render content?.(state)}</a>
  {/snippet}
</Button>
