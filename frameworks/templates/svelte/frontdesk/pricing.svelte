<script lang="ts">
  import { ArrowRight, Check } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { cn } from "$lib/utils"

  import { plans as samplePlans } from "./data/billing"
  import FaqAnswers from "./faq-answers.svelte"
  import { count, money, moneyWhole } from "./format"
  import { translate, useLanguage, useT } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack } from "./kit"
  import LinkButton from "./link-button.svelte"
  import PlanComparison from "./plan-comparison.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"

  let { publicPage = false }: { publicPage?: boolean } = $props()
  const language = useLanguage()
  const t = useT()
  const router = useRouter()
  const store = useStore()
  let state = $derived(store.state)
  let plans = $derived(publicPage ? samplePlans : state.plans)
  let selectedInterval = $derived(router.query.get("interval"))
  let interval = $derived(selectedInterval === "yearly" || selectedInterval === "monthly"
    ? selectedInterval : publicPage ? "monthly" : state.workspacePlanInterval)
  let yearly = $derived(interval === "yearly")
  let canCheckout = $derived(publicPage || can(state, "billing:write"))
  let checkoutPath = $derived(publicPage ? "/front/checkout" : "/checkout")
  let description = $derived(t(publicPage
    ? "Compare scheduling plans for a single clinic, a growing practice or a care network."
    : "Compare plans and choose the right capacity for your workspace."))
  let hasSavings = $derived(plans.length > 0 && plans.every((plan) => plan.yearlyPrice === 10 * plan.price))
</script>

{#snippet cycle()}
  <div class="flex flex-wrap items-center gap-2 sm:gap-3">
    <SegmentedControl aria-label={t("Billing cycle")} class={publicPage ? "[--segmented-control-height:2rem]" : undefined}
      value={interval} onValueChange={(value) => {
        if (value === "monthly" || value === "yearly") router.setQuery({ interval: value }, { replace: false })
      }}>
      <SegmentedControlItem value="monthly">{t("Monthly")}</SegmentedControlItem>
      <SegmentedControlItem value="yearly">{t("Yearly")}</SegmentedControlItem>
    </SegmentedControl>
    {#if hasSavings}<p class="text-xs font-medium text-muted-foreground">{t("Save two months with yearly billing")}</p>{/if}
  </div>
{/snippet}

<div class={publicPage ? "flex flex-col gap-8 sm:gap-11" : pageStack}>
  {#if publicPage}
    <header class="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div>
        <h1 data-page-heading tabindex="-1" class="text-[clamp(2rem,5vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.045em] outline-none">{t("Clinic scheduling plans")}</h1>
        <p class="mt-3 max-w-[49ch] text-[15px] leading-6 text-muted-foreground">{description}</p>
      </div>
      {@render cycle()}
    </header>
  {:else}
    <PageHeader title={t("Pricing")} {description} actions={cycle} />
  {/if}

  <div class={cn("grid grid-cols-1 gap-4 md:grid-cols-3", publicPage && "sm:[--card-padding:1.5rem]")}>
    {#each plans as plan (plan.id)}
      {@const currentPlan = !publicPage && plan.id === state.workspacePlanId}
      {@const currentCycle = currentPlan && interval === state.workspacePlanInterval}
      {@const canFit = publicPage || plan.seats >= state.team.length}
      {@const highlighted = publicPage ? plan.id === "growth" : currentPlan}
      {@const amount = yearly ? plan.yearlyPrice : plan.price}
      {@const formatted = amount % 100 === 0 ? moneyWhole(amount, language()) : money(amount, language())}
      {@const [before, after] = t(yearly ? "{amount} per year" : "{amount} per month").split("{amount}")}
      {@const target = checkoutPath + "?" + new URLSearchParams({ plan: plan.id, interval })}
      <Card class={cn("min-w-0 gap-5 border", highlighted
        ? "border-[#9abeb2] [--card-face:#f3f8f6] dark:border-[#41695d] dark:[--card-face:#192521]"
        : "border-transparent")}>
        <CardHeader>
          <div class="flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1">
            <CardTitle class="text-[17px]">
              {#snippet render({ props })}<h2 {...props}>{plan.name}</h2>{/snippet}
            </CardTitle>
            {#if currentPlan}<Badge variant="outline">{t("Current plan")}</Badge>{/if}
          </div>
          <CardDescription class="md:min-h-10">{translate(language(), plan.description)}</CardDescription>
        </CardHeader>
        <CardContent class="flex flex-1 flex-col gap-4">
          <div class="flex flex-wrap items-baseline gap-x-1.5 text-muted-foreground">
            {#if before}<span>{before}</span>{/if}
            <bdi class="text-3xl leading-none font-semibold tracking-tight text-foreground tabular-nums">{formatted}</bdi>
            {#if after}<span>{after.trim()}</span>{/if}
          </div>
          <p class="border-t border-border pt-4 text-[13px] font-medium">{t("{count} team seats").replace("{count}", count(plan.seats, language()))}</p>
          <ul class="flex flex-col gap-2.5 text-[13px]">
            {#each plan.features as feature (feature)}
              <li class="flex items-start gap-2 leading-5">
                <Check {...icon} class="mt-0.5 shrink-0 text-[#3c6c5d] dark:text-[#a4cbbb]" />
                <span>{translate(language(), feature)}</span>
              </li>
            {/each}
          </ul>
        </CardContent>
        {#if canCheckout}
          <CardFooter class="flex-col items-stretch gap-2">
            {#if canFit && !currentCycle}
              <LinkButton variant={highlighted ? "primary" : "default"} size={publicPage ? "lg" : "md"} link={linkProps(router, target)}>
                {t("Choose {plan}").replace("{plan}", plan.name)}
                <ArrowRight {...icon} class="rtl:-scale-x-100" />
              </LinkButton>
            {:else}
              <Button type="button" disabled>{t(canFit ? "Current plan" : "Your team needs more seats.")}</Button>
            {/if}
          </CardFooter>
        {/if}
      </Card>
    {/each}
  </div>

  {#if plans.length}<PlanComparison {plans} />{/if}
  {#if publicPage}
    <section aria-labelledby="fd-pricing-questions" class="grid gap-4 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-12">
      <div class="flex flex-col items-start gap-2">
        <h2 id="fd-pricing-questions" class="text-lg font-semibold tracking-tight">{t("Billing questions")}</h2>
        <p class="max-w-xs text-[13px] leading-relaxed text-muted-foreground">{t("What clinics ask before they choose a plan. Anything else is answered in the help center.")}</p>
        <InlineLink to="/front/help-center" class="text-[13px]">{t("Browse the help center")}</InlineLink>
      </div>
      <FaqAnswers questions={state.faqs.filter(({ categoryId }) => categoryId === "account-billing")} />
    </section>
  {:else}
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-border px-4 py-3 text-[13px] sm:px-5">
      <span class="text-muted-foreground">{t("Have a question about your plan?")}</span>
      <InlineLink to="/faq">{t("FAQ")}</InlineLink>
    </div>
  {/if}
</div>
