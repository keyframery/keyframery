<script lang="ts">
  import { CalendarPlus, Pencil, Plus } from "@lucide/svelte"
  import type { Snippet } from "svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { DescriptionList, DescriptionListDetails, DescriptionListItem, DescriptionListTerm, DescriptionListValue } from "$lib/components/keyframery/description-list"

  import CompanyIcon from "./crm-company-icon.svelte"
  import CompanySheet from "./crm-company-sheet.svelte"
  import CompanyStatus from "./crm-company-status.svelte"
  import { counted } from "./crm-strings"
  import type { Activity } from "./data"
  import { ErrorPage } from "./errors"
  import { date, money } from "./format"
  import { translate, useLanguage, useT, type Message } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"

  let { id }: { id: string } = $props()
  const store = useStore()
  const t = useT()
  const language = useLanguage()
  const router = useRouter()
  const activityLabels = { call: "Call", meeting: "Meeting", note: "Note" } as const satisfies Record<Activity["type"], Message>
  let editing = $state(false)
  let workspace = $derived(store.state)
  let canEdit = $derived(can(workspace, "crm:write"))
  let createDeal = $derived(`/wizards/deal?company=${encodeURIComponent(id)}`)
  let logActivity = $derived(`/crm/activities?company=${encodeURIComponent(id)}&log=1`)
  let company = $derived(workspace.companies.find((row) => row.id === id))
  let owner = $derived(workspace.team.find((person) => person.id === company?.ownerId))
  let contacts = $derived(workspace.contacts.filter((row) => row.companyId === id))
  let deals = $derived(workspace.deals.filter((row) => row.companyId === id))
  let stages = $derived(new Map(workspace.dealStages.map((stage) => [stage.id, stage])))
  let activities = $derived(workspace.activities.filter((row) => row.companyId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5))
  let address = $derived.by(() => {
    const value = company?.address
    if (!value) return []
    return [
      value.line1,
      [value.city, [value.region, value.postcode].filter(Boolean).join(" ")].filter(Boolean).join(", "),
      value.country,
    ].filter(Boolean)
  })
</script>

