<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Item, type ItemProps } from "$lib/components/keyframery/item"
  import { plural } from "./format"
  import { linkProps, useRouter } from "./router.svelte"
  import { lowStock, useStore } from "./store.svelte"

  const router = useRouter()
  const store = useStore()
  let rows = $derived(lowStock(store.state))
  let out = $derived(rows.filter((r) => r.level === "out").length)
  let hasInventory = $derived(router.exists("/inventory"))
  let inventory = $derived(linkProps(router, out && rows.length === out ? "/inventory?show=out" : "/inventory?show=low"))
  type ItemRender = Parameters<NonNullable<ItemProps["render"]>>[0]
</script>

<Card class="min-w-0 gap-3">
  <CardHeader>
    <CardTitle>Stock to watch</CardTitle>
    <CardDescription>{rows.length ? `${plural(out, "variant")} out, ${rows.length - out} running low` : "Every variant is above its low-stock level"}</CardDescription>
    {#if hasInventory}
      <CardAction>
        <Button size="sm" onclick={inventory.onclick}>
          Inventory
          {#snippet render({ props, state, children })}
            <a {...props} href={inventory.href}>{@render children?.(state)}</a>
          {/snippet}
        </Button>
      </CardAction>
    {/if}
  </CardHeader>
  <CardContent class="px-[calc(var(--card-padding,1.25rem)-0.5rem)]">
    <ul class="flex flex-col" aria-label="Stock to watch">
      {#each rows.slice(0, 5) as { product, variant, level } (variant.id)}
        {@const link = linkProps(router, `/inventory?product=${product.id}&show=${level}`)}
        {#snippet renderLink({ props, children, state }: ItemRender)}
          <a {...props} href={link.href} aria-label={`${product.name}, ${variant.size} cm ${variant.finish}, ${level === "out" ? "out of stock" : `${variant.stock} left`}`}>{@render children?.(state)}</a>
        {/snippet}
        <li>
          <Item size="sm" class="gap-3 rounded-[10px] px-2 py-2" onclick={hasInventory ? link.onclick : undefined} render={hasInventory ? renderLink : undefined}>
            <img src={product.photo} alt="" class="size-10 shrink-0 rounded-[9px] object-cover shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)]" />
            <span class="flex min-w-0 flex-1 flex-col gap-1">
              <span class="truncate text-[13px] leading-none font-medium">{product.name}</span>
              <span class="truncate text-[12px] leading-none text-muted-foreground">
                {variant.size} cm · {variant.finish}
              </span>
            </span>
            <span class={`shrink-0 text-[12px] tabular-nums ${level === "out" ? "text-destructive" : "text-muted-foreground"}`}>{level === "out" ? "Out of stock" : `${variant.stock} left`}</span>
          </Item>
        </li>
      {/each}
    </ul>
  </CardContent>
</Card>
