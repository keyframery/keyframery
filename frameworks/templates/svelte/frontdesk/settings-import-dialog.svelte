<script lang="ts">
  import { Download } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { FileInput, FileInputDropzone, FileInputDropzoneIcon, FileInputItem, FileInputItemRemove, FileInputList, FileInputTrigger } from "$lib/components/keyframery/file-input"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

  import { count } from "./format"
  import { useT } from "./i18n"
  import { downloadText, icon } from "./kit"
  import { readMemberCsv } from "./settings-csv"
  import { availableSeats, memberCsvTemplate, roleOptions, rowIssues, validateCsv } from "./settings-team"
  import { useStore } from "./store.svelte"

  let { onClose }: { onClose: () => void } = $props()
  const store = useStore()
  const t = useT()
  let files = $state<File[]>([])
  let loaded = $state.raw<{ file: File; parsed: ReturnType<typeof readMemberCsv> | null } | null>(null)
  let fileError = $state("")
  let actionError = $state("")
  let file = $derived(files[0])
  $effect(() => {
    const current = file
    if (!current) return
    let active = true
    current.text().then(
      (content) => { if (active) loaded = { file: current, parsed: readMemberCsv(content) } },
      () => { if (active) loaded = { file: current, parsed: null } },
    )
    return () => { active = false }
  })

  let parsed = $derived(loaded?.file === file ? loaded?.parsed : undefined)
  let preview = $derived(parsed ? validateCsv(parsed, store.state) : null)
  let options = $derived(roleOptions(store.state))
  let ready = $derived(!!preview?.validHeader && preview.malformedRow === undefined && preview.errors.length === 0 && preview.rows.length > 0 && preview.rows.length <= availableSeats(store.state))
  let error = $derived(fileError || (parsed === null ? t("This file could not be read.")
    : preview?.malformedRow ? t("Row {row} has an invalid quoted field.").replace("{row}", count(preview.malformedRow, t.language))
    : preview && !preview.validHeader ? t("Include an email column and use unique column headers.")
    : preview && !preview.rows.length && !preview.errors.length ? t("Add at least one member below the header.")
    : preview && preview.rows.length > availableSeats(store.state) ? t("Your plan does not have enough seats for this import.")
    : ""))

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (!ready || !preview) return
    try {
      store.actions.importMembers(preview.rows)
      onClose()
    } catch {
      actionError = t("The import could not be completed. Review the file and try again.")
    }
  }
</script>

<Dialog open onOpenChange={(next) => { if (!next) onClose() }}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:580px]">
    <form novalidate onsubmit={submit} class="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{t("Import members")}</DialogTitle>
        <DialogDescription>{t("Upload a CSV with email, name and role columns. Only email is required.")}</DialogDescription>
      </DialogHeader>
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span class="text-muted-foreground">{t("Rows without a role are invited as members.")}</span>
        <Button size="sm" variant="ghost" onclick={() => downloadText("larkspur-member-template.csv", memberCsvTemplate)}><Download {...icon} />{t("Download template")}</Button>
      </div>
      <FileInput
        name="members-csv" accept={[".csv", "text/csv"]} maxSize={1_000_000} value={files}
        onValueChange={(newFiles) => { files = newFiles; fileError = ""; actionError = "" }}
        onReject={(rejected) => {
          files = []
          fileError = rejected.some(({ reasons }) => reasons.includes("file-too-large"))
            ? t("Choose a CSV file no larger than 1 MB.")
            : t("Choose a CSV file.")
        }}
      >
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
      {#if file && parsed === undefined}<p role="status" class="text-xs text-muted-foreground">{t("Reading file…")}</p>{/if}
      {#if error}<p role="alert" class="text-[13px] text-destructive">{error}</p>{/if}
      {#if preview?.errors.length}
        <div role="alert" class="rounded-[9px] border border-destructive/30 px-3 py-2 text-[13px]">
          <p class="font-medium text-destructive">{t("Fix these rows and upload the file again.")}</p>
          <ul class="mt-1.5 max-h-28 space-y-1 overflow-y-auto text-xs text-muted-foreground">
            {#each preview.errors as { row, issue } (row)}<li>{t("Row {row}").replace("{row}", count(row, t.language))} · {t(rowIssues[issue])}</li>{/each}
          </ul>
        </div>
      {/if}
      {#if preview?.rows.length}
        <div class="min-w-0">
          <p class="mb-1.5 text-[13px] font-medium">
            {preview.rows.length === 1 ? t("Preview · {count} valid row").replace("{count}", count(1, t.language)) : t("Preview · {count} valid rows").replace("{count}", count(preview.rows.length, t.language))}
          </p>
          <div class="max-h-44 overflow-auto rounded-[9px] border border-border">
            <Table aria-label={t("Import preview")} class="w-full">
              <TableHeader>
                <TableRow>
                  <TableHead class="text-start"><span class="sm:hidden">{t("Person")}</span><span class="hidden sm:inline">{t("Email")}</span></TableHead>
                  <TableHead class="hidden text-start sm:table-cell">{t("Name")}</TableHead>
                  <TableHead class="text-start">{t("Role")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {#each preview.rows as { email, name, role } (email)}
                  <TableRow>
                    <TableCell class="whitespace-normal">
                      {#if name}<span class="block font-medium sm:hidden">{name}</span>{/if}
                      <bdi class="break-all">{email}</bdi>
                    </TableCell>
                    <TableCell class="hidden sm:table-cell">{name || "—"}</TableCell>
                    <TableCell>{options.find(({ value }) => value === role)?.label ?? role}</TableCell>
                  </TableRow>
                {/each}
              </TableBody>
            </Table>
          </div>
        </div>
      {/if}
      {#if actionError}<p role="alert" class="text-[13px] text-destructive">{actionError}</p>{/if}
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <Button type="submit" variant="primary" disabled={!ready} data-agent-confirm={`Invites ${preview?.rows.length ?? 0} members from ${file?.name ?? "the CSV"}`}>{t("Import members")}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
