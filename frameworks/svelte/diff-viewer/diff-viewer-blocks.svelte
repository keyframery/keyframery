<script module lang="ts">
  import type { CodeBlockLanguage } from "$lib/components/keyframery/core/code-block-core"
  import type { DiffBlock, DiffView } from "$lib/components/keyframery/core/diff-viewer-core"

  type OwnProps = {
    blocks: DiffBlock[]
    view: DiffView
    expanded: string[]
    review: boolean
    language: CodeBlockLanguage
    words: boolean
  }

  export type DiffViewerBlocksProps = OwnProps
</script>

<script lang="ts">
  /* Every block of the diff: folds, opened folds, hunk headers (fold, range, review) and hunks. */

  import DiffViewerAccept from "./diff-viewer-accept.svelte"
  import DiffViewerExpanded from "./diff-viewer-expanded.svelte"
  import DiffViewerFold from "./diff-viewer-fold.svelte"
  import DiffViewerGap from "./diff-viewer-gap.svelte"
  import DiffViewerHunk from "./diff-viewer-hunk.svelte"
  import DiffViewerHunkHeader from "./diff-viewer-hunk-header.svelte"
  import DiffViewerLines from "./diff-viewer-lines.svelte"
  import DiffViewerReject from "./diff-viewer-reject.svelte"
  import DiffViewerStatus from "./diff-viewer-status.svelte"
  import DiffViewerUndo from "./diff-viewer-undo.svelte"

  let { blocks, view, expanded, review, language, words }: DiffViewerBlocksProps = $props()

  const open = (block: DiffBlock) => !!block.gap && expanded.includes(block.gap.key)
  const keyOf = (block: DiffBlock) => (block.type === "gap" ? block.gap.key : String(block.hunk.index))
</script>

{#each blocks as block (keyOf(block))}
  {#if block.gap && open(block) && block.gap.lines}
    <DiffViewerExpanded value={block.gap.key}>
      <DiffViewerLines lines={block.gap.lines} {view} {language} {words} />
    </DiffViewerExpanded>
  {/if}
  {#if block.type === 'gap'}
    {#if !(open(block) && block.gap.lines)}
      <DiffViewerGap value={block.gap.key}>
        <DiffViewerFold value={block.gap.key} />
      </DiffViewerGap>
    {/if}
  {:else}
    {#if (block.gap && !open(block)) || review}
      <DiffViewerHunkHeader value={String(block.hunk.index)}>
        {#if block.gap && !open(block)}
          <DiffViewerFold value={block.gap.key} />
        {/if}
        <span data-slot="diff-viewer-range">{block.hunk.range}{#if block.hunk.section}<span data-slot="diff-viewer-section">{" "}{block.hunk.section}</span>{/if}</span>
        {#if review}
          <span data-slot="diff-viewer-review">
            <DiffViewerReject value={String(block.hunk.index)} />
            <DiffViewerAccept value={String(block.hunk.index)} />
            <DiffViewerStatus value={String(block.hunk.index)} />
            <DiffViewerUndo value={String(block.hunk.index)} />
          </span>
        {/if}
      </DiffViewerHunkHeader>
    {/if}
    <DiffViewerHunk value={String(block.hunk.index)}>
      <DiffViewerLines lines={block.hunk.lines} {view} {language} {words} />
    </DiffViewerHunk>
  {/if}
{/each}
