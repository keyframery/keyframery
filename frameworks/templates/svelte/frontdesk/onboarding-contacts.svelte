<script lang="ts">
  import { Download } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import {
    FileInput, FileInputDropzone, FileInputDropzoneIcon, FileInputItem, FileInputItemRemove, FileInputList, FileInputTrigger,
  } from "$lib/components/keyframery/file-input"

  import { count } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { downloadText, icon } from "./kit"
  import { contactsTemplate, readContacts, type ContactRow } from "./onboarding-kit"
  import { useStore } from "./store.svelte"
  import { counted, fill } from "./team-strings"

  let { onRows }: { onRows: (rows: ContactRow[] | null) => void } = $props()
  const store = useStore()
  const t = useT()
  const language = useLanguage()
  let files = $state<File[]>([])
  let preview = $state.raw<ReturnType<typeof readContacts> | null>(null)
  let unreadable = $state(false)
  let fileError = $state("")
  const limit = 1_000_000

  $effect(() => {
    const file = files[0]
    let active = true
    preview = null
    unreadable = false
    onRows(null)
    if (!file) return
    void file.text().then((content) => {
      if (!active) return
      const parsed = readContacts(content, store.state)
      preview = parsed
      onRows(parsed.rows.length && !parsed.problem ? parsed.rows : null)
    }, () => { if (active) unreadable = true })
    return () => { active = false }
  })

  let problem = $derived(fileError || (unreadable ? t("This file could not be read.") : preview?.problem
    ? fill(t(preview.problem.message), { row: preview.problem.row ?? "" }) : ""))
</script>

<div class="flex flex-col gap-3">
  <div class="flex flex-wrap items-center justify-between gap-2 text-[12px]">
    <span class="text-muted-foreground">{t("Columns: name and email, plus title and phone if you have them.")}</span>
    <Button type="button" size="sm" variant="ghost" onclick={() => downloadText("larkspur-contacts-template.csv", contactsTemplate)}><Download {...icon} />{t("Download template")}</Button>
  </div>
  <FileInput name="contacts-csv" accept={[".csv", "text/csv"]} maxSize={limit} value={files}
    onValueChange={(next) => { files = next; fileError = "" }}
    onReject={(rejected) => {
      files = []
      fileError = rejected.some(({ reasons }) => reasons.includes("file-too-large"))
        ? t("This file is over 1 MB. Split it into smaller files.") : t("Choose a CSV file.")
    }}>
    <FileInputDropzone>
      <FileInputDropzoneIcon />
      <p class="font-medium text-foreground">{t("Drop your CSV here")}</p>
      <FileInputTrigger>{t("Browse files")}</FileInputTrigger>
    </FileInputDropzone>
    <FileInputList aria-label={t("Selected file")}>
      <FileInputItem>
        {#snippet children({ file: selected })}
          <span class="min-w-0 flex-1 truncate text-[13px] font-medium">{selected.name}</span>
          <FileInputItemRemove aria-label={t("Remove file")} />
        {/snippet}
      </FileInputItem>
    </FileInputList>
  </FileInput>
  {#if problem}<p role="alert" class="text-[13px] text-destructive">{problem}</p>{/if}
  {#if preview && !preview.problem}
    <div class="flex flex-col gap-2">
      <p class="text-[13px]" role="status">
        {counted(t, preview.rows.length, "{count} contact ready to import", "{count} contacts ready to import")}
        {#if preview.skipped > 0}<span class="text-muted-foreground"> · {counted(t, preview.skipped, "{count} row skipped (missing or repeated email)", "{count} rows skipped (missing or repeated email)")}</span>{/if}
      </p>
      {#if preview.rows.length > 0}
        <div class="overflow-x-auto rounded-[10px] shadow-[inset_0_0_0_1px_var(--border)]">
          <table class="w-full text-start text-[13px]">
            <caption class="sr-only">{t("First rows of the import")}</caption>
            <thead class="text-[12px] text-muted-foreground">
              <tr class="border-b border-border">
                <th scope="col" class="px-3 py-2 text-start font-medium">{t("Name")}</th>
                <th scope="col" class="px-3 py-2 text-start font-medium">{t("Email")}</th>
                <th scope="col" class="px-3 py-2 text-start font-medium max-sm:hidden">{t("Title")}</th>
              </tr>
            </thead>
            <tbody>
              {#each preview.rows.slice(0, 5) as row (row.email)}
                <tr class="border-b border-border last:border-0">
                  <td class="px-3 py-2 font-medium" dir="auto">{row.name}</td>
                  <td class="px-3 py-2"><bdi>{row.email}</bdi></td>
                  <td class="px-3 py-2 text-muted-foreground max-sm:hidden" dir="auto">{row.title || "—"}</td>
                </tr>
              {/each}
            </tbody>
          </table>
          {#if preview.rows.length > 5}<p class="border-t border-border px-3 py-2 text-[12px] text-muted-foreground">{fill(t("And {count} more"), { count: count(preview.rows.length - 5, language()) })}</p>{/if}
        </div>
      {/if}
    </div>
  {/if}
</div>
