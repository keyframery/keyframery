<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"
  import { Roll, Stat, StatComparison, StatGroup, StatLabel, StatValue } from "$lib/components/keyframery/stat"

  import { dashboardFormat } from "./dashboard-widgets"
  import type { Company } from "./data"
  import { ErrorPage } from "./errors"
  import { userPath } from "./feed-kit"
  import { count, date } from "./format"
  import { useLanguage, useT, type Message } from "./i18n"
  import { InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"
  import { Fact, Facts, Quiet, Section, useDataText } from "./team-kit"
  import { counted } from "./team-strings"

  let { id }: { id: string } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const dt = useDataText()
  const language = useLanguage()
  const number = (value: number) => count(value, language())
  let format = $derived(dashboardFormat(language()))
  const currency = (value: number) => format.money(value)
  const statusName: Record<Company["status"], Message> = { prospect: "Prospect", customer: "Customer", former: "Former customer" }
  const stageOf = (stageId: string) => store.state.dealStages.find((stage) => stage.id === stageId)
  let company = $derived(store.state.companies.find((row) => row.id === id))
  let companyPath = $derived(`/crm/companies/${encodeURIComponent(id)}`)
  let owner = $derived(store.state.team.find((member) => member.id === company?.ownerId))
  let contacts = $derived(store.state.contacts.filter((contact) => contact.companyId === id))
  let deals = $derived(store.state.deals.filter((deal) => deal.companyId === id))
  let open = $derived(deals.filter((deal) => stageOf(deal.stageId)?.kind === "open"))
  let won = $derived(deals.filter((deal) => stageOf(deal.stageId)?.kind === "won"))
  let address = $derived(company && [company.address.line1, company.address.city, company.address.region, company.address.postcode, company.address.country].filter(Boolean).join(", "))
  let stats = $derived([
    { label: t("Open pipeline"), value: open.reduce((n, deal) => n + deal.value, 0) / 100, format: (n: number) => currency(n * 100), detail: counted(t, open.length, "{count} open deal", "{count} open deals") },
    { label: t("Won"), value: won.reduce((n, deal) => n + deal.value, 0) / 100, format: (n: number) => currency(n * 100), detail: counted(t, won.length, "{count} deal won", "{count} deals won") },
    { label: t("Contacts"), value: contacts.length, format: number, detail: counted(t, company?.size ?? 0, "{count} employee", "{count} employees") },
  ])
</script>

{#snippet actions()}<LinkButton link={linkProps(router, companyPath)}>{t("Open in CRM")}</LinkButton>{/snippet}

{#if company}
  {@const subject = company}
  <div class={pageStack}>
    <PageHeader back={{ to: "/crm/companies", label: t("Companies") }} title={subject.name} actions={router.canOpen(companyPath) && router.isReady(companyPath) ? actions : undefined}>
      {#snippet lead()}<span aria-hidden="true" class="grid size-10 place-items-center rounded-[10px] bg-muted text-[15px] font-semibold">{subject.name.slice(0, 1)}</span>{/snippet}
      {#snippet badges()}<Badge variant={subject.status === "customer" ? "success" : subject.status === "prospect" ? "outline" : "secondary"}>{t(statusName[subject.status])}</Badge>{/snippet}
      {#snippet description()}{dt(subject.industry)} · <bdi>{subject.address.city}</bdi>{/snippet}
    </PageHeader>
    <StatGroup aria-label={t("The company in figures")} gridClassName="grid-cols-1 sm:grid-cols-3">
      {#each stats as item (item.label)}
        <Stat label={item.label} value={item.value} formatValue={item.format} class="[--stat-padding:0.875rem] sm:[--stat-padding:1.25rem]">
          <StatLabel>{item.label}</StatLabel>
          <StatValue class="text-[24px] sm:text-[28px]">{#snippet children(point)}<bdi dir="ltr"><Roll text={point.text} /></bdi>{/snippet}</StatValue>
          <StatComparison class="whitespace-normal">{item.detail}</StatComparison>
        </Stat>
      {/each}
    </StatGroup>
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Section title={t("About")}><p class="max-w-[68ch] text-[14px] leading-relaxed text-pretty" dir="auto">{subject.description}</p></Section>
        <Section title={t("People")}>
          {#if contacts.length}
            <ul class="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {#each contacts as contact (contact.id)}
                <li class="flex min-w-0 items-center gap-2.5 text-[13px]">
                  <PersonAvatar person={contact} />
                  <span class="flex min-w-0 flex-col">
                    <InlineLink to={`/crm/contacts/${encodeURIComponent(contact.id)}`} class="truncate text-start">{contact.name}</InlineLink>
                    <span class="truncate text-[12px] text-muted-foreground">{dt(contact.title)}</span>
                  </span>
                </li>
              {/each}
            </ul>
          {:else}<Quiet>{t("No contacts at this company yet.")}</Quiet>{/if}
        </Section>
        <Section title={t("Deals")}>
          {#if deals.length}
            <ul class="flex flex-col divide-y divide-border">
              {#each deals as deal (deal.id)}
                {@const stage = stageOf(deal.stageId)}
                <li class="flex min-w-0 items-center gap-3 py-2.5 text-[13px] first:pt-0 last:pb-0">
                  <InlineLink to={`/crm/deals/${encodeURIComponent(deal.id)}`} class="min-w-0 flex-1 truncate text-start">{deal.name}</InlineLink>
                  {#if stage}<Badge variant="outline" class="shrink-0"><span aria-hidden="true" class="size-1.5 rounded-full" style:background={stage.color}></span>{dt(stage.name)}</Badge>{/if}
                  <span class="w-24 shrink-0 text-end font-medium tabular-nums"><bdi>{currency(deal.value)}</bdi></span>
                </li>
              {/each}
            </ul>
          {:else}<Quiet>{t("No deals with this company yet.")}</Quiet>{/if}
        </Section>
      </div>
      <Section title={t("Details")}>
        <Facts>
          <Fact label={t("Website")}><a class="underline-offset-4 hover:underline" href={`https://${subject.domain}`} rel="noreferrer" target="_blank"><bdi>{subject.domain}</bdi></a></Fact>
          <Fact label={t("Industry")}>{dt(subject.industry)}</Fact>
          <Fact label={t("Size")}>{counted(t, subject.size, "{count} employee", "{count} employees")}</Fact>
          <Fact label={t("Owner")}>{#if owner}<InlineLink to={userPath(owner.id)}>{owner.name}</InlineLink>{:else}—{/if}</Fact>
          <Fact label={t("Address")}><bdi>{address}</bdi></Fact>
          <Fact label={t("Added")}><bdi>{date(subject.createdAt, language())}</bdi></Fact>
        </Facts>
      </Section>
    </div>
  </div>
{:else}
  <ErrorPage code="404" />
{/if}
