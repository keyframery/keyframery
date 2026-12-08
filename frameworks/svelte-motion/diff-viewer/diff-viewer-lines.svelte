<script module lang="ts">
  import type { CodeBlockLanguage } from "$lib/components/keyframery/core/code-block-core"
  import { type DiffLine, type DiffView, type SplitRow, splitRows } from "$lib/components/keyframery/core/diff-viewer-core"

  export type DiffViewerLinesProps = { lines: DiffLine[]; view: DiffView; language: CodeBlockLanguage; words: boolean }

  const firstPaint = 240
  const chunk = 64
  const splitCache = new WeakMap<DiffLine[], SplitRow[]>()

  function splitOf(lines: DiffLine[]) {
    let rows = splitCache.get(lines)
    if (!rows) splitCache.set(lines, (rows = splitRows(lines)))
    return rows
  }
</script>

<script lang="ts">
  import Row from "./diff-viewer-row.svelte"

  let { lines, view, language, words }: DiffViewerLinesProps = $props()
  let ready = $state.raw<DiffLine[]>()

  $effect(() => {
    const current = lines
    if (current.length <= firstPaint) return
    const timer = setTimeout(() => (ready = current))
    return () => clearTimeout(timer)
  })

  const visible = $derived(lines.length <= firstPaint || ready === lines ? lines : lines.slice(0, firstPaint))
  type Row = { line?: DiffLine; split?: SplitRow }
  const rows: Row[] = $derived(view === "split" ? splitOf(visible).map((split) => ({ split })) : visible.map((line) => ({ line })))
  const chunks = $derived.by(() => {
    if (rows.length <= chunk * 2) return null
    const out: Row[][] = []
    for (let i = 0; i < rows.length; i += chunk) out.push(rows.slice(i, i + chunk))
    return out
  })
</script>

{#if chunks}
  {#each chunks as rows}
    <div data-slot="diff-viewer-chunk" class="[content-visibility:auto] [contain-intrinsic-size:auto_calc(64*1.7em)]">
      {#each rows as row}
        <Row line={row.line} split={row.split} {language} {words} />
      {/each}
    </div>
  {/each}
{:else}
  {#each rows as row}
    <Row line={row.line} split={row.split} {language} {words} />
  {/each}
{/if}
