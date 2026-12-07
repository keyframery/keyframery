<script lang="ts">
  import { MailOpen, PenLine, Reply, Send } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { RichTextEditor, RichTextEditorViewport } from "$lib/components/keyframery/rich-text-editor"

  import AttachmentLinks from "./comms-attachment-links.svelte"
  import type { MailMessage, MailThread } from "./data"
  import { localeForLanguage } from "./format"
  import { frontdeskEditorLabels } from "./editor-strings"
  import { useLanguage, useT } from "./i18n"
  import { icon, PersonAvatar } from "./kit"
  import MailActions from "./mail-actions.svelte"
  import { mailboxFolder, mailText } from "./mail-data"
  import { type ComposeMail, type MailOperations, folderNames, useMailPeople } from "./mail-helpers"
  import MailLabelBadge from "./mail-label-badge.svelte"
  import MailStar from "./mail-star.svelte"
  import { can, me, useStore } from "./store.svelte"

  let { thread, onCompose, onMove, onDelete }: MailOperations & { thread: MailThread; onCompose: (value: ComposeMail) => void } = $props()
  const store = useStore()
  const t = useT()
  const language = useLanguage()
  const who = useMailPeople()
  const starterKit = { heading: false } as const
  const email = $derived(me(store.state)?.email)
  const writable = $derived(can(store.state, "mail:write"))
  const date = $derived(new Intl.DateTimeFormat(localeForLanguage(language()), { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }))
  const shortDate = $derived(new Intl.DateTimeFormat(localeForLanguage(language()), { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" }))
  const last = $derived(thread.messages.at(-1))
  const tags = $derived(store.state.mailLabels.filter((row) => thread.labelIds.includes(row.id)))

  function reply(message: MailMessage) {
    const to = message.from === email ? [...message.to, ...message.cc] : [message.from]
    onCompose({ mode: "Reply", threadId: thread.id, to, subject: thread.subject })
  }

  function forward(message: MailMessage) {
    const heading = (t("From") + " " + message.from + " · " + date.format(new Date(message.at)))
      .replace(/[&<>]/g, (character) => character === "&" ? "&amp;" : character === "<" ? "&lt;" : "&gt;")
    onCompose({
      mode: "Forward",
      subject: /^fwd:/i.test(thread.subject) ? thread.subject : "Fwd: " + thread.subject,
      body: "<p></p><blockquote><p><strong>" + t("Forwarded message") + "</strong><br>" + heading + "</p>" + message.body + "</blockquote>",
      attachments: message.attachments,
    })
  }
</script>

<section aria-label={t("Mail thread")} class="flex max-h-[calc(100svh-10rem)] min-h-[30rem] min-w-0 flex-col">
  <header class="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2.5">
    <div class="flex flex-wrap items-center gap-1.5">
      {#each tags as row (row.id)}<MailLabelBadge label={row} />{/each}
      {#if !tags.length}<span class="text-xs text-muted-foreground">{t(folderNames[mailboxFolder(thread, email)])}</span>{/if}
    </div>
    <div class="flex items-center gap-1.5">
      {#if writable}<MailStar {thread} />{/if}
      <Button size="icon" variant="ghost" aria-label={t(thread.unread ? "Mark as read" : "Mark as unread")} aria-pressed={thread.unread} onclick={() => store.actions.markMailRead(thread.id, thread.unread)}>
        <MailOpen {...icon} />
      </Button>
      {#if writable}<MailActions ids={[thread.id]} folder={mailboxFolder(thread, email)} {onMove} {onDelete} />{/if}
    </div>
  </header>
  <div class="min-h-0 flex-1 overflow-y-auto">
    {#each thread.messages as message (message.id)}
      {@const sender = who(message.from)}
      <article class="flex min-w-0 flex-col gap-3 border-b border-border p-4 sm:px-5">
        <header class="flex min-w-0 items-start gap-2.5">
          <PersonAvatar person={sender} size="md" />
          <div class="flex min-w-0 flex-1 flex-col">
            <h2 class="truncate text-[13px] font-semibold"><bdi>{sender.name}</bdi></h2>
            <p class="truncate text-xs text-muted-foreground">{t("To")} <bdi>{message.to.join(", ") || message.cc.join(", ")}</bdi></p>
            {#if message.to.length > 0 && message.cc.length > 0}<p class="truncate text-xs text-muted-foreground">{t("Cc")} <bdi>{message.cc.join(", ")}</bdi></p>{/if}
            {#if message.from === email && message.bcc.length > 0}<p class="truncate text-xs text-muted-foreground">{t("Bcc")} <bdi>{message.bcc.join(", ")}</bdi></p>{/if}
          </div>
          <time datetime={message.at} class="max-w-[38%] text-end text-[11px] text-muted-foreground">
            <bdi class="sm:hidden">{shortDate.format(new Date(message.at))}</bdi>
            <bdi class="max-sm:hidden">{date.format(new Date(message.at))}</bdi>
          </time>
        </header>
        <RichTextEditor labels={frontdeskEditorLabels(language())} readOnly dir="auto" label={t("Message")} format="html" value={message.body} layout="composer" {starterKit}
          class="border-0! [--rich-text-editor-body-size:0.875rem] [--rich-text-editor-surface:transparent]">
          <RichTextEditorViewport class="p-0! wrap-anywhere">
            {#snippet children({ ready })}{#if !ready}<p>{mailText(message.body)}</p>{/if}{/snippet}
          </RichTextEditorViewport>
        </RichTextEditor>
        <AttachmentLinks files={message.attachments} />
      </article>
    {/each}
    {#if writable && last}
      <div class="flex flex-wrap items-center gap-2 p-4 sm:px-5">
        {#if thread.folder === "drafts"}
          <Button onclick={() => onCompose({ mode: "Edit draft", threadId: thread.id, subject: thread.subject, ...last })}><PenLine {...icon} />{t("Edit draft")}</Button>
        {:else}
          <Button onclick={() => reply(last)}><Reply {...icon} class="rtl:-scale-x-100" />{t("Reply")}</Button>
          <Button onclick={() => forward(last)}><Send {...icon} class="rtl:-scale-x-100" />{t("Forward")}</Button>
        {/if}
      </div>
    {/if}
  </div>
</section>
