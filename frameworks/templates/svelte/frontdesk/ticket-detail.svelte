<script lang="ts">
  import { CircleCheck, FileImage, GitMerge, RotateCcw } from "@lucide/svelte"
  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Attachment, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle } from "$lib/components/keyframery/attachment"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"

  import type { Ticket } from "./data"
  import { count, when } from "./format"
  import { useLanguage } from "./i18n"
  import { Choice, icon, InlineLink, LabelledField, PageHeader, pageStack, PersonAvatar } from "./kit"
  import { peopleTextOrSelf, usePeopleT } from "./people-strings"
  import { can, useStore } from "./store.svelte"
  import TicketComposer from "./ticket-composer.svelte"
  import MergeTicketDialog from "./ticket-merge-dialog.svelte"
  import Priority from "./ticket-priority.svelte"
  import TicketSla from "./ticket-sla.svelte"
  import TicketStatus from "./ticket-status.svelte"
  import { channelLabels, options, priorityLabels, statusLabels, ticketPath, ticketsPath, useSlaClock } from "./tickets-kit.svelte"

  let { ticket }: { ticket: Ticket } = $props()
  const language = useLanguage()
  const store = useStore()
  const { actions } = store
  const t = usePeopleT()
  const now = useSlaClock()
  const workspace = $derived(store.state)
  const requester = $derived(workspace.contacts.find((person) => person.id === ticket.contactId))
  const company = $derived(workspace.companies.find((entry) => entry.id === ticket.companyId))
  const assignee = $derived(workspace.team.find((person) => person.id === ticket.assigneeId))
  const mergedInto = $derived(workspace.tickets.find((row) => row.id === ticket.mergedIntoId))
  const mayWrite = $derived(can(workspace, "support:write"))
  const writable = $derived(mayWrite && !ticket.mergedIntoId)
  const open = $derived(ticket.status !== "closed")
  let closing = $state(false)
  let merging = $state(false)
</script>

