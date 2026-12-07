<script lang="ts">
  import { FolderClosed, FolderPlus, LayoutGrid, List, Search, Upload } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Card } from "$lib/components/keyframery/card"
  import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Input } from "$lib/components/keyframery/input"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

  import type { Folder, WorkspaceFile } from "./data"
  import { ErrorPage } from "./errors"
  import FileDialogs from "./files-actions.svelte"
  import { filePath, folderPath, mimeInfo, type FileOperation } from "./files-kit"
  import FileMark from "./files-mark.svelte"
  import FileMenu from "./files-menu.svelte"
  import NewFolderDialog from "./files-new-folder.svelte"
  import StorageBreakdown from "./files-storage.svelte"
  import { useFileSize, useFilesText } from "./files-strings"
  import UploadDialog from "./files-upload.svelte"
  import { date } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, storageQuota, storageUsed, storedItems, useStore } from "./store.svelte"

  type FileRow = { kind: "folder"; item: Folder } | { kind: "file"; item: WorkspaceFile }
  type SelectedFile = { file: WorkspaceFile; operation: FileOperation }

  let { folderId }: { folderId?: string } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const f = useFilesText()
  const language = useLanguage()
  const formatFileSize = useFileSize()
  let display = $derived(router.query.get("view") === "grid" ? "grid" : "list")
  let writable = $derived(can(store.state, "files:write"))
  let folder = $derived(store.state.folders.find(({ id }) => id === folderId))
  let search = $state("")
  let dialog = $state<"folder" | "upload" | null>(null)
  let selected = $state.raw<SelectedFile | null>(null)
  let query = $derived(search.trim().toLocaleLowerCase())
  const matches = (name: string) => name.toLocaleLowerCase().includes(query)
  let folders = $derived(store.state.folders.filter((item) => item.parentId === folderId && matches(item.name)))
  let files = $derived(store.state.files.filter((item) => (!folderId || item.folderId === folderId) && matches(item.name)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
  let rows: FileRow[] = $derived([
    ...folders.map((item) => ({ kind: "folder" as const, item })),
    ...files.map((item) => ({ kind: "file" as const, item })),
  ])
  let selectedFile = $derived(selected && (
    store.state.files.find(({ id }) => id === selected?.file.id) ?? (selected.operation === "delete" ? selected.file : undefined)
  ))
  let used = $derived(storageUsed(store.state))
  let quota = $derived(storageQuota(store.state))
  const withView = (path: string) => display === "grid" ? `${path}?view=grid` : path
  const rowPath = (row: FileRow) => withView(row.kind === "folder" ? folderPath(row.item.id) : filePath(row.item.id))
  const manage = (file: WorkspaceFile, operation: FileOperation) => { selected = { file, operation } }
</script>

{#snippet title()}
  {#if folder}<bdi class="break-all">{folder.name}</bdi>{:else}{t("Files")}{/if}
{/snippet}

{#if folderId && !folder}
  <ErrorPage code="404" />
{:else}
  <div class={pageStack}>
    <PageHeader
      {title} description={folder ? undefined : f("Browse, organize and share workspace files.")}
      back={folder ? { to: withView(folder.parentId ? folderPath(folder.parentId) : "/files"), label: t("Go back") } : undefined}
    >
      {#snippet actions()}
        {#if writable}
          <Button onclick={() => { dialog = "folder" }}><FolderPlus {...icon} />{f("New folder")}</Button>
          <Button variant="primary" onclick={() => { dialog = "upload" }}><Upload {...icon} />{f("Upload files")}</Button>
        {/if}
      {/snippet}
    </PageHeader>
    <div class="grid min-w-0 items-start gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1fr)_15rem]">
      <div class="flex min-w-0 flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="relative min-w-0 flex-1 sm:max-w-72">
            <Search {...icon} class="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" aria-label={f("Search files and folders")} placeholder={f("Search files and folders")} class="w-full ps-8" value={search} oninput={(event) => { search = event.currentTarget.value }} />
          </div>
          <SegmentedControl aria-label={f("File view")} value={display} onValueChange={(value) => router.setQuery({ view: value === "grid" ? "grid" : null })}>
            <SegmentedControlItem aria-label={f("List")} value="list"><List {...icon} /></SegmentedControlItem>
            <SegmentedControlItem aria-label={f("Grid")} value="grid"><LayoutGrid {...icon} /></SegmentedControlItem>
          </SegmentedControl>
        </div>
        {#if !rows.length}
          <Card>
            <Empty class="min-h-52">
              <EmptyHeader>
                <EmptyMedia variant="icon"><FolderClosed {...icon} /></EmptyMedia>
                <EmptyTitle>{query ? f("No matching files or folders") : f("This folder is empty")}</EmptyTitle>
              </EmptyHeader>
            </Empty>
          </Card>
        {:else if display === "list"}
          <Card class="gap-0 p-0">
            <Table aria-label={folder?.name ?? f("All files")} class="w-full table-fixed [--table-height:var(--fd-row-tall,3.5rem)]">
              <TableHeader><TableRow>
                <TableHead class="ps-3 text-start sm:ps-4">{f("File name")}</TableHead>
                <TableHead class="hidden w-28 text-start sm:table-cell">{f("Type")}</TableHead>
                <TableHead class="hidden w-28 text-start md:table-cell">{f("Modified")}</TableHead>
                <TableHead class="w-[4.5rem] text-end sm:w-24">{f("Size")}</TableHead>
                {#if writable}<TableHead class="w-10"><span class="sr-only">{f("File actions")}</span></TableHead>{/if}
              </TableRow></TableHeader>
              <TableBody>
                {#each rows as row (row.item.id)}
                  {@const file = row.kind === "file" ? row.item : undefined}
                  {@const parentId = row.kind === "file" ? row.item.folderId : row.item.parentId}
                  {@const parent = !folder && parentId ? store.state.folders.find(({ id }) => id === parentId) : undefined}
                  <TableRow>
                    <TableCell class="ps-3 sm:ps-4">
                      <div class="flex min-w-0 items-center gap-2.5">
                        <FileMark {file} />
                        <div class="grid min-w-0">
                          <InlineLink to={rowPath(row)} class="w-fit min-w-0 max-w-full [&_[data-slot=button-label]]:min-w-0" label={row.item.name}><bdi class="min-w-0 truncate">{row.item.name}</bdi></InlineLink>
                          {#if parent}<InlineLink to={folderPath(parent.id)} class="w-fit min-w-0 max-w-full py-0 text-xs font-normal text-muted-foreground [&_[data-slot=button-label]]:min-w-0"><bdi class="min-w-0 truncate">{parent.name}</bdi></InlineLink>{/if}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell class="hidden text-muted-foreground sm:table-cell">{file ? f(mimeInfo(file.type).label) : t("Folder")}</TableCell>
                    <TableCell class="hidden text-xs text-muted-foreground md:table-cell"><bdi>{date(file?.updatedAt ?? row.item.createdAt, language())}</bdi></TableCell>
                    <TableCell class="text-end text-xs text-muted-foreground"><bdi>{file ? formatFileSize(file.size) : "—"}</bdi></TableCell>
                    {#if writable}<TableCell class="px-1 text-end">{#if file}<FileMenu {file} onAction={(operation) => manage(file, operation)} />{/if}</TableCell>{/if}
                  </TableRow>
                {/each}
              </TableBody>
            </Table>
          </Card>
        {:else}
          <ul class="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-3">
            {#each rows as row (row.item.id)}
              {@const file = row.kind === "file" ? row.item : undefined}
              <li class="min-w-0">
                <Card class="relative h-full gap-2 p-3.5">
                  <div class="flex items-center justify-between gap-2">
                    <FileMark {file} />
                    {#if writable && file}<div class="relative z-[1]"><FileMenu {file} onAction={(operation) => manage(file, operation)} /></div>{/if}
                  </div>
                  <LinkButton variant="ghost" link={linkProps(router, rowPath(row))} class="h-auto min-w-0 justify-start rounded-sm bg-none! p-0 text-start shadow-none! [&_[data-slot=button-label]]:min-w-0 after:absolute after:inset-0">
                    <bdi class="min-w-0 truncate">{row.item.name}</bdi>
                  </LinkButton>
                  <span class="text-xs text-muted-foreground">{#if file}<bdi>{formatFileSize(file.size)}</bdi>{:else}{t("Folder")}{/if}</span>
                </Card>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
      <StorageBreakdown items={storedItems(store.state)} {used} {quota} />
    </div>
    {#if writable && dialog === "folder"}<NewFolderDialog parent={folder} onClose={() => { dialog = null }} />{/if}
    {#if writable && dialog === "upload"}<UploadDialog {folder} available={quota - used} onClose={() => { dialog = null }} />{/if}
    {#if writable && selected && selectedFile}
      {#key selectedFile.id}<FileDialogs file={selectedFile} operation={selected.operation} onClose={() => { selected = null }} />{/key}
    {/if}
  </div>
{/if}
