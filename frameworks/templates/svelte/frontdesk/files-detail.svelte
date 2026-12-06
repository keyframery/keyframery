<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"

  import type { WorkspaceFile } from "./data"
  import { ErrorPage } from "./errors"
  import FileDialogs from "./files-actions.svelte"
  import { folderPath, mimeInfo, type FileOperation } from "./files-kit"
  import FileMark from "./files-mark.svelte"
  import FileMenu from "./files-menu.svelte"
  import FilePreview from "./files-preview.svelte"
  import { useFileSize, useFilesText } from "./files-strings"
  import { date } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import { useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"

  let { id }: { id: string } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const f = useFilesText()
  const formatFileSize = useFileSize()
  const language = useLanguage()
  let operation = $state<FileOperation | null>(null)
  let removalFile = $state.raw<WorkspaceFile>()
  let file = $derived(store.state.files.find((item) => item.id === id) ?? removalFile)
  let folder = $derived(store.state.folders.find(({ id }) => id === file?.folderId))
  let owner = $derived(store.state.team.find(({ id }) => id === file?.ownerId))
  let writable = $derived(can(store.state, "files:write"))
  let to = $derived((folder ? folderPath(folder.id) : "/files") + (router.query.get("view") === "grid" ? "?view=grid" : ""))
  let returnAfterDelete = $derived.by(() => {
    const destination = to
    return () => router.navigate(destination)
  })

  function manage(row: WorkspaceFile, next: FileOperation) {
    if (next === "delete") removalFile = row
    operation = next
  }

  function closeDialog() {
    operation = null
    removalFile = undefined
  }
</script>

{#if !file}
  <ErrorPage code="404" />
{:else}
  {@const row = file}
  <div class={pageStack}>
    <PageHeader back={{ to, label: t("Go back") }}>
      {#snippet title()}<bdi class="break-all">{row.name}</bdi>{/snippet}
      {#snippet lead()}<FileMark file={row} />{/snippet}
      {#snippet description()}<bdi>{formatFileSize(row.size)}</bdi> · {f(mimeInfo(row.type).label)}{/snippet}
      {#snippet actions()}
        {#if writable}
          <Button onclick={() => { operation = "share" }}>{f("Share")}</Button>
          <FileMenu file={row} includeShare={false} onAction={(value) => manage(row, value)} />
        {/if}
      {/snippet}
    </PageHeader>
    <div class="grid min-w-0 items-start gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1fr)_16rem]">
      <FilePreview file={row} />
      <Card>
        {#snippet render({ props, children, state })}<aside {...props}>{@render children?.(state)}</aside>{/snippet}
        <CardHeader>
          <CardTitle>
            {#snippet render({ props, children, state })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}
            {f("Details")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl class="grid gap-3 text-[13px]">
            <div><dt class="text-xs text-muted-foreground">{f("Owner")}</dt><dd class="mt-1 flex items-center gap-2"><PersonAvatar person={owner} />{owner?.name ?? "—"}</dd></div>
            <div><dt class="text-xs text-muted-foreground">{t("Folder")}</dt><dd>{#if folder}<InlineLink {to}>{folder.name}</InlineLink>{:else}{f("Workspace files")}{/if}</dd></div>
            <div><dt class="text-xs text-muted-foreground">{f("Modified")}</dt><dd><bdi>{date(row.updatedAt, language())}</bdi></dd></div>
            <div><dt class="text-xs text-muted-foreground">{f("Shared with")}</dt><dd>{row.sharedWith.length ? row.sharedWith.map((share) => store.state.team.find(({ id }) => id === share.memberId)?.name).filter(Boolean).join(", ") : f("No shares")}</dd></div>
          </dl>
        </CardContent>
      </Card>
    </div>
    {#if writable && operation}
      <FileDialogs file={row} {operation} onClose={closeDialog} onDelete={returnAfterDelete} />
    {/if}
  </div>
{/if}