{#snippet description()}
  <bdi class="tabular-nums">#{ticket.number}</bdi> · {company?.name ?? requester?.name} · {t(channelLabels[ticket.channel])}
{/snippet}
{#snippet badges()}<TicketStatus status={ticket.status} />{/snippet}
{#snippet headerActions()}
  <Button onclick={() => { merging = true }}><GitMerge {...icon} />{t("Merge ticket")}</Button>
  {#if open}
    <Button onclick={() => { closing = true }}><CircleCheck {...icon} />{t("Close ticket")}</Button>
  {:else}
    <Button data-agent-confirm={`Reopens ticket #${ticket.number}`} onclick={() => actions.setTicketStatus(ticket.id, "open")}><RotateCcw {...icon} />{t("Reopen ticket")}</Button>
  {/if}
{/snippet}

<div class={pageStack}>
  <PageHeader title={ticket.subject} back={{ to: ticketsPath, label: t("Tickets") }} {description} {badges} actions={writable ? headerActions : undefined} />
  {#if mergedInto}
    <p class="rounded-xl bg-muted px-4 py-3 text-[13px]">
      {t("This ticket was merged into")} <InlineLink to={ticketPath(mergedInto.id)}>#{mergedInto.number} · {mergedInto.subject}</InlineLink>
    </p>
  {/if}
  <div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_17rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
    <Card aria-labelledby="ticket-conversation" class="min-w-0 gap-0 pb-0">
      {#snippet render({ props, state, children })}<section {...props}>{@render children?.(state)}</section>{/snippet}
      <CardHeader class="border-b border-border pb-4">
        <CardTitle id="ticket-conversation">
          {#snippet render({ props, state, children })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}
          {t("Conversation")}
        </CardTitle>
      </CardHeader>
      <CardContent class="min-w-0">
        <ol class="divide-y divide-border">
          {#each ticket.messages as message (message.id)}
            {@const author = workspace.team.find((person) => person.id === message.authorId) ?? workspace.contacts.find((person) => person.id === message.authorId)}
            <li class="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-4">
              <PersonAvatar person={author} size="md" />
              <div class="min-w-0 space-y-2">
                <div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span class="font-semibold">{author?.name ?? t("Unknown sender")}</span>
                  <bdi><time datetime={message.at} class="text-[11.5px] text-muted-foreground tabular-nums">{when(message.at, language())}</time></bdi>
                  {#if message.internal}<Badge variant="outline">{t("Internal note")}</Badge>{/if}
                </div>
                <p dir="auto" class={`break-words whitespace-pre-wrap leading-relaxed ${message.internal ? "rounded-lg bg-amber-500/10 px-3 py-2" : ""}`}>{message.body}</p>
                {#each message.attachments as file (file.id)}
                  <Attachment size="sm">
                    <AttachmentMedia><FileImage {...icon} /></AttachmentMedia>
                    <AttachmentContent>
                      <AttachmentTitle>{file.name}</AttachmentTitle>
                      <AttachmentDescription>{t("{size} KB", { size: count(Math.ceil(file.size / 1024), language()) })}</AttachmentDescription>
                    </AttachmentContent>
                  </Attachment>
                {/each}
              </div>
            </li>
          {/each}
        </ol>
      </CardContent>
      {#if writable && open}<TicketComposer {ticket} />{/if}
    </Card>
    <aside aria-label={t("Ticket context")} class="flex min-w-0 flex-col gap-4">
      <Card class="gap-4">
        <CardHeader>
          <CardTitle>
            {#snippet render({ props, state, children })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}
            {t("Ticket details")}
          </CardTitle>
        </CardHeader>
        <CardContent class="space-y-3">
          {#if writable && open}
            <LabelledField label={t("Status")}>
              <Choice label={t("Status")} value={ticket.status} options={options(statusLabels, t).filter((option) => option.value !== "closed")} onChange={(value) => actions.setTicketStatus(ticket.id, value as Ticket["status"])} />
            </LabelledField>
            <LabelledField label={t("Assignee")}>
              <Choice label={t("Assignee")} value={ticket.assigneeId ?? "unassigned"}
                options={[{ value: "unassigned", label: t("Unassigned") }, ...workspace.team.filter((person) => person.status === "active").map((person) => ({ value: person.id, label: person.name }))]}
                onChange={(value) => actions.assignTicket(ticket.id, value === "unassigned" ? undefined : value)}
              />
            </LabelledField>
            <LabelledField label={t("Priority")}>
              <Choice label={t("Priority")} value={ticket.priority} options={options(priorityLabels, t)} onChange={(value) => actions.updateTicket(ticket.id, { priority: value as Ticket["priority"] })} />
            </LabelledField>
          {:else}
            <dl class="space-y-3">
              <div class="flex items-center justify-between gap-2"><dt class="text-muted-foreground">{t("Assignee")}</dt><dd>{assignee?.name ?? t("Unassigned")}</dd></div>
              <div class="flex items-center justify-between gap-2"><dt class="text-muted-foreground">{t("Priority")}</dt><dd><Priority value={ticket.priority} /></dd></div>
            </dl>
          {/if}
          <dl class="space-y-3 border-t border-border pt-3">
            <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <dt class="text-muted-foreground">{t("First response SLA")}</dt><dd><TicketSla {ticket} now={now()} /></dd>
            </div>
            <div class="flex items-center justify-between gap-2">
              <dt class="text-muted-foreground">{t("Channel")}</dt><dd>{t(channelLabels[ticket.channel])}</dd>
            </div>
            <div class="flex items-center justify-between gap-2">
              <dt class="text-muted-foreground">{t("Created")}</dt><dd><bdi><time datetime={ticket.createdAt} class="tabular-nums">{when(ticket.createdAt, language())}</time></bdi></dd>
            </div>
            {#if ticket.tags.length}
              <div class="flex items-center justify-between gap-2">
                <dt class="text-muted-foreground">{t("Tags")}</dt>
                <dd class="flex flex-wrap justify-end gap-1">{#each ticket.tags as tag (tag)}<Badge variant="secondary">{peopleTextOrSelf(language(), tag)}</Badge>{/each}</dd>
              </div>
            {/if}
          </dl>
        </CardContent>
      </Card>
      {#if requester}
        <Card class="gap-3">
          <CardHeader>
            <CardTitle>
              {#snippet render({ props, state, children })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}
              {t("Requester")}
            </CardTitle>
          </CardHeader>
          <CardContent class="flex min-w-0 items-start gap-3">
            <PersonAvatar person={requester} size="md" />
            <div class="min-w-0">
              <InlineLink to={`/crm/contacts/${requester.id}`}>{requester.name}</InlineLink>
              <p class="break-all text-muted-foreground">{requester.email}</p>
              {#if company}<InlineLink to={`/crm/companies/${company.id}`} class="mt-1 text-[12px] font-medium">{company.name}</InlineLink>{/if}
            </div>
          </CardContent>
        </Card>
      {/if}
    </aside>
  </div>
  {#if writable}
    <AlertDialog open={closing} onOpenChange={(next) => { closing = next }}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("Close ticket #{number}?", { number: ticket.number })}</AlertDialogTitle>
          <AlertDialogDescription>{t("Reopen this ticket if a new reply or internal note is needed.")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{t("Keep open")}</AlertDialogClose>
          <AlertDialogClose variant="destructive" data-agent-confirm={`Closes ticket #${ticket.number}`} onclick={() => actions.setTicketStatus(ticket.id, "closed")}>
            {t("Close ticket")}
          </AlertDialogClose>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  {/if}
  {#if mayWrite}<MergeTicketDialog {ticket} open={merging} onOpenChange={(next) => { merging = next }} />{/if}
</div>
