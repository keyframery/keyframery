<script lang="ts">
  import { Send } from "@lucide/svelte"
  import { withSource } from "@ui-sdk/svelte/observe"
  import { onDestroy, untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"
  import { RichTextEditor } from "$lib/components/keyframery/rich-text-editor"

  import { currentAgentSource } from "./agent"
  import AttachmentInput from "./comms-attachment-input.svelte"
  import { attachmentFromFile } from "./comms-attachments"
  import type { Attachment } from "./data"
  import { frontdeskEditorLabels } from "./editor-strings"
  import { localeForLanguage } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, LabelledField } from "./kit"
  import { mailText } from "./mail-data"
  import type { ComposeMail } from "./mail-helpers"
  import { useStore } from "./store.svelte"

  let { initial, onClose, onSave }: {
    initial: ComposeMail
    onClose: () => void
    onSave: (id: string, folder?: "drafts" | "sent") => void
  } = $props()

  const toolbar = ["bold", "italic", "underline", "link", "bulletList", "orderedList"] as const
  const starterKit = { heading: false } as const
  const addresses = (text: string) => [...new Set(text.split(/[,;\s]+/).filter(Boolean).map((email) => email.toLowerCase()))]
  const validAddress = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  const t = useT()
  const language = useLanguage()
  const store = useStore()
  const start = untrack(() => initial)
  let to = $state(start.to?.join(", ") ?? "")
  let cc = $state(start.cc?.join(", ") ?? "")
  let bcc = $state(start.bcc?.join(", ") ?? "")
  let showCopies = $state(Boolean(start.cc?.length || start.bcc?.length))
  let subject = $state(start.subject ?? "")
  let body = $state(start.body ?? "")
  let kept = $state.raw(start.attachments ?? [])
  let files = $state.raw<File[]>([])
  let errors = $state.raw<Partial<Record<"to" | "cc" | "bcc" | "subject" | "body" | "action", string>>>({})
  let pending = $state(false)
  const id = $props.id()
  const messageErrorId = id + "-message-error"
  let destroyed = false
  onDestroy(() => { destroyed = true })

  async function save(draft: boolean) {
    if (pending) return
    const recipients = { to: addresses(to), cc: addresses(cc), bcc: addresses(bcc) }
    const next: typeof errors = {}
    for (const field of ["to", "cc", "bcc"] as const) {
      if (recipients[field].some((email) => !validAddress.test(email))) next[field] = t("Enter valid email addresses.")
    }
    if (!draft && !recipients.to.length && !recipients.cc.length && !recipients.bcc.length) next.to = t("Add at least one recipient.")
    if (!draft && !subject.trim()) next.subject = t("Add a subject.")
    if (!draft && !mailText(body) && !kept.length && !files.length && !/<img\b/i.test(body)) next.body = t("Write a message.")
    errors = next
    if (Object.keys(next).length) return

    pending = true
    const source = currentAgentSource()
    const message = { ...recipients, threadId: start.threadId, subject: subject.trim(), body, draft }
    try {
      const attachments: Attachment[] = [...kept, ...await Promise.all(files.map(attachmentFromFile))]
      if (destroyed) return
      withSource(source, () => {
        const id = store.actions.sendMail({ ...message, attachments })
        onSave(id, draft ? "drafts" : start.mode === "Reply" ? undefined : "sent")
      })
    } catch {
      errors = { action: t("The message could not be saved. Try again.") }
      pending = false
    }
  }
</script>

<Dialog open onOpenChange={(next) => { if (!next && !pending) onClose() }}>
  <DialogBackdrop />
  <DialogContent class="max-h-[calc(100dvh-2rem)] overflow-y-auto [--dialog-width:640px]">
    <form novalidate class="flex min-w-0 flex-col gap-3" onsubmit={(event) => { event.preventDefault(); void save(false) }}>
      <DialogHeader>
        <DialogTitle>{t(start.mode)}</DialogTitle>
        <DialogDescription>{t("Draft or send a message from your workspace address.")}</DialogDescription>
      </DialogHeader>
      <div class="flex items-end gap-2">
        <LabelledField name="to" label={t("To")} error={errors.to} class="flex-1">
          <Input dir="auto" type="text" inputmode="email" autocomplete="off" bind:value={to} placeholder={t("Separate addresses with commas.")} />
        </LabelledField>
        <Button type="button" variant="ghost" aria-expanded={showCopies} onclick={() => { showCopies = !showCopies }}>{t("Cc")} / {t("Bcc")}</Button>
      </div>
      {#if showCopies}
        <div class="grid gap-3 sm:grid-cols-2">
          <LabelledField name="cc" label={t("Cc")} error={errors.cc}><Input dir="ltr" inputmode="email" autocomplete="off" bind:value={cc} /></LabelledField>
          <LabelledField name="bcc" label={t("Bcc")} error={errors.bcc}><Input dir="ltr" inputmode="email" autocomplete="off" bind:value={bcc} /></LabelledField>
        </div>
      {/if}
      <LabelledField name="subject" label={t("Subject")} error={errors.subject}>
        <Input dir="auto" bind:value={subject} maxlength={240} readOnly={start.mode === "Reply"} />
      </LabelledField>
      <div class="flex min-w-0 flex-col gap-1.5">
        <div class="text-[13px] font-medium">{t("Message")}</div>
        <RichTextEditor
          label={t("Message")}
          locale={localeForLanguage(language())}
          dir={store.state.appearance.dir}
          layout="composer"
          format="html"
          defaultValue={start.body ?? ""}
          onValueChange={(value) => { if (typeof value === "string") body = value }}
          {toolbar}
          {starterKit}
          counts="none"
          placeholder={t("Write a message…")}
          labels={frontdeskEditorLabels(language(), { emptyDocument: t("Write a message…") })}
          invalid={!!errors.body}
          describedBy={errors.body ? messageErrorId : undefined}
          floatingToolbar={false}
          enableSlashMenu={false}
          class="[--rich-text-editor-body-size:0.875rem] [--rich-text-editor-min-height:6rem]"
        />
        {#if errors.body}<p id={messageErrorId} role="alert" class="text-xs text-destructive">{errors.body}</p>{/if}
      </div>
      {#if kept.length}
        <ul class="flex flex-wrap gap-2">
          {#each kept as file (file.id)}
            <li class="min-w-0 max-w-full">
              <Button size="sm" type="button" class="max-w-full" aria-label={t("Remove file") + ": " + file.name} onclick={() => { kept = kept.filter((item) => item.id !== file.id) }}>
                <span class="truncate">{file.name}</span><span aria-hidden="true">×</span>
              </Button>
            </li>
          {/each}
        </ul>
      {/if}
      {#if kept.length < 5}<AttachmentInput {files} onChange={(next) => { files = next }} maxFiles={5 - kept.length} />{/if}
      {#if errors.action}<p role="alert" class="text-xs text-destructive">{errors.action}</p>{/if}
      <DialogFooter class="flex-wrap">
        <DialogClose disabled={pending}>{t("Cancel")}</DialogClose>
        {#if start.mode !== "Reply"}<Button type="button" disabled={pending} onclick={() => void save(true)}>{t("Save draft")}</Button>{/if}
        <Button variant="primary" type="submit" disabled={pending} data-agent-confirm={"Sends “" + subject + "” to " + [to, cc, bcc].filter(Boolean).join(", ")}>
          <Send {...icon} class="rtl:-scale-x-100" />{t("Send")}
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