{#snippet heading(text: string)}
  <CardTitle>
    {#snippet render({ props })}<h2 {...props}>{text}</h2>{/snippet}
  </CardTitle>
{/snippet}

{#snippet detailField(term: string, content: Snippet)}
  <DescriptionListItem>
    <DescriptionListTerm>{term}</DescriptionListTerm>
    <DescriptionListDetails><DescriptionListValue>{@render content()}</DescriptionListValue></DescriptionListDetails>
  </DescriptionListItem>
{/snippet}

{#if !company}
  <ErrorPage code="404" />
{:else}
  {@const record = company}
  <div class={pageStack}>
    <PageHeader title={record.name} back={{ to: "/crm/companies", label: t("Companies") }}>
      {#snippet lead()}<CompanyIcon large />{/snippet}
      {#snippet badges()}<CompanyStatus status={record.status} />{/snippet}
      {#snippet description()}{translate(language(), record.industry)} <span aria-hidden="true">·</span> <bdi>{record.domain}</bdi>{/snippet}
      {#snippet actions()}
        {#if canEdit}<Button onclick={() => { editing = true }}><Pencil {...icon} />{t("Edit company")}</Button>{/if}
        {#if canEdit && router.canOpen(logActivity) && router.isReady(logActivity)}
          <LinkButton link={linkProps(router, logActivity)}><CalendarPlus {...icon} />{t("Log activity")}</LinkButton>
        {/if}
        {#if router.canOpen(createDeal) && router.isReady(createDeal)}
          <LinkButton variant="primary" link={linkProps(router, createDeal)}><Plus {...icon} />{t("Create deal")}</LinkButton>
        {/if}
      {/snippet}
    </PageHeader>
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,19rem)]">
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Card class="gap-2">
          <CardHeader>{@render heading(t("Contacts"))}</CardHeader>
          <CardContent>
            {#if contacts.length}
              <ul class="divide-y divide-border">
                {#each contacts as contact (contact.id)}
                  <li class="flex min-w-0 items-center gap-2.5 py-2.5">
                    <PersonAvatar person={contact} size="md" />
                    <span class="flex min-w-0 flex-col items-start">
                      <InlineLink to={`/crm/contacts/${encodeURIComponent(contact.id)}`}>{contact.name}</InlineLink>
                      <span class="text-[12px] text-muted-foreground">{translate(language(), contact.title)}</span>
                    </span>
                  </li>
                {/each}
              </ul>
            {:else}<p class="py-2 text-muted-foreground">{t("No contacts are linked to this company.")}</p>{/if}
          </CardContent>
        </Card>
        <Card class="gap-2">
          <CardHeader>{@render heading(t("Deals"))}</CardHeader>
          <CardContent>
            {#if deals.length}
              <ul class="divide-y divide-border">
                {#each deals as deal (deal.id)}
                  {@const stage = stages.get(deal.stageId)}
                  <li class="flex items-start justify-between gap-3 py-2.5">
                    <div class="flex min-w-0 flex-col items-start gap-1">
                      <InlineLink to={`/crm/deals/${encodeURIComponent(deal.id)}`} class="whitespace-normal text-start">{deal.name}</InlineLink>
                      {#if stage}<Badge variant={stage.kind === "won" ? "success" : "secondary"}>{translate(language(), stage.name)}</Badge>{/if}
                    </div>
                    <span class="shrink-0 pt-0.5 font-medium tabular-nums"><bdi>{money(deal.value, language())}</bdi></span>
                  </li>
                {/each}
              </ul>
            {:else}<p class="py-2 text-muted-foreground">{t("No deals are linked to this company.")}</p>{/if}
          </CardContent>
        </Card>
        <Card class="gap-2">
          <CardHeader>{@render heading(t("Recent activity"))}</CardHeader>
          <CardContent>
            {#if activities.length}
              <ul class="divide-y divide-border">
                {#each activities as activity (activity.id)}
                  <li class="flex items-start justify-between gap-3 py-2.5">
                    <div class="flex min-w-0 flex-col items-start">
                      <InlineLink to={`/crm/activities/${encodeURIComponent(activity.id)}`} class="whitespace-normal text-start">{activity.title}</InlineLink>
                      <span class="text-[12px] text-muted-foreground">{t(activityLabels[activity.type])}</span>
                    </div>
                    <time datetime={activity.createdAt} class="shrink-0 pt-0.5 text-[12px] text-muted-foreground">{date(activity.createdAt, language())}</time>
                  </li>
                {/each}
              </ul>
            {:else}<p class="py-2 text-muted-foreground">{t("No activity has been logged for this company.")}</p>{/if}
          </CardContent>
        </Card>
      </div>
      {#snippet ownerValue()}
        {#if owner}<span class="flex items-center gap-2"><PersonAvatar person={owner} />{owner.name}</span>{:else}{t("Unassigned")}{/if}
      {/snippet}
      {#snippet sizeValue()}{record.size > 0 ? counted(t, record.size, "{count} person", "{count} people") : t("Not recorded")}{/snippet}
      {#snippet locationValue()}
        {#if address.length}{#each address as line}<span class="block">{line}</span>{/each}{:else}{t("Not recorded")}{/if}
      {/snippet}
      {#snippet dateValue()}{date(record.createdAt, language())}{/snippet}
      <Card class="gap-3">
        <CardHeader>{@render heading(t("About the company"))}</CardHeader>
        <CardContent>
          {#if record.description}<p class="mb-3 leading-relaxed text-muted-foreground">{record.description}</p>{/if}
          <DescriptionList layout="stacked" class="[--description-list-gap:0.5rem]">
            {@render detailField(t("Owner"), ownerValue)}
            {@render detailField(t("Team size"), sizeValue)}
            {@render detailField(t("Location"), locationValue)}
            {@render detailField(t("Added"), dateValue)}
          </DescriptionList>
        </CardContent>
      </Card>
    </div>
    {#if canEdit}<CompanySheet {company} open={editing} onClose={() => { editing = false }} />{/if}
  </div>
{/if}
