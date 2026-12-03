<script lang="ts">
  import { Avatar, AvatarFallback, AvatarImage } from "$lib/components/keyframery/avatar"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"
  import OrderStatusBadges from "./dashboard-order-status-badges.svelte"
  import type { Order } from "./data"
  import { ago, initials, money, plural } from "./format"
  import { linkLook } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { CHANNEL_LABEL, customerOf, useStore } from "./store.svelte"

  let { orders }: { orders: Order[] } = $props()
  const router = useRouter()
  const store = useStore()
  let all = $derived(linkProps(router, "/orders"))
</script>

<Card class="min-w-0 gap-3">
  <CardHeader>
    <CardTitle>Recent orders</CardTitle>
    <CardDescription>The six newest, from every channel</CardDescription>
    {#if router.exists("/orders")}
      <CardAction>
        <Button size="sm" onclick={all.onclick}>
          All orders
          {#snippet render({ props, state, children })}
            <a {...props} href={all.href}>{@render children?.(state)}</a>
          {/snippet}
        </Button>
      </CardAction>
    {/if}
  </CardHeader>
  <CardContent class="overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
    <Table aria-label="Recent orders" class="w-full min-w-[640px] [--table-height:var(--br-row-tall,3.5rem)]">
      <TableHeader>
        <TableRow>
          <TableHead class="text-start">Order</TableHead>
          <TableHead class="text-start">Customer</TableHead>
          <TableHead class="hidden text-start md:table-cell">Channel</TableHead>
          <TableHead class="text-start">Status</TableHead>
          <TableHead class="text-end">Total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {#each orders as o (o.number)}
          {@const c = customerOf(store.state, o.customerId)}
          {@const to = `/orders/${o.number}`}
          {@const link = linkProps(router, to)}
          {@const items = o.lines.reduce((n, l) => n + l.quantity, 0)}
          <TableRow>
            <TableCell>
              <div class="flex flex-col gap-1">
                {#if router.exists(to)}
                  <Button variant="ghost" size="sm" class={`${linkLook} self-start`} onclick={link.onclick}>
                    #{o.number}
                    {#snippet render({ props, state, children })}
                      <a {...props} href={link.href}>{@render children?.(state)}</a>
                    {/snippet}
                  </Button>
                {:else}
                  <span class="text-[13px] leading-none font-semibold tabular-nums">#{o.number}</span>
                {/if}
                <span class="text-[12px] leading-none text-muted-foreground tabular-nums">{ago(o.createdAt)}</span>
              </div>
            </TableCell>
            <TableCell>
              <div class="flex min-w-0 items-center gap-2.5">
                <Avatar size="sm">
                  {#if c?.avatar}<AvatarImage src={c.avatar} alt="" />{/if}
                  <AvatarFallback>{initials(c?.name ?? "")}</AvatarFallback>
                </Avatar>
                <div class="flex min-w-0 flex-col gap-1">
                  <span class="truncate text-[13px] leading-none font-medium">{c?.name}</span>
                  <span class="truncate text-[12px] leading-none text-muted-foreground">{c?.company ?? `${c?.address.city}, ${c?.address.country}`}</span>
                </div>
              </div>
            </TableCell>
            <TableCell class="hidden text-muted-foreground md:table-cell">{CHANNEL_LABEL[o.channel]}</TableCell>
            <TableCell><OrderStatusBadges order={o} /></TableCell>
            <TableCell class="text-end">
              <div class="flex flex-col items-end gap-1">
                <span class="text-[13px] leading-none font-medium tabular-nums">{money(o.total)}</span>
                <span class="text-[12px] leading-none text-muted-foreground">{plural(items, "item")}</span>
              </div>
            </TableCell>
          </TableRow>
        {/each}
      </TableBody>
    </Table>
  </CardContent>
</Card>
