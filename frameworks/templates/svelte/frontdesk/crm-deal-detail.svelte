<script lang="ts">
  import { Plus } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Stepper } from "$lib/components/keyframery/stepper"

  import CrmActivityTimeline from "./crm-activity-timeline.svelte"
  import DealOutcome from "./crm-deal-outcome.svelte"
  import { dealsPath } from "./crm-deal-paths"
  import DealProducts from "./crm-deal-products.svelte"
  import DealStageBadge from "./crm-deal-stage-badge.svelte"
  import { useDealStageMove } from "./crm-deal-stage.svelte"
  import { fill } from "./crm-strings"
  import StepperList from "./localized-stepper-list.svelte"
  import ErrorPage from "./error-page.svelte"
  import { count, date, money } from "./format"
  import { translate, useLanguage, useT } from "./i18n"
  import { Choice, icon, InlineLink, linkLook, PageHeader, pageStack, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"

  let { id }: { id: string } = $props()
  const language = useLanguage()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const stageMove = useDealStageMove()
  let deal = $derived(store.state.deals.find((row) => row.id === id))
  let company = $derived(store.state.companies.find((row) => row.id === deal?.companyId))
  let contact = $derived(store.state.contacts.find((row) => row.id === deal?.contactId))
  let owner = $derived(store.state.team.find((row) => row.id === deal?.ownerId))
  let stage = $derived(store.state.dealStages.find((row) => row.id === deal?.stageId))
  let won = $derived(store.state.dealStages.find((row) => row.kind === "won"))
  let lost = $derived(store.state.dealStages.find((row) => row.kind === "lost"))
  let openStages = $derived(store.state.dealStages.filter((row) => row.kind === "open"))
  let terminal = $derived(stage?.kind === "open" ? won ?? lost : stage)
  let steps = $derived((terminal ? [...openStages, terminal] : openStages).map((row) => ({ value: row.id, label: translate(language(), row.name) })))
  let currentIndex = $derived(steps.findIndex((step) => step.value === deal?.stageId))
  let activityLink = $derived(`/crm/activities?log=1&deal=${encodeURIComponent(id)}`)
  let editable = $derived(can(store.state, "crm:write"))
  let reason = $derived(stage?.kind === "lost" ? deal?.lossReason : deal?.winReason)
  let back = $derived(router.query.get("view") === "table" ? dealsPath + "?view=table" : dealsPath)
  let stageOptions = $derived([
    ...(stage && stage.kind !== "open" ? [{ value: stage.id, label: translate(language(), stage.name), disabled: true }] : []),
    ...openStages.map((row) => ({ value: row.id, label: translate(language(), row.name) })),
  ])

  function changeStage(id: string) {
    const target = openStages.find((row) => row.id === id)
    if (deal && target) stageMove.move(deal, target)
  }
</script>

{#if deal}
  <div class={pageStack}>
    <PageHeader title={deal.name} back={{ to: back, label: t("Deals") }} description={company?.name}>
      {#snippet badges()}<DealStageBadge {stage} />{/snippet}
      {#snippet actions()}
        {#if editable && stage?.kind === "open"}
          {#if lost}<Button onclick={() => { if (deal && lost) stageMove.move(deal, lost) }}>{t("Mark lost")}</Button>{/if}
          {#if won}<Button variant="primary" onclick={() => { if (deal && won) stageMove.move(deal, won) }}>{t("Mark won")}</Button>{/if}
        {/if}
      {/snippet}
    </PageHeader>

    {#if steps.length}
      <Card class="py-4">
        <CardContent class="flex min-w-0 flex-col gap-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <h2 class="text-[15px] font-semibold tracking-tight">{t("Deal stage")}</h2>
            {#if editable && openStages.length}
              <Choice label={t("Change stage")} placeholder={t("Choose an open stage")} value={stage?.id ?? null}
                class="w-44" options={stageOptions} onChange={changeStage} />
            {/if}
          </div>
          <Stepper aria-label={t("Deal stage")} interactive={false} value={deal.stageId} {steps}
            completed={steps.slice(0, Math.max(0, currentIndex)).map((step) => step.value)}
            class="rtl:[&_[data-slot=stepper-step]]:text-start rtl:[&_[data-slot=stepper-connector]]:right-[calc(var(--stepper-size,1.75rem)+10px)] rtl:[&_[data-slot=stepper-connector]]:left-[10px] rtl:[&_[data-slot=stepper-connector]]:after:origin-right">
            <StepperList />
          </Stepper>
          {#if deal.closedAt}
            <div class="border-t border-border pt-3">
              <div class="text-xs tabular-nums text-muted-foreground">{fill(t("Closed {date}"), { date: date(deal.closedAt, language()) })}</div>
              {#if reason}<p class="mt-1 whitespace-pre-wrap wrap-anywhere">{reason}</p>{/if}
            </div>
          {/if}
        </CardContent>
      </Card>
    {/if}

    <div class="grid min-w-0 gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,19rem)]">
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <DealProducts {deal} />
        <Card>
          <CardHeader class="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{#snippet render({ props })}<h2 {...props}>{t("Activities")}</h2>{/snippet}</CardTitle>
            {#if editable && router.canOpen(activityLink) && router.isReady(activityLink)}
              <LinkButton size="sm" link={linkProps(router, activityLink)}><Plus {...icon} />{t("Log activity")}</LinkButton>
            {/if}
          </CardHeader>
          <CardContent><CrmActivityTimeline rows={store.state.activities.filter((row) => row.dealId === id)} /></CardContent>
        </Card>
      </div>
      <aside aria-label={t("Deal facts")} class="row-start-1 flex min-w-0 flex-col gap-[var(--fd-gap)] lg:col-start-2">
        <Card>
          <CardHeader><CardTitle>{#snippet render({ props })}<h2 {...props}>{t("Deal value")}</h2>{/snippet}</CardTitle></CardHeader>
          <CardContent>
            <div class="text-2xl font-semibold tracking-tight tabular-nums">{money(deal.value, language())}</div>
            <dl class="mt-3 space-y-2 border-t border-border pt-3">
              <div class="flex flex-wrap justify-between gap-x-3">
                <dt class="text-muted-foreground">{t("Probability")}</dt><dd class="tabular-nums">{fill(t("{number}%"), { number: count(deal.probability, language()) })}</dd>
              </div>
              <div class="flex flex-wrap justify-between gap-x-3">
                <dt class="text-muted-foreground">{t("Expected close")}</dt><dd class="tabular-nums">{date(deal.expectedCloseAt, language())}</dd>
              </div>
              <div class="flex flex-wrap justify-between gap-x-3">
                <dt class="text-muted-foreground">{t("Created")}</dt><dd class="tabular-nums">{date(deal.createdAt, language())}</dd>
              </div>
            </dl>
            {#if deal.notes}<p class="mt-3 border-t border-border pt-3 text-muted-foreground whitespace-pre-wrap wrap-anywhere">{deal.notes}</p>{/if}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{#snippet render({ props })}<h2 {...props}>{t("People and company")}</h2>{/snippet}</CardTitle></CardHeader>
          <CardContent>
            <dl class="flex flex-col gap-3">
              <div>
                <dt class="text-xs text-muted-foreground">{t("Company")}</dt>
                <dd>
                  {#if company}<InlineLink to={`/crm/companies/${encodeURIComponent(company.id)}`} class="text-start whitespace-normal">{company.name}</InlineLink>
                  {:else}{t("No company")}{/if}
                </dd>
              </div>
              <div>
                <dt class="text-xs text-muted-foreground">{t("Contact")}</dt>
                <dd class="mt-1">
                  {#if contact}
                    <span class="flex min-w-0 items-center gap-2">
                      <PersonAvatar person={contact} />
                      <span class="min-w-0">
                        <InlineLink to={`/crm/contacts/${encodeURIComponent(contact.id)}`}>{contact.name}</InlineLink>
                        <Button size="sm" variant="ghost" class={`${linkLook} block text-start text-xs font-normal whitespace-normal wrap-anywhere text-muted-foreground`}>
                          {#snippet render({ props })}<a {...props} href={`mailto:${contact?.email}`}><bdi>{contact?.email}</bdi></a>{/snippet}
                        </Button>
                      </span>
                    </span>
                  {:else}{t("No contact")}{/if}
                </dd>
              </div>
              <div>
                <dt class="text-xs text-muted-foreground">{t("Deal owner")}</dt>
                <dd class="mt-1 flex items-center gap-2"><PersonAvatar person={owner} />{owner?.name ?? t("Unassigned")}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </aside>
    </div>
    {#if stageMove.outcome}<DealOutcome outcome={stageMove.outcome} close={stageMove.close} />{/if}
  </div>
{:else}
  <ErrorPage code="404" />
{/if}
