<script lang="ts">
  import { Mail, Pencil, Plus, ShoppingBag, X } from "@lucide/svelte"
  import { untrack } from "svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { DescriptionList, DescriptionListActions, DescriptionListCopy, DescriptionListDetails, DescriptionListItem, DescriptionListTerm, DescriptionListValue } from "$lib/components/keyframery/description-list"
  import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Input } from "$lib/components/keyframery/input"
  import { Stat, StatGroup, StatLabel, StatValue } from "$lib/components/keyframery/stat"
  import { Switch } from "$lib/components/keyframery/switch"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import CustomerDialog from "./customer-dialog.svelte"
  import { historyOf } from "./customers"
  import { ErrorPage } from "./errors"
  import { count, date, money, moneyWhole, plural, when } from "./format"
  import { FulfilmentBadge, icon, InlineLink, itemsIn, pageStack, PageHeader, PaymentBadge, PersonAvatar } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  let { id }: { id: string } = $props()
  const store = useStore()
  const { actions } = store
  const router = useRouter()
  const customer = $derived(store.state.customers.find((c) => c.id === id))
  let editing = $state(false)
  let note = $state(untrack(() => customer?.note ?? ""))
  let tag = $state("")
  const h = $derived(historyOf(store.state.orders, id))

  function addTag(event: SubmitEvent) {
    event.preventDefault()
    if (!customer) return
    const t = tag.trim()
    if (t && !customer.tags.some((x) => x.toLowerCase() === t.toLowerCase())) {
      actions.updateCustomer(customer.id, { tags: [...customer.tags, t] }, "Tag added")
    }
    tag = ""
  }
</script>

