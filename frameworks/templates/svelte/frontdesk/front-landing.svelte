<script lang="ts">
  import { ArrowRight, ArrowUpRight } from "@lucide/svelte"
  import { Card } from "$lib/components/keyframery/card"
  import { cn } from "$lib/utils"

  import { articles, plans } from "./data"
  import DayViewShot from "./day-view-shot.svelte"
  import { count, localeForLanguage, moneyWhole } from "./format"
  import FrontFeatureShot from "./front-feature-shot.svelte"
  import { translate, useLanguage, useT, type Message } from "./i18n"
  import { icon } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"

  const features = [
    { id: "booking", title: "Online booking that fills the right slots", copy: "Patients choose a visit type, a clinician and a time that is really free. Buffers, visit lengths and opening hours are applied for them." },
    { id: "reminders", title: "Reminders patients answer", copy: "Larkspur reminds each patient a day before and records the reply, so the front desk knows who is coming before the doors open." },
    { id: "intake", title: "Intake done before the visit", copy: "Contact details, insurance and consent forms arrive with the booking, and the desk sees what is still missing at a glance." },
    { id: "locations", title: "Every location in one view", copy: "Run several clinics from one workspace. Each location keeps its own hours and calendars, and the day is easy to compare." },
  ] as const
  const steps: { title: Message; copy: Message }[] = [
    { title: "Patients book online", copy: "Share one booking link on your website, in emails or on your clinic's listing." },
    { title: "Larkspur confirms and reminds", copy: "Every booking gets a confirmation and a reminder, and replies update the schedule." },
    { title: "Your team runs the day", copy: "The desk checks patients in, fills gaps from the waitlist and keeps clinicians on time." },
  ]
  const picks = ["create-a-booking-link", "connect-a-calendar", "update-reminders"]
    .map((slug) => articles.find((article) => article.slug === slug)).filter((article) => !!article)
  const language = useLanguage()
  const t = useT()
  let stepNumber = $derived(new Intl.NumberFormat(localeForLanguage(language()), { minimumIntegerDigits: 2 }).format)
  const router = useRouter()
  let [priceBefore, priceAfter] = $derived(t("Plans from {price} a month.").split("{price}"))
  let [before, after] = $derived(t("{amount} per month").split("{amount}"))
</script>

