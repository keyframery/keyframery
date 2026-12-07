<script lang="ts">
  import { Archive, MailOpen, Paperclip, PenLine } from "@lucide/svelte"

  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Input } from "$lib/components/keyframery/input"
  import { Item } from "$lib/components/keyframery/item"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"
  import { cn } from "$lib/utils"

  import type { MailFolderId } from "./data"
  import { ErrorPage } from "./errors"
  import { count, localeForLanguage } from "./format"
  import { translate, useLanguage, useT } from "./i18n"
  import { Choice, icon, PageHeader, pageStack, PersonAvatar } from "./kit"
  import MailActions from "./mail-actions.svelte"
  import MailCompose from "./mail-compose.svelte"
  import { counterpart, inMailbox, mailboxFolder, mailText, visibleAddresses } from "./mail-data"
  import { type ComposeMail, type RemoveMail, folderIcons, folderNames, inFolder, mailPath, useMailPeople } from "./mail-helpers"
  import MailLabelBadge from "./mail-label-badge.svelte"
  import MailStar from "./mail-star.svelte"
  import MailThread from "./mail-thread.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, me, useStore } from "./store.svelte"

  let { id }: { id?: string } = $props()
  const router = useRouter()
  const store = useStore()
  const t = useT()
  const language = useLanguage()
  const who = useMailPeople()

  let search = $state("")
  let selected = $state.raw<string[]>([])
  let compose = $state.raw<ComposeMail | null>(null)
  let removing = $state.raw<RemoveMail | null>(null)
  let opened: string | undefined
  const email = $derived(me(store.state)?.email)
  const writable = $derived(can(store.state, "mail:write"))
  const mailbox = $derived(store.state.mailThreads.filter((thread) => inMailbox(thread, email)))
  const active = $derived(mailbox.find((thread) => thread.id === id))
  const label = $derived(store.state.mailLabels.find((row) => row.id === router.query.get("label")))
  const folder = $derived(store.state.mailFolders.find((row) => row.id === router.query.get("folder"))?.id ?? (active ? mailboxFolder(active, email) : "inbox"))
  const back = $derived(mailPath(folder, label?.id))
  const query = $derived(search.trim().toLocaleLowerCase(language()))
  const date = $derived(new Intl.DateTimeFormat(localeForLanguage(language()), { month: "short", day: "numeric", timeZone: "UTC" }))
  const scopes = $derived(mailbox.filter((thread) => label
    ? thread.labelIds.includes(label.id) && thread.folder !== "trash" && thread.folder !== "spam"
    : inFolder(thread, folder, email)))

  // Search what this person can see. Bcc addresses only appear on messages they sent.
  const list = $derived(scopes.filter((thread) => !query || [
    thread.subject,
    ...thread.messages.flatMap((entry) => [
      ...visibleAddresses(entry, email).flatMap((address) => [address, who(address).name]),
      mailText(entry.body), ...entry.attachments.map((file) => file.name),
    ]),
  ].some((text) => text.toLocaleLowerCase(language()).includes(query)))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
  const visibleSelected = $derived(list.filter((thread) => selected.includes(thread.id)).map((thread) => thread.id))
  const everythingSelected = $derived(list.length > 0 && visibleSelected.length === list.length)
  const unread = $derived(mailbox.filter((thread) => mailboxFolder(thread, email) === "inbox" && thread.unread).length)
  const options = $derived([
    ...store.state.mailFolders.map((row) => ({ value: row.id, label: t(folderNames[row.id]) })),
    ...store.state.mailLabels.map((row) => ({ value: row.id, label: translate(language(), row.name) })),
  ])

  $effect(() => {
    if (opened === active?.id) return
    opened = active?.id
    if (active?.unread) store.actions.markMailRead(active.id)
  })

  $effect(() => {
    void folder
    void label?.id
    void search
    selected = []
  })

  function move(ids: string[], target: Exclude<MailFolderId, "starred">) {
    store.actions.moveMail(ids, target)
    selected = []
    if (id && ids.includes(id)) router.navigate(back)
  }

  function remove() {
    if (!removing) return
    const { ids, permanent } = removing
    if (permanent) store.actions.deleteMail(ids)
    else store.actions.moveMail(ids, "trash")
    selected = []
    removing = null
    if (id && ids.includes(id)) router.navigate(back)
  }

  function toggle(threadId: string, checked: boolean) {
    selected = checked ? [...new Set([...selected, threadId])] : selected.filter((value) => value !== threadId)
  }

  function chooseFolder(value: string) {
    const chosen = store.state.mailFolders.find((row) => row.id === value)
    router.navigate(chosen ? mailPath(chosen.id) : mailPath("inbox", value))
  }
</script>

{#snippet heading()}
  {#if active}<bdi class="wrap-anywhere">{active.subject || t("Untitled draft")}</bdi>{:else}{t("Mail")}{/if}
{/snippet}
{#snippet newMail()}
  <Button variant="primary" onclick={() => { compose = { mode: "Compose" } }}><PenLine {...icon} />{t("Compose")}</Button>
{/snippet}

{#if id && !active}
  <ErrorPage code="404" />
{:else}
  <div class={pageStack}>
    <PageHeader title={heading} back={active ? { to: back, label: t("Back to mail") } : undefined} actions={writable && !active ? newMail : undefined} />

    <div class={cn(
      "grid min-w-0 grid-cols-[minmax(0,1fr)] overflow-hidden rounded-[14px] border border-border bg-card md:grid-cols-[10.75rem_minmax(0,1fr)]",
      active && "xl:grid-cols-[10.75rem_minmax(17rem,0.77fr)_minmax(0,1.45fr)]",
    )}>
      <nav aria-label={t("Mail folders")} class="hidden min-w-0 flex-col gap-4 border-e border-border bg-muted/20 p-2.5 md:flex">
        <ul class="flex flex-col gap-0.5">
          {#each store.state.mailFolders as row (row.id)}
            {@const Glyph = folderIcons[row.id]}
            {@const current = !label && folder === row.id}
            {@const link = linkProps(router, mailPath(row.id))}
            <li>
              <Item size="sm" aria-current={current ? "page" : undefined}
                class={cn("min-w-0 gap-2 rounded-[8px] px-2 py-2 text-[13px]", current ? "bg-accent font-semibold" : "text-muted-foreground hover:bg-accent/70 hover:text-foreground")}
                onclick={link.onclick}>
                {#snippet render({ props, children, state })}<a {...props} href={link.href}>{@render children?.(state)}</a>{/snippet}
                <Glyph {...icon} class="shrink-0" /><span class="min-w-0 flex-1 truncate">{t(folderNames[row.id])}</span>
                {#if row.id === "inbox" && unread > 0}<bdi class="text-[11px] font-medium tabular-nums">{count(unread, language())}</bdi>{/if}
              </Item>
            </li>
          {/each}
        </ul>
        <div class="border-t border-border pt-3">
          <p class="px-2 pb-1 text-[11px] font-medium text-muted-foreground">{t("Labels")}</p>
          <ul class="flex flex-col gap-0.5">
            {#each store.state.mailLabels as row (row.id)}
              {@const link = linkProps(router, mailPath("inbox", row.id))}
              <li>
                <Item size="sm" aria-current={label?.id === row.id ? "page" : undefined}
                  class={cn("min-w-0 gap-2 rounded-[8px] px-2 py-1.5 text-[13px]", label?.id === row.id ? "bg-accent font-semibold" : "text-muted-foreground hover:bg-accent/70 hover:text-foreground")}
                  onclick={link.onclick}>
                  {#snippet render({ props, children, state })}<a {...props} href={link.href}>{@render children?.(state)}</a>{/snippet}
                  <span aria-hidden="true" class="mx-1 size-2 shrink-0 rounded-full" style:background-color={row.color}></span>
                  <span class="min-w-0 flex-1 truncate">{translate(language(), row.name)}</span>
                </Item>
              </li>
            {/each}
          </ul>
        </div>
      </nav>

      <section aria-label={t("Conversations")} class={cn("flex h-[calc(100svh-11rem)] min-h-[31rem] min-w-0 flex-col", active && "max-xl:hidden xl:border-e xl:border-border")}>
        <header class="flex flex-col gap-2.5 border-b border-border p-3">
          <div class="md:hidden">
            <Choice label={t("Mail folders")} value={label?.id ?? folder} {options} onChange={chooseFolder} />
          </div>
          <div class="flex min-w-0 flex-wrap items-center gap-2 md:gap-3">
            <h2 class="me-auto text-[14px] font-semibold max-md:sr-only">{label ? translate(language(), label.name) : t(folderNames[folder])}</h2>
            <Input aria-label={t("Search mail")} placeholder={t("Search mail")} type="search" bind:value={search} class="min-w-[9rem] flex-1 md:max-w-64" />
          </div>
          {#if visibleSelected.length > 0}
            <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("Conversation actions")}>
              <span class="me-auto text-xs text-muted-foreground" role="status">{t("{count} selected").replace("{count}", count(visibleSelected.length, language()))}</span>
              <Button size="sm" variant="ghost" onclick={() => { selected = [] }}>{t("Clear selection")}</Button>
              {#if folder !== "trash" && folder !== "archive" && folder !== "drafts"}
                <Button size="sm" data-agent-confirm="Archives the selected conversations" onclick={() => move(visibleSelected, "archive")}><Archive {...icon} />{t("Archive")}</Button>
              {/if}
              <MailActions {folder} ids={visibleSelected} onMove={move} onDelete={(value) => { removing = value }} bulk />
            </div>
          {/if}
        </header>

        <div class="min-h-0 flex-1 overflow-y-auto">
          {#if list.length}
            <Table aria-label={t("Conversations")} class="w-full table-fixed [--table-padding:0.65rem]">
              <TableHeader class="bg-muted/25">
                <TableRow>
                  {#if writable}
                    <TableHead class="w-10! ps-3! pe-0!">
                      <Checkbox aria-label={t("Select all conversations")} checked={visibleSelected.length > 0 && !everythingSelected ? "indeterminate" : everythingSelected} onCheckedChange={(checked) => { selected = checked === true ? list.map((thread) => thread.id) : [] }} />
                    </TableHead>
                  {/if}
                  <TableHead class="text-start">{t("Conversation")}</TableHead>
                  {#if writable}<TableHead class="w-11 pe-2"><span class="sr-only">{t("Star")}</span></TableHead>{/if}
                </TableRow>
              </TableHeader>
              <TableBody>
                {#each list as thread (thread.id)}
                  {@const last = thread.messages.at(-1)}
                  {@const sender = who(counterpart(thread, email) ?? last?.from)}
                  {@const checked = visibleSelected.includes(thread.id)}
                  {@const tag = store.state.mailLabels.find((row) => thread.labelIds.includes(row.id))}
                  {@const link = linkProps(router, mailPath(folder, label?.id, thread.id))}
                  <TableRow selected={checked || thread.id === id} class="focus-within:bg-accent/60">
                    {#if writable}
                      <TableCell class="w-10! ps-3! pe-0!">
                        <Checkbox aria-label={t("Select conversation") + ": " + (thread.subject || t("Untitled draft"))} {checked} onCheckedChange={(next) => toggle(thread.id, next === true)} />
                      </TableCell>
                    {/if}
                    <TableCell class="p-0!">
                      <Item size="sm" aria-current={thread.id === id ? "page" : undefined}
                        class="min-w-0 gap-2.5 rounded-none px-2.5 py-2.5 outline-offset-[-2px] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                        onclick={link.onclick}>
                        {#snippet render({ props, children, state })}<a {...props} href={link.href}>{@render children?.(state)}</a>{/snippet}
                        {#if !active}<span class="shrink-0 max-sm:hidden"><PersonAvatar person={sender} size="md" /></span>{/if}
                        <span class={cn("grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-0.5", !active && "xl:grid-cols-[minmax(0,0.7fr)_minmax(0,2fr)_auto] xl:items-center xl:gap-x-4")}>
                          <span class="flex min-w-0 items-center gap-1.5">
                            {#if thread.unread}<span aria-hidden="true" class="size-1.5 shrink-0 rounded-full bg-[var(--chart-1)]"></span><span class="sr-only">{t("Unread")}</span>{/if}
                            <bdi class={cn("min-w-0 truncate text-[13px]", thread.unread ? "font-semibold" : "font-medium")}>{sender.name}</bdi>
                          </span>
                          <span class={cn("col-start-2 row-start-1 flex shrink-0 items-center gap-1.5", !active && "xl:col-start-3 xl:w-[4.25rem] xl:justify-end")}>
                            {#if last?.attachments.length}<Paperclip {...icon} size={13} class="text-muted-foreground" />{/if}
                            <time datetime={thread.updatedAt} class="text-[11px] text-muted-foreground"><bdi>{date.format(new Date(thread.updatedAt))}</bdi></time>
                          </span>
                          <span class={cn("col-span-2 flex min-w-0 flex-col gap-0.5", !active && "xl:col-span-1 xl:col-start-2 xl:row-start-1")}>
                            <span class="flex min-w-0 items-center gap-1.5">
                              <bdi class={cn("min-w-0 truncate text-[13px]", thread.unread && "font-semibold")}>{thread.subject || t("Untitled draft")}</bdi>
                              {#if !active && tag}<span class="max-w-28 max-sm:hidden"><MailLabelBadge label={tag} /></span>{/if}
                            </span>
                            <bdi class="truncate text-[12px] text-muted-foreground">{last && mailText(last.body)}</bdi>
                          </span>
                        </span>
                      </Item>
                    </TableCell>
                    {#if writable}<TableCell class="pe-2 ps-0"><MailStar {thread} /></TableCell>{/if}
                  </TableRow>
                {/each}
              </TableBody>
            </Table>
          {:else}
            <Empty class="min-h-64">
              <EmptyHeader>
                <EmptyMedia variant="icon"><MailOpen {...icon} /></EmptyMedia>
                <EmptyTitle>{t(query ? "No matching conversations" : "No conversations here yet")}</EmptyTitle>
                {#if query}<EmptyDescription>{t("Try another name, subject, or word from a message.")}</EmptyDescription>{/if}
              </EmptyHeader>
            </Empty>
          {/if}
        </div>
      </section>

      {#if active}
        {#key active.id}<MailThread thread={active} onCompose={(value) => { compose = value }} onMove={move} onDelete={(value) => { removing = value }} />{/key}
      {/if}
    </div>

    {#if compose}
      <MailCompose initial={compose} onClose={() => { compose = null }} onSave={(newId, nextFolder) => {
        compose = null
        router.navigate(nextFolder ? mailPath(nextFolder, undefined, newId) : mailPath(folder, label?.id, newId))
      }} />
    {/if}
    {#if removing}
      <AlertDialog open onOpenChange={(open) => { if (!open) removing = null }}>
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogTitle>{t(removing.permanent ? "Delete permanently" : "Move to trash")}</AlertDialogTitle>
          <AlertDialogDescription>{t(removing.permanent ? "Permanently delete the selected conversations?" : "You can restore these conversations from Trash.")}</AlertDialogDescription>
          <div class="mt-4 flex flex-wrap justify-end gap-2">
            <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
            <AlertDialogClose variant="destructive" data-agent-confirm={removing.permanent ? "Permanently deletes the selected conversations" : "Moves the selected conversations to Trash"} onclick={remove}>
              {t(removing.permanent ? "Delete permanently" : "Move to trash")}
            </AlertDialogClose>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    {/if}
  </div>
{/if}
