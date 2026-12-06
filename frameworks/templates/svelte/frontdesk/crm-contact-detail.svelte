<script lang="ts">
  import { Pencil, Plus } from "@lucide/svelte"
  import type { Snippet } from "svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardAction, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { DescriptionList, DescriptionListDetails, DescriptionListItem, DescriptionListTerm, DescriptionListValue } from "$lib/components/keyframery/description-list"
  import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Tabs, TabsList, TabsPanel, TabsTab } from "$lib/components/keyframery/tabs"

  import CrmActivityTimeline from "./crm-activity-timeline.svelte"
  import ContactBadge from "./crm-contact-badge.svelte"
  import ContactSheet from "./crm-contact-sheet.svelte"
  import { counted, fill } from "./crm-strings"
  import { lastContactAt } from "./crm-values"
  import type { Task } from "./data"
  import { ErrorPage } from "./errors"
  import { count, date, money } from "./format"
  import { translate, useLanguage, useT, type Message } from "./i18n"
  import { icon, InlineLink, linkLook, PageHeader, pageStack, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"
  import { boardPath, taskPath } from "./tasks-paths"
  import { viewerMail } from "./viewer-records"

  type RelatedRow = {
    id: string
    title: string
    to: string
    description?: string
    detail?: string
    taskStatus?: Task["status"]
    amount?: boolean
  }
  const taskStatus = { backlog: "Backlog", todo: "To do", "in-progress": "In progress", review: "In review", done: "Done" } as const satisfies Record<Task["status"], Message>

  let { id }: { id: string } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  let workspace = $derived(store.state)
  let editing = $state(false)
  let tabsElement = $state<HTMLDivElement>()
  let pendingFocus = $state<"deals" | "notes">()
  let currentTab = $derived(router.query.get("tab"))
  let contact = $derived(workspace.contacts.find((row) => row.id === id))
  let company = $derived(workspace.companies.find((row) => row.id === contact?.companyId))
  let owner = $derived(workspace.team.find((member) => member.id === contact?.ownerId))
  let activities = $derived(workspace.activities.filter((row) => row.contactId === id))
  let deals = $derived(workspace.deals.filter((row) => row.contactId === id))
  let stages = $derived(new Map(workspace.dealStages.map((stage) => [stage.id, stage])))
  let openDeals = $derived(deals.filter((deal) => stages.get(deal.stageId)?.kind === "open"))
  let lastContact = $derived(lastContactAt(activities))
  let lifetime = $derived(can(workspace, "billing:read") ? workspace.invoices.reduce((total, invoice) =>
    invoice.contactId === id && invoice.status === "paid" ? total + invoice.total : total, 0) : null)
  let dealRows = $derived<RelatedRow[]>(deals.map((deal) => {
    const stage = stages.get(deal.stageId)
    return {
      id: deal.id, title: deal.name, to: `/crm/deals/${encodeURIComponent(deal.id)}`,
      description: stage ? translate(language(), stage.name) : undefined,
      detail: money(deal.value, language()), amount: true,
    }
  }))
  let canReadTasks = $derived(can(workspace, "tasks:read"))
  let canReadMail = $derived(can(workspace, "mail:read"))
  let notes = $derived(can(workspace, "notes:read") ? workspace.notes.filter((row) => row.contactId === id) : [])
  let noteRows = $derived<RelatedRow[]>(notes.map((row) => ({
    id: row.id, title: row.title, to: `/notes/${encodeURIComponent(row.id)}`, detail: date(row.updatedAt, language()),
  })))
  let tasks = $derived(canReadTasks ? workspace.tasks.filter((row) => row.contactId === id) : [])
  let emails = $derived.by(() => {
    const address = contact?.email.toLowerCase()
    if (!canReadMail || !address) return []
    return viewerMail(workspace).filter((row) => row.participants.some((email) => email.toLowerCase() === address))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  })
  let canEdit = $derived(can(workspace, "crm:write"))
  let tabs = $derived([
    { id: "timeline", label: t("Timeline") },
    { id: "deals", label: t("Deals") },
    { id: "notes", label: t("Notes") },
    ...(canReadTasks ? [{ id: "tasks", label: t("Tasks") }] : []),
    ...(canReadMail ? [{ id: "emails", label: t("Emails") }] : []),
  ])
  let tab = $derived(tabs.find((item) => item.id === currentTab)?.id ?? "timeline")
  let activityPath = $derived(`/crm/activities?log=1&contact=${encodeURIComponent(id)}`)

  $effect(() => {
    if (!pendingFocus || pendingFocus !== currentTab) return
    tabsElement?.querySelector<HTMLElement>(`[data-contact-tab="${pendingFocus}"]`)?.focus()
    pendingFocus = undefined
  })

  function openPreview(next: "deals" | "notes") {
    pendingFocus = next
    router.setQuery({ tab: next })
  }
</script>

{#snippet relatedRecords(rows: RelatedRow[], empty: string)}
  {#if rows.length}
    <ul role="list" class="divide-y divide-border text-[13px]">
      {#each rows as row (row.id)}
        <li class="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
          <div class="min-w-0">
            <InlineLink to={row.to} class="max-w-full whitespace-normal text-start [overflow-wrap:anywhere]">{row.title}</InlineLink>
            {#if row.description}<p class="mt-0.5 text-[12px] text-muted-foreground">{row.description}</p>{/if}
          </div>
          {#if row.detail || row.taskStatus}
            <span class="shrink-0 text-[12px] text-muted-foreground tabular-nums">
              {#if row.taskStatus}
                <Badge variant={row.taskStatus === "done" ? "success" : "secondary"}>{t(taskStatus[row.taskStatus])}</Badge>
              {:else if row.amount}
                <bdi>{row.detail}</bdi>
              {:else}
                {row.detail}
              {/if}
            </span>
          {/if}
        </li>
      {/each}
    </ul>
  {:else}
    <Empty class="min-h-24 py-6"><EmptyHeader><EmptyTitle>{empty}</EmptyTitle></EmptyHeader></Empty>
  {/if}
{/snippet}

{#snippet detailField(label: string, content: Snippet)}
  <DescriptionListItem>
    <DescriptionListTerm>{label}</DescriptionListTerm>
    <DescriptionListDetails><DescriptionListValue>{@render content()}</DescriptionListValue></DescriptionListDetails>
  </DescriptionListItem>
{/snippet}

{#snippet heading(text: string)}
  <CardTitle>
    {#snippet render({ props })}<h2 {...props}>{text}</h2>{/snippet}
  </CardTitle>
{/snippet}

{#snippet editAction()}<Button onclick={() => { editing = true }}><Pencil {...icon} />{t("Edit contact")}</Button>{/snippet}

{#if !contact}
  <ErrorPage code="404" />
{:else}
  {@const person = contact}
  <div class={pageStack}>
    <PageHeader title={person.name} back={{ to: "/crm/contacts", label: t("Contacts") }}
      description={person.title ? translate(language(), person.title) : company?.name}
      actions={canEdit ? editAction : undefined}>
      {#snippet lead()}<PersonAvatar person={person} size="lg" />{/snippet}
      {#snippet badges()}<ContactBadge status={person.status} />{/snippet}
    </PageHeader>

    <Card class="gap-0 [--card-padding:0.875rem] sm:[--card-padding:1rem]">
      <CardContent>
        <dl class={`grid grid-cols-2 gap-4 sm:divide-x sm:divide-border ${lifetime !== null ? "sm:grid-cols-3" : ""}`}>
          {#each [
            { label: t("Open deals"), value: count(openDeals.length, language()) },
            { label: t("Last contact"), value: lastContact ? date(lastContact, language()) : "—" },
            ...(lifetime === null ? [] : [{ label: t("Lifetime value"), value: money(lifetime, language()) }]),
          ] as { label, value } (label)}
            <div class="flex min-w-0 flex-col gap-1 sm:pe-4">
              <dt class="text-xs text-muted-foreground">{label}</dt>
              <dd class="text-[15px] font-semibold tracking-tight tabular-nums"><bdi>{value}</bdi></dd>
            </div>
          {/each}
        </dl>
      </CardContent>
    </Card>

    <div class="grid min-w-0 items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,0.44fr)]">
      <Tabs value={tab} onValueChange={(next) => { if (next) router.setQuery({ tab: next === "timeline" ? null : next }) }} class="min-w-0">
        <div class="max-w-full overflow-x-auto p-0.5" bind:this={tabsElement}>
          <TabsList aria-label={t("Contact")}>
            {#each tabs as { id: value, label } (value)}
              <TabsTab {value} data-contact-tab={value}>{label}</TabsTab>
            {/each}
          </TabsList>
        </div>
        <TabsPanel value="timeline" class="mt-3">
          <Card>
            <CardHeader>
              {@render heading(t("Timeline"))}
              {#if canEdit && router.isReady(activityPath)}
                <CardAction><LinkButton size="sm" link={linkProps(router, activityPath)}><Plus {...icon} />{t("Log activity")}</LinkButton></CardAction>
              {/if}
            </CardHeader>
            <CardContent>
              {#if activities.length}<CrmActivityTimeline rows={activities} />
              {:else}
                <Empty class="min-h-24 py-6">
                  <EmptyHeader>
                    <EmptyTitle>{t("No activity yet")}</EmptyTitle>
                    <EmptyDescription>{t("Calls, meetings and notes for this contact will appear here.")}</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              {/if}
            </CardContent>
          </Card>
          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                {@render heading(t("Deals"))}
                <CardAction><Button size="sm" variant="ghost" onclick={() => openPreview("deals")}>{t("All deals")}</Button></CardAction>
              </CardHeader>
              <CardContent>{@render relatedRecords(dealRows.slice(0, 2), t("No deals for this contact"))}</CardContent>
            </Card>
            <Card>
              <CardHeader>
                {@render heading(t("Notes"))}
                <CardAction><Button size="sm" variant="ghost" onclick={() => openPreview("notes")}>{t("All notes")}</Button></CardAction>
              </CardHeader>
              <CardContent>
                {#if person.notes}<p class="line-clamp-4 text-[13px] leading-relaxed text-muted-foreground">{person.notes}</p>
                {:else}{@render relatedRecords(noteRows.slice(0, 1), t("No notes for this contact"))}{/if}
              </CardContent>
            </Card>
          </div>
        </TabsPanel>
        <TabsPanel value="deals" class="mt-3">
          <Card>
            <CardHeader>{@render heading(t("Deals"))}</CardHeader>
            <CardContent>{@render relatedRecords(dealRows, t("No deals for this contact"))}</CardContent>
          </Card>
        </TabsPanel>
        <TabsPanel value="notes" class="mt-3">
          <Card>
            <CardHeader>{@render heading(t("Notes"))}</CardHeader>
            <CardContent class="flex flex-col gap-4">
              {#if person.notes}<p class="text-[13px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{person.notes}</p>{/if}
              {#if notes.length || !person.notes}{@render relatedRecords(noteRows, t("No notes for this contact"))}{/if}
            </CardContent>
          </Card>
        </TabsPanel>
        {#if canReadTasks}
          <TabsPanel value="tasks" class="mt-3">
            <Card>
              <CardHeader>{@render heading(t("Tasks"))}</CardHeader>
              <CardContent>
                {@render relatedRecords(tasks.map((row) => ({
                  id: row.id, title: row.title, to: taskPath(row, boardPath(row.boardId)),
                  description: row.dueAt ? fill(t("Due {date}"), { date: date(row.dueAt, language()) }) : undefined,
                  taskStatus: row.status,
                })), t("No tasks for this contact"))}
              </CardContent>
            </Card>
          </TabsPanel>
        {/if}
        {#if canReadMail}
          <TabsPanel value="emails" class="mt-3">
            <Card>
              <CardHeader>{@render heading(t("Emails"))}</CardHeader>
              <CardContent>
                {@render relatedRecords(emails.map((row) => ({
                  id: row.id, title: row.subject, to: `/mail/${encodeURIComponent(row.id)}`,
                  description: counted(t, row.messages.length, "{count} message", "{count} messages"),
                  detail: date(row.updatedAt, language()),
                })), t("No emails with this contact"))}
              </CardContent>
            </Card>
          </TabsPanel>
        {/if}
      </Tabs>

      <aside aria-label={t("Contact")}>
        {#snippet emailField()}
          <Button variant="ghost" size="sm" class={`${linkLook} max-w-full whitespace-normal text-start font-medium [overflow-wrap:anywhere]`}>
            {#snippet render({ props, state, children })}<a {...props} href={`mailto:${encodeURIComponent(person.email).replace("%40", "@")}`}>{@render children?.(state)}</a>{/snippet}
            <bdi>{person.email}</bdi>
          </Button>
        {/snippet}
        {#snippet phoneField()}<bdi>{person.phone}</bdi>{/snippet}
        {#snippet companyField()}
          {#if company}<InlineLink to={`/crm/companies/${encodeURIComponent(company.id)}`}>{company.name}</InlineLink>{/if}
        {/snippet}
        {#snippet ownerField()}
          {#if owner}<span class="flex items-center gap-2"><PersonAvatar person={owner} />{owner.name}</span>{/if}
        {/snippet}
        {#snippet tagsField()}
          <span class="flex flex-wrap gap-1">{#each person.tags as tag (tag)}<Badge variant="outline">{translate(language(), tag)}</Badge>{/each}</span>
        {/snippet}
        {#snippet addedField()}<time datetime={person.createdAt}>{date(person.createdAt, language())}</time>{/snippet}
        <Card>
          <CardHeader>{@render heading(t("Contact details"))}</CardHeader>
          <CardContent>
            <DescriptionList layout="stacked" class="[--description-list-gap:0.5rem] [&>div:first-child]:pt-0">
              {@render detailField(t("Email"), emailField)}
              {#if person.phone}{@render detailField(t("Phone"), phoneField)}{/if}
              {#if company}{@render detailField(t("Company"), companyField)}{/if}
              {#if owner}{@render detailField(t("Owner"), ownerField)}{/if}
              {#if person.tags.length}{@render detailField(t("Tags"), tagsField)}{/if}
              {@render detailField(t("Added"), addedField)}
            </DescriptionList>
          </CardContent>
        </Card>
      </aside>
    </div>
    {#if canEdit}<ContactSheet {contact} open={editing} onClose={() => { editing = false }} />{/if}
  </div>
{/if}
