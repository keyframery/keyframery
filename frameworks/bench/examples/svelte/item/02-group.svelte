<script lang="ts">
// A list of links
// Inside `ItemGroup`, rows rendered as links share one highlight that glides to the row under the
// pointer or the keyboard focus. Rows arrive one after another when the list mounts.

import { ChevronRight } from "@lucide/svelte"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "$lib/components/keyframery/item"

const settings = [
  { href: "#profile", title: "Profile", description: "Name, photo and the email we write to" },
  { href: "#billing", title: "Billing", description: "Visa ending 4242, renews 3 December" },
  { href: "#sessions", title: "Signed-in devices", description: "This MacBook and an iPhone" },
]
</script>

<ItemGroup aria-label="Account" class="w-full max-w-[400px]">
  {#each settings as s, i (s.href)}
    {#if i > 0}
      <ItemSeparator />
    {/if}
    <Item size="sm">
      <ItemContent>
        <ItemTitle>{s.title}</ItemTitle>
        <ItemDescription>{s.description}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <ChevronRight />
      </ItemActions>
      {#snippet render({ props, children, state })}
        <a {...props} href={s.href}>
          {@render children?.(state)}
        </a>
      {/snippet}
    </Item>
  {/each}
</ItemGroup>
