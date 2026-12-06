<script lang="ts">
  import { ArrowLeft } from "@lucide/svelte"
  import { Card, CardContent } from "$lib/components/keyframery/card"

  import CheckoutOrder from "./checkout-order.svelte"
  import { plans as samplePlans, workspacePlanId } from "./data/billing"
  import { useT } from "./i18n"
  import { icon, PageHeader, pageStack } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  let { publicPage = false }: { publicPage?: boolean } = $props()
  const t = useT()
  const router = useRouter()
  const store = useStore()
  let state = $derived(store.state)
  let plans = $derived(publicPage ? samplePlans : state.plans)
  let requestedPlan = $derived(router.query.get("plan"))
  let plan = $derived(plans.find(({ id }) => id === (requestedPlan ?? (publicPage ? workspacePlanId : state.workspacePlanId))))
  let requestedInterval = $derived(router.query.get("interval"))
  let interval = $derived(requestedInterval === "yearly" || requestedInterval === "monthly"
    ? requestedInterval : publicPage ? "monthly" : state.workspacePlanInterval)
  let pricingPath = $derived(`${publicPage ? "/front/pricing" : "/pricing"}?interval=${interval}`)
  let description = $derived(t("Review your plan and try a test payment."))
  let back = $derived({ to: pricingPath, label: t("Pricing") })
  let available = $derived(publicPage || (plan && plan.seats >= state.team.length))
</script>

<div class={publicPage ? "mx-auto flex w-full max-w-[960px] flex-col gap-6 sm:gap-8" : pageStack}>
  {#if publicPage}
    <header>
      <LinkButton variant="ghost" size="sm" class="-ms-2 mb-2" link={linkProps(router, back.to)}>
        <ArrowLeft {...icon} class="rtl:-scale-x-100" />{back.label}
      </LinkButton>
      <h1 data-page-heading tabindex="-1" class="text-[clamp(2rem,5vw,3rem)] leading-tight font-semibold tracking-[-0.045em] outline-none">{t("Checkout")}</h1>
      <p class="mt-2 text-[15px] text-muted-foreground">{description}</p>
    </header>
  {:else}
    <PageHeader title={t("Checkout")} {description} {back} />
  {/if}
  {#if plan && available}
    {#key `${plan.id}/${interval}`}
      <CheckoutOrder {plan} {interval} {pricingPath} {publicPage} />
    {/key}
  {:else}
    <Card>
      <CardContent class="flex flex-wrap items-center justify-between gap-3">
        <p>{t(plan ? "This plan does not have enough seats for your team." : "This plan is unavailable. Choose another plan to continue.")}</p>
        <LinkButton link={linkProps(router, pricingPath)}>{t("Compare plans")}</LinkButton>
      </CardContent>
    </Card>
  {/if}
</div>