{#if !customer}
  <ErrorPage code="404" />
{:else}
  {@const person = customer}
  <div class={pageStack}>
    <PageHeader
      back={{ to: "/customers", label: "Back to customers" }}
      title={person.name}
      badges={person.company ? wholesaleBadge : undefined}
      description={`${person.company ? `${person.company} · ` : ""}${person.address.city}, ${person.address.country} · customer since ${date(person.createdAt)}`}
    >
      {#snippet lead()}<PersonAvatar person={person} size="lg" />{/snippet}
      {#snippet actions()}
        <Button>
          {#snippet render({ props, children, state })}
            <a {...props} href={`mailto:${person.email}`}>{@render children?.(state)}</a>
          {/snippet}
          <Mail {...icon} /> Email
        </Button>
        <Button onclick={() => { editing = true }}><Pencil {...icon} /> Edit</Button>
        {#if router.exists("/orders/new")}
          {@const link = linkProps(router, `/orders/new?customer=${person.id}`)}
          <Button variant="primary" onclick={link.onclick}>
            {#snippet render({ props, children, state })}
              <a {...props} href={link.href}>{@render children?.(state)}</a>
            {/snippet}
            <Plus {...icon} /> Create order
          </Button>
        {/if}
      {/snippet}
    </PageHeader>
    {#snippet wholesaleBadge()}<Badge variant="secondary">Wholesale</Badge>{/snippet}

    <StatGroup aria-label={`${person.name} in figures`}>
      <Stat label="Lifetime value" value={h.spent / 100} formatValue={(v) => moneyWhole(Math.round(v * 100))}>
        <StatLabel />
        <StatValue />
      </Stat>
      <Stat label="Orders" value={h.count} formatValue={count}>
        <StatLabel />
        <StatValue />
      </Stat>
      <Stat label="Average order" value={h.average / 100} formatValue={(v) => money(Math.round(v * 100))}>
        <StatLabel />
        <StatValue />
      </Stat>
      <Stat label="Last order" value={h.last ? Math.round((Date.now() - Date.parse(h.last)) / 86_400_000) : 0} formatValue={(v) => (h.last ? (v < 1 ? "Today" : `${plural(v, "day")} ago`) : "None")}>
        <StatLabel />
        <StatValue />
      </Stat>
    </StatGroup>

    <div class="grid gap-[var(--br-gap)] lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <Card class="gap-3">
          <CardHeader>
            <CardTitle>Orders</CardTitle>
            <CardDescription>{plural(h.orders.length, "order")}, newest first</CardDescription>
          </CardHeader>
          <CardContent class="overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
            {#if h.orders.length}
              <Table aria-label={`Orders from ${person.name}`} class="w-full min-w-[560px]">
                <TableHeader>
                  <TableRow>
                    <TableHead class="text-start">Order</TableHead>
                    <TableHead class="text-start">Date</TableHead>
                    <TableHead class="text-start">Status</TableHead>
                    <TableHead class="hidden text-end md:table-cell">Items</TableHead>
                    <TableHead class="text-end">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {#each h.orders.slice(0, 12) as o (o.number)}
                    <TableRow>
                      <TableCell>
                        <InlineLink to={`/orders/${o.number}`} label={`Order ${o.number}`}>#{o.number}</InlineLink>
                      </TableCell>
                      <TableCell class="text-muted-foreground tabular-nums">{when(o.createdAt)}</TableCell>
                      <TableCell>
                        <span class="flex gap-1.5">
                          <PaymentBadge order={o} />
                          <FulfilmentBadge order={o} />
                        </span>
                      </TableCell>
                      <TableCell class="hidden text-end tabular-nums md:table-cell">{itemsIn(o)}</TableCell>
                      <TableCell class="text-end font-medium tabular-nums">{money(o.total)}</TableCell>
                    </TableRow>
                  {/each}
                </TableBody>
              </Table>
            {:else}
              <Empty class="py-8">
                <EmptyHeader>
                  <EmptyTitle>No orders yet</EmptyTitle>
                  <EmptyDescription>Their first order will show here.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            {/if}
          </CardContent>
          {#if h.orders.length > 12 && router.exists("/orders")}
            {@const link = linkProps(router, `/orders?q=${encodeURIComponent(person.email)}`)}
            <CardContent>
              <Button size="sm" onclick={link.onclick}>
                {#snippet render({ props, children, state })}
                  <a {...props} href={link.href}>{@render children?.(state)}</a>
                {/snippet}
                <ShoppingBag {...icon} /> All {count(h.orders.length)} orders
              </Button>
            </CardContent>
          {/if}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Note</CardTitle>
            <CardDescription>Only the team sees it.</CardDescription>
            <CardAction>
              <Button size="sm" disabled={note === person.note} onclick={() => actions.updateCustomer(person.id, { note }, "Note saved")}>Save note</Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <Textarea aria-label="Note about this customer" bind:value={note} rows={3} placeholder="Framing preferences, gallery contact, anything worth remembering" />
          </CardContent>
        </Card>
      </div>

      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <Card>
          <CardHeader><CardTitle>Contact</CardTitle></CardHeader>
          <CardContent>
            <DescriptionList aria-label="Contact">
              <DescriptionListItem>
                <DescriptionListTerm>Email</DescriptionListTerm>
                <DescriptionListDetails>
                  <DescriptionListValue class="truncate">{person.email}</DescriptionListValue>
                  <DescriptionListActions><DescriptionListCopy /></DescriptionListActions>
                </DescriptionListDetails>
              </DescriptionListItem>
              <DescriptionListItem>
                <DescriptionListTerm>Phone</DescriptionListTerm>
                <DescriptionListDetails><DescriptionListValue>{person.phone ?? "Not given"}</DescriptionListValue></DescriptionListDetails>
              </DescriptionListItem>
              <DescriptionListItem>
                <DescriptionListTerm>Address</DescriptionListTerm>
                <DescriptionListDetails>
                  <DescriptionListValue>
                    {[person.address.line1, `${person.address.city} ${person.address.postcode}`.trim(), person.address.country].filter(Boolean).join(", ")}
                  </DescriptionListValue>
                  <DescriptionListActions><DescriptionListCopy /></DescriptionListActions>
                </DescriptionListDetails>
              </DescriptionListItem>
            </DescriptionList>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tags</CardTitle>
            <CardDescription>Group customers in the list and in exports.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-3">
            {#if person.tags.length > 0}
              <ul class="flex flex-wrap gap-1.5" aria-label="Tags">
                {#each person.tags as t (t)}
                  <li>
                    <Badge variant="outline" class="gap-1 pe-0.5">
                      {t}
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove the ${t} tag`}
                        class="size-4 rounded-full [&_svg]:size-3"
                        onclick={() => actions.updateCustomer(person.id, { tags: person.tags.filter((x) => x !== t) }, "Tag removed")}
                      >
                        <X {...icon} />
                      </Button>
                    </Badge>
                  </li>
                {/each}
              </ul>
            {/if}
            <form class="flex gap-2" onsubmit={addTag}>
              <Input aria-label="New tag" placeholder="Add a tag" bind:value={tag} />
              <Button type="submit" disabled={!tag.trim()}>Add</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <label class="flex items-center justify-between gap-4 text-[13px]">
              <span class="flex flex-col gap-0.5">
                <span class="font-medium">Email newsletter</span>
                <span class="text-[12px] text-muted-foreground">{person.marketing ? "Agreed to receive the newsletter." : "Has not agreed to marketing email."}</span>
              </span>
              <Switch checked={person.marketing} onCheckedChange={(next) => actions.updateCustomer(person.id, { marketing: next === true }, next ? "Subscribed to the newsletter" : "Unsubscribed")} />
            </label>
          </CardContent>
        </Card>
      </div>
    </div>
    <CustomerDialog open={editing} onClose={() => { editing = false }} customer={person} />
  </div>
{/if}
