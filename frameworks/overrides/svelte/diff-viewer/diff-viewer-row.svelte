<script module lang="ts">
  import type { CodeBlockLanguage } from "$lib/components/keyframery/core/code-block-core"
  import type { DiffLine, SplitRow } from "$lib/components/keyframery/core/diff-viewer-core"

  type OwnProps = {
    line?: DiffLine
    split?: SplitRow
    language: CodeBlockLanguage
    words: boolean
  }

  export type DiffViewerRowProps = OwnProps
</script>

<script lang="ts">
  /* One row: a unified line (old number, new number, sign, code) or a split row (two cells). Internal to DiffViewerLines. */

  import LineText from "./diff-viewer-line-text.svelte"

  let { line, split, language, words }: DiffViewerRowProps = $props()

  const signs = { added: "+", removed: "−", context: " " } as const
  const cells = $derived(split
      ? ([
          { side: "old", line: split.left, number: split.left?.old },
          { side: "new", line: split.right, number: split.right?.new },
        ] as const)
      : [])
</script>

{#if line}
  <div data-slot="diff-viewer-line" data-kind={line.kind}>
    <span data-slot="diff-viewer-line-number" data-side="old" aria-hidden="true">{line.old}</span>
    <span data-slot="diff-viewer-line-number" data-side="new" aria-hidden="true">{line.new}</span>
    <span data-slot="diff-viewer-line-sign" aria-hidden="true">{signs[line.kind]}</span>
    <LineText {line} {language} {words} />
  </div>
{:else}
  <div data-slot="diff-viewer-row">
    {#each cells as cell (cell.side)}
      <div data-slot="diff-viewer-cell" data-side={cell.side} data-kind={cell.line ? cell.line.kind : 'empty'}>
        <span data-slot="diff-viewer-line-number" data-side={cell.side} aria-hidden="true">{cell.line ? cell.number : null}</span>
        <span data-slot="diff-viewer-line-sign" aria-hidden="true">{cell.line ? signs[cell.line.kind] : null}</span>
        {#if cell.line}
          <LineText line={cell.line} {language} {words} />
        {:else}
          <span data-slot="diff-viewer-line-content"></span>
        {/if}
      </div>
    {/each}
  </div>
{/if}
