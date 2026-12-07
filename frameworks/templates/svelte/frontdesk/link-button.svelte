<script lang="ts">
  /* A Keyframery Button drawn as a real link: `render={<a {...linkProps(router, to)} />}` in React. */
  import type { ComponentProps } from "svelte"

  import { Button } from "$lib/components/keyframery/button"

  let { link, children, ...rest }: Omit<ComponentProps<typeof Button>, "render" | "onclick"> & {
    link: { href: string; onclick: (event: MouseEvent) => void }
  } = $props()
</script>

<Button {...rest} {children} onclick={link.onclick}>
  {#snippet render({ props, state, children: content })}
    <a {...props} href={link.href}>{@render content?.(state)}</a>
  {/snippet}
</Button>
