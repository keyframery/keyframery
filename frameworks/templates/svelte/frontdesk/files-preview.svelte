<script lang="ts">
  import { Download, FileText } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"

  import type { WorkspaceFile } from "./data"
  import { useFilesText } from "./files-strings"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import { localUrl } from "./store.svelte"

  const raster = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif", "image/bmp"])
  const text = new Set(["text/plain", "text/csv", "text/markdown", "application/json"])
  let { file }: { file: WorkspaceFile } = $props()
  const f = useFilesText()
  const t = useT()
  let url = $derived(localUrl(file.url))
  let isText = $derived(text.has(file.type))
  let preview = $state<string | null>()
  let failed = $state(false)

  $effect(() => {
    const source = url
    preview = undefined
    failed = false
    if (!source || !isText) return
    const request = new AbortController()
    void fetch(source, { signal: request.signal })
      .then((response) => response.blob())
      .then((blob) => blob.slice(0, 64_000).text())
      .then(
        (value) => { if (!request.signal.aborted) preview = value },
        () => { if (!request.signal.aborted) preview = null },
      )
    return () => request.abort()
  })
</script>

<Card class="min-w-0 gap-3">
  <CardHeader class="flex flex-wrap items-center justify-between gap-2">
    <CardTitle>
      {#snippet render({ props, children, state })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}
      {f("Preview")}
    </CardTitle>
    {#if url}
      <Button size="sm">
        {#snippet render({ props, children, state })}<a {...props} href={url} download={file.name}>{@render children?.(state)}</a>{/snippet}
        <Download {...icon} />{f("Download")}
      </Button>
    {/if}
  </CardHeader>
  <CardContent class="min-w-0">
    {#if url && !failed && isText && preview !== null}
      {#if preview === undefined}
        <p role="status" class="p-5 text-sm text-muted-foreground">{t("Reading file…")}</p>
      {:else}
        <pre class="min-h-72 overflow-auto rounded-lg bg-muted/45 p-4 text-left font-mono text-[13px] leading-6 [tab-size:2]" dir="auto">{preview}</pre>
      {/if}
    {:else if url && !failed && raster.has(file.type)}
      <img src={url} alt={file.name} width={960} height={540} class="max-h-[60svh] w-full rounded-lg bg-muted/45 object-contain" onerror={() => { failed = true }} />
    {:else if url && !failed && file.type.startsWith("video/")}
      <!-- svelte-ignore a11y_media_has_caption (Workspace uploads are previewed as supplied, including any embedded captions.) -->
      <video src={url} aria-label={file.name} controls preload="metadata" class="aspect-video w-full rounded-lg bg-muted/45 object-contain" onerror={() => { failed = true }}></video>
    {:else if url && !failed && file.type.startsWith("audio/")}
      <audio src={url} aria-label={file.name} controls preload="metadata" class="w-full" onerror={() => { failed = true }}></audio>
    {:else}
      <Empty class="min-h-64">
        <EmptyHeader>
          <EmptyMedia variant="icon"><FileText {...icon} /></EmptyMedia>
          <EmptyTitle>{f("Preview is unavailable for this file.")}</EmptyTitle>
          {#if !url}<EmptyDescription>{f("This sample file contains metadata only.")}</EmptyDescription>{/if}
        </EmptyHeader>
      </Empty>
    {/if}
  </CardContent>
</Card>
