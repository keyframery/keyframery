<script lang="ts">
  import { Eye, EyeOff } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Meter, MeterIndicator, MeterTrack } from "$lib/components/keyframery/meter"
  import { ErrorPage } from "./errors"
  import { date, day, money, plural, when } from "./format"
  import { icon, InlineLink, pageStack, PageHeader, PersonAvatar, PrintPhoto } from "./kit"
  import { useRouter } from "./router.svelte"
  import { customerOf, orderByNumber, useStore } from "./store.svelte"
  import ReviewBadge from "./review-badge.svelte"
  import ReplyBox from "./review-reply-box.svelte"
  import Stars from "./review-stars.svelte"
  import { shown, starsLabel } from "./review-format"

  let { id }: { id: string } = $props()
  const store = useStore()
  const { actions } = store
  const router = useRouter()
  let state = $derived(store.state)
  let review = $derived(state.reviews.find((r) => r.id === id))
  let product = $derived(state.products.find((p) => p.id === review?.productId))
  let variant = $derived(product?.variants.find((v) => v.id === review?.variantId))
  let customer = $derived(review ? customerOf(state, review.customerId) : undefined)
  let order = $derived(review ? orderByNumber(state, review.orderNumber) : undefined)
  let line = $derived(order?.lines.find((l) => l.variantId === review?.variantId))
  let delivered = $derived(order?.events.find((e) => e.kind === "delivered"))
  let forPrint = $derived(shown(state).filter((r) => r.productId === review?.productId))
  let printAverage = $derived(forPrint.length ? forPrint.reduce((s, r) => s + r.rating, 0) / forPrint.length : 0)
  let hidden = $derived(review?.status === "hidden")

  function toggleStatus() {
    if (review) actions.setReviewStatus(review.id, hidden ? "published" : "hidden")
  }
</script>

{#if review}
  <div class={pageStack}>
    <PageHeader back={{ to: "/reviews", label: "Back to reviews" }} title={review.title}>
      {#snippet badges()}
        <ReviewBadge review={review} />
      {/snippet}
      {#snippet description()}
        {product?.name} · {starsLabel(review.rating)} · {date(review.createdAt)}
      {/snippet}
      {#snippet actions()}
        <Button onclick={toggleStatus} data-agent-confirm={hidden ? undefined : "Hides a customer's review from the shop"}>
          {#if hidden}
            <Eye {...icon} />
          {:else}
            <EyeOff {...icon} />
          {/if}
          {hidden ? "Publish review" : "Hide from the shop"}
        </Button>
      {/snippet}
    </PageHeader>
    <div class="grid gap-[var(--br-gap)] lg:grid-cols-[minmax(0,1fr)_340px]">
      <Card class="min-w-0 self-start">
        <CardContent class="flex flex-col gap-5">
          <div class="flex items-center gap-3">
            <PersonAvatar person={customer} size="md" />
            <div class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="truncate text-[13px] font-medium">{customer?.name}</span>
              <span class="truncate text-[12px] text-muted-foreground">Verified buyer · {customer?.address.city}, {customer?.address.country}</span>
            </div>
            <span class="shrink-0 text-[12px] text-muted-foreground tabular-nums">{when(review.createdAt)}</span>
          </div>
          <div class="flex flex-col gap-2.5">
            <Stars value={review.rating} size="md" class="-ms-0.5" />
            <p class="text-[15px] leading-[1.6] text-pretty">{review.body}</p>
            {#if hidden}
              <p class="text-[12px] text-muted-foreground">Hidden: only the team sees this review.</p>
            {/if}
          </div>
          <ReplyBox review={review} autoFocus={router.query.get("reply") === "1"} />
        </CardContent>
      </Card>
      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        {#if order}
          <Card>
            <CardHeader>
              <CardTitle>From order</CardTitle>
              <CardDescription>Placed {day(order.createdAt)} {delivered ? ` · delivered ${day(delivered.at)}` : ""}</CardDescription>
              <CardAction>
                <InlineLink to={`/orders/${order.number}`} label={`Order ${order.number}`} class="tabular-nums">#{order.number}</InlineLink>
              </CardAction>
            </CardHeader>
            <CardContent class="flex flex-col gap-4">
              {#if line}
                <div class="flex items-center gap-3">
                  <PrintPhoto src={line.photo} class="size-12" />
                  <div class="flex min-w-0 flex-1 flex-col gap-1">
                    <InlineLink to={`/products/${line.productId}`} class="self-start">{line.name}</InlineLink>
                    <span class="text-[12px] text-muted-foreground">{variant ? `${variant.size} cm · ${variant.finish}` : line.variantTitle}</span>
                  </div>
                  <span class="text-[13px] text-muted-foreground tabular-nums">
                    {line.quantity > 1 ? `${line.quantity} × ` : ""} {money(line.price)}
                  </span>
                </div>
              {/if}
              {#if customer}
                <div class="flex items-center justify-between gap-3 border-t border-border pt-4 text-[13px]">
                  <span class="text-muted-foreground">Customer</span>
                  <InlineLink to={`/customers/${customer.id}`}>{customer.name}</InlineLink>
                </div>
              {/if}
            </CardContent>
          </Card>
        {/if}
        {#if product}
          <Card>
            <CardHeader>
              <CardTitle>{product.name}</CardTitle>
              <CardDescription>
                {forPrint.length ? `${printAverage.toFixed(1)} average from ${plural(forPrint.length, "review")}` : "No reviews in the shop yet"}
              </CardDescription>
            </CardHeader>
            <CardContent class="flex flex-col gap-2.5">
              {#each [5, 4, 3, 2, 1] as n (n)}
                {@const count = forPrint.filter((r) => r.rating === n).length}
                <div class="flex items-center gap-3">
                  <span class="w-12 shrink-0 text-[12px] text-muted-foreground tabular-nums">{starsLabel(n)}</span>
                  <Meter
                    value={count}
                    max={Math.max(1, forPrint.length)}
                    aria-label={`${product.name}, ${starsLabel(n)}, ${count}`}
                    class="min-w-0 flex-1"
                  >
                    <MeterTrack class="h-1.5">
                      <MeterIndicator />
                    </MeterTrack>
                  </Meter>
                  <span class="w-6 shrink-0 text-end text-[12px] tabular-nums">{count}</span>
                </div>
              {/each}
            </CardContent>
          </Card>
        {/if}
      </div>
    </div>
  </div>
{:else}
  <ErrorPage code="404" />
{/if}