<div class="flex flex-col gap-20 sm:gap-28">
  <section aria-labelledby="fd-landing-heading" class="grid items-center gap-8 sm:gap-12 lg:min-h-[29rem] lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-10 xl:gap-14">
    <div class="flex min-w-0 flex-col items-start">
      <p class="mb-4 text-[13px] font-semibold text-[color:var(--fd-swatch,#187765)] dark:text-[color:var(--fd-accent,#55bdab)]">{t("Clinic scheduling software")}</p>
      <h1 id="fd-landing-heading" data-page-heading tabindex="-1" class="text-[clamp(2.5rem,4.6vw,4.25rem)] leading-[1.02] font-semibold tracking-[-0.045em] text-balance outline-none">{t("Keep your clinic day on schedule.")}</h1>
      <p class="mt-4 max-w-[30rem] text-[16px] leading-relaxed text-pretty text-muted-foreground sm:text-[18px]">{t("Larkspur brings online booking, shared calendars, reminders and intake into one calm workspace for your front desk.")}</p>
      <div class="mt-6 flex flex-wrap items-center gap-2.5">
        <LinkButton variant="primary" size="lg" link={linkProps(router, "/front/pricing")}>{t("See plans")}<ArrowRight {...icon} class="rtl:-scale-x-100" /></LinkButton>
        <LinkButton size="lg" link={linkProps(router, "/")}>{t("Open the demo workspace")}</LinkButton>
      </div>
      <p class="mt-4 text-[13px] text-muted-foreground">{priceBefore}<bdi>{moneyWhole(plans[0].price, language())}</bdi>{priceAfter}</p>
    </div>
    <DayViewShot />
  </section>

  <section aria-labelledby="fd-landing-steps" class="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
    <div>
      <h2 id="fd-landing-steps" class="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{t("How a visit runs on Larkspur")}</h2>
      <p class="mt-3 max-w-[30rem] text-[15px] leading-relaxed text-muted-foreground">{t("From the first click to the check-in, each step updates the same schedule your team works from.")}</p>
    </div>
    <ol class="grid gap-3 sm:grid-cols-3">
      {#each steps as { title, copy }, index (title)}
        <li class="flex flex-col gap-2 border-t border-border pt-4">
          <span class="text-[13px] font-medium text-muted-foreground tabular-nums">{stepNumber(index + 1)}</span>
          <h3 class="text-[16px] font-semibold tracking-tight">{t(title)}</h3>
          <p class="text-[14px] leading-relaxed text-muted-foreground">{t(copy)}</p>
        </li>
      {/each}
    </ol>
  </section>

  <section id="features" aria-labelledby="fd-landing-features" class="flex scroll-mt-6 flex-col gap-8 sm:gap-10">
    <div class="max-w-[40rem]">
      <h2 id="fd-landing-features" class="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{t("From the first booking to the last reminder")}</h2>
      <p class="mt-3 text-[15px] leading-relaxed text-muted-foreground">{t("The tools a front desk reaches for all day, built around one shared schedule.")}</p>
    </div>
    <div class="grid gap-4 md:grid-cols-2">
      {#each features as { id, title, copy } (id)}
        <Card class="gap-0 overflow-hidden p-0">
          <div class="px-5 pt-5 sm:px-7 sm:pt-7">
            <h3 class="text-[17px] font-semibold tracking-tight">{t(title)}</h3>
            <p class="mt-2 max-w-[34rem] text-[14px] leading-relaxed text-muted-foreground">{t(copy)}</p>
          </div>
          <div class="mt-6 flex flex-1 flex-col justify-end bg-muted/45 px-5 pt-5 pb-0 sm:mt-7 sm:px-10 sm:pt-8 dark:bg-muted/25">
            <div class="mx-auto w-full max-w-[24rem] translate-y-px [&_figure>div>div]:rounded-b-none [&_figure>div>div]:border-b-0">
              <FrontFeatureShot kind={id} />
            </div>
          </div>
        </Card>
      {/each}
    </div>
  </section>

  <section aria-labelledby="fd-landing-plans" class="flex flex-col gap-8">
    <div class="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div class="max-w-[36rem]">
        <h2 id="fd-landing-plans" class="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{t("A plan for each stage of your practice")}</h2>
        <p class="mt-3 text-[15px] leading-relaxed text-muted-foreground">{t("Every plan includes online booking, reminders and a shared calendar. Pay monthly, or yearly and save two months.")}</p>
      </div>
      <LinkButton link={linkProps(router, "/front/pricing")}>{t("Compare plans")}<ArrowRight {...icon} class="rtl:-scale-x-100" /></LinkButton>
    </div>
    <ul class="grid gap-3 md:grid-cols-3">
      {#each plans as plan (plan.id)}
        <li>
          <a {...linkProps(router, `/front/checkout?plan=${plan.id}&interval=monthly`)}
            class={cn("group flex h-full flex-col gap-4 rounded-[16px] border p-5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              plan.id === "growth" ? "border-foreground/25 bg-card" : "border-border hover:border-foreground/20")}>
            <span class="flex items-center justify-between gap-3">
              <span class="text-[16px] font-semibold">{plan.name}</span>
              <span class="text-[13px] text-muted-foreground">{t("{count} team seats").replace("{count}", count(plan.seats, language()))}</span>
            </span>
            <span class="text-[13px] leading-relaxed text-muted-foreground">{translate(language(), plan.description)}</span>
            <span class="mt-auto flex items-end justify-between gap-3">
              <span class="flex items-baseline gap-1.5 text-muted-foreground">
                {#if before}<span class="text-[13px]">{before}</span>{/if}
                <bdi class="text-[26px] leading-none font-semibold tracking-tight text-foreground tabular-nums">{moneyWhole(plan.price, language())}</bdi>
                {#if after}<span class="text-[13px]">{after.trim()}</span>{/if}
              </span>
              <span class="inline-flex items-center gap-1 text-[13px] font-medium">
                {t("Choose {plan}").replace("{plan}", plan.name)}
                <ArrowRight {...icon} class="transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
              </span>
            </span>
          </a>
        </li>
      {/each}
    </ul>
  </section>

  <section aria-labelledby="fd-landing-help" class="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
    <div>
      <h2 id="fd-landing-help" class="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{t("Set up in an afternoon")}</h2>
      <p class="mt-3 max-w-[30rem] text-[15px] leading-relaxed text-muted-foreground">{t("Step-by-step guides walk your team through booking links, calendar sync and reminders.")}</p>
      <LinkButton class="mt-6" link={linkProps(router, "/front/help-center")}>{t("Visit the help center")}<ArrowRight {...icon} class="rtl:-scale-x-100" /></LinkButton>
    </div>
    <ul class="flex flex-col border-t border-border">
      {#each picks as article (article.id)}
        <li class="border-b border-border">
          <a {...linkProps(router, `/front/help-center/${article.slug}`)} lang="en"
            class="group flex items-start justify-between gap-6 rounded-[6px] py-5 outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span class="min-w-0">
              <span class="block text-[16px] font-semibold tracking-tight group-hover:underline group-hover:decoration-foreground/30 group-hover:underline-offset-4">{article.title}</span>
              <span class="mt-1 block text-[14px] leading-relaxed text-muted-foreground">{article.summary}</span>
            </span>
            <ArrowUpRight {...icon} class="mt-1 shrink-0 text-muted-foreground rtl:-scale-x-100" />
          </a>
        </li>
      {/each}
    </ul>
  </section>

  <section aria-labelledby="fd-landing-cta" class="flex flex-col items-start gap-6 rounded-[20px] bg-[#133d35] px-6 py-10 text-[#eef8f4] sm:flex-row sm:items-center sm:justify-between sm:px-12 sm:py-14 dark:bg-[#10302a]">
    <div class="max-w-[34rem]">
      <h2 id="fd-landing-cta" class="text-[clamp(1.6rem,3vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.03em] text-balance">{t("Give your front desk a calmer day.")}</h2>
      <p class="mt-3 text-[15px] leading-relaxed text-[#eef8f4]/75">{t("Start with one clinic and add locations as you grow. Change plans or billing cycle at any time.")}</p>
    </div>
    <div class="flex flex-wrap gap-2.5">
      <LinkButton size="lg" class="[--button-face:#ffffff] [--button-ink:#133d35]" link={linkProps(router, "/front/pricing")}>{t("See plans")}<ArrowRight {...icon} class="rtl:-scale-x-100" /></LinkButton>
      <LinkButton size="lg" variant="ghost" class="bg-none! text-[#eef8f4] shadow-none! hover:bg-white/10!" link={linkProps(router, "/front/help-center")}>{t("Visit the help center")}</LinkButton>
    </div>
  </section>
</div>
