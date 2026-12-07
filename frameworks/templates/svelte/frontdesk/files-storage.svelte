<script lang="ts">
  import { Card, CardContent } from "$lib/components/keyframery/card"
  import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from "$lib/components/keyframery/progress"

  import { mimeInfo } from "./files-kit"
  import { useFileSize, useFilesText, type FilesMessage } from "./files-strings"
  import { localeForLanguage } from "./format"
  import { useLanguage } from "./i18n"

  let { items, used, quota }: { items: { type: string; size: number }[]; used: number; quota: number } = $props()
  const f = useFilesText()
  const formatFileSize = useFileSize()
  const language = useLanguage()
  let rows = $derived.by(() => {
    const groups = new Map<string, { label: FilesMessage; color: string; size: number }>()
    for (const file of items) {
      const { label, color } = mimeInfo(file.type)
      const group = groups.get(label) ?? { label, color, size: 0 }
      group.size += file.size
      groups.set(label, group)
    }
    return [...groups.values()].sort((a, b) => b.size - a.size)
  })
  let total = $derived(rows.reduce((sum, row) => sum + row.size, 0) || 1)
  let underPercent = $derived(used > 0 && used < quota / 100)
  let percent = $derived(new Intl.NumberFormat(localeForLanguage(language()), { style: "percent" }).format(underPercent ? 0.01 : Math.floor(used / Math.max(quota, 1) * 100) / 100))
</script>

<Card class="gap-3 max-lg:row-start-1">
  {#snippet render({ props, children, state })}<aside {...props}>{@render children?.(state)}</aside>{/snippet}
  <CardContent>
    <Progress value={Math.min(used, quota)} max={Math.max(quota, 1)} locale={localeForLanguage(language())} class="[--progress-fill:var(--chart-1)]">
      <ProgressLabel>{f("Storage")}</ProgressLabel>
      <ProgressValue><bdi dir="ltr">{underPercent ? "<" : ""}{percent}</bdi></ProgressValue>
      <ProgressTrack><ProgressIndicator /></ProgressTrack>
    </Progress>
    <p class="mt-2.5 text-xs text-muted-foreground">
      {#each f("{used} of {total} used").split(/(\{used\}|\{total\})/) as part}
        {#if part === "{used}" || part === "{total}"}
          <bdi>{formatFileSize(part === "{used}" ? used : quota)}</bdi>
        {:else}{part}{/if}
      {/each}
    </p>
    {#if rows.length}
      <div class="mt-4 border-t border-border pt-3.5 max-lg:hidden">
        <div aria-hidden="true" class="mb-3 flex h-1.5 overflow-hidden rounded-full bg-muted">
          {#each rows as row (row.label)}<span class="h-full" style:width={`${row.size / total * 100}%`} style:background={row.color}></span>{/each}
        </div>
        <ul class="grid gap-2 text-xs">
          {#each rows as row (row.label)}
            <li class="flex items-center gap-2">
              <span aria-hidden="true" class="size-2 shrink-0 rounded-full" style:background={row.color}></span>
              <span class="min-w-0 flex-1 truncate">{f(row.label)}</span>
              <bdi class="text-muted-foreground tabular-nums">{formatFileSize(row.size)}</bdi>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </CardContent>
</Card>
