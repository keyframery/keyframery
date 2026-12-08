<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { keepFinished, look, type MarkdownComponents, parts, rootMotion } from "./parts"

  type OwnProps = {
      /** The markdown. Pass markdown as a string. */
      content?: string | null
      /** True while the text is still arriving: its end reads as unfinished, and the caret shows. */
      streaming?: boolean
      /** Show the caret while streaming. Default true. */
      caret?: boolean
      /** Your own elements, by tag name, and `codeBlock` for fenced code. Keep the object stable. */
      components?: MarkdownComponents
      speed?: Speed
  }

  export type MarkdownProps = Omit<PartProps<ComponentProps<typeof parts.Root>>, keyof OwnProps | "children"> & OwnProps
</script>

<script lang="ts">
  /* Streaming markdown: the answer's text, drawn block by block. Pass the string as `content`; set `streaming` while it is still arriving.
     - Steady: every block is drawn from its own source and kept as it is while later text arrives, so
       finished blocks never re-render or move; only the last block grows.
     - Rise: a new block fades up out of a soft blur as it arrives (scales with --kf-flourish).
     - Caret: while `streaming`, a slim caret sits at the end of the text and pulses softly. */
  import { type MarkdownBlock, parseMarkdown } from "$lib/components/keyframery/core/markdown-core"
  import { cn } from "$lib/utils"
  import MarkdownBlockView from "./markdown-block.svelte"
  import MarkdownCaret from "./markdown-caret.svelte"
  let { class: className, style, content, streaming = false, caret = true, components, speed, ...rest }: MarkdownProps = $props()
  const readSpeed = useSpeed(() => speed)
  /* Keep the objects for finished blocks as the latest block grows. */
  let previous: MarkdownBlock[] = []
  let parsed: { source: string; streaming: boolean } | undefined
  function parse(): MarkdownBlock[] {
    const source = content ?? ""
    if (parsed && parsed.source === source && parsed.streaming === streaming) return previous
    parsed = { source, streaming: streaming }
    previous = keepFinished(parseMarkdown(source, { streaming: streaming }), previous)
    return previous
  }
  const mark = $derived(streaming && caret)
</script>

<parts.Root {...rest} {streaming} style={withSpeedStyle(style, readSpeed())} class={cn(rootMotion, look, className)}>
  {#each [parse()] as blocks (0)}
    {#each blocks as block, i (i)}
      <MarkdownBlockView {block} {components} caret={mark && i === blocks.length - 1} />
    {/each}
    {#if mark && !blocks.length}
      <p data-slot="markdown-paragraph">
        <MarkdownCaret />
      </p>
    {/if}
  {/each}
</parts.Root>

<style>
  :global {
    /* kf-markdown: the keyframes this part animates with (React's <style href="kf-markdown">), shipped with the component. */
    @keyframes kf-markdown-rise{from{opacity:0;translate:0 calc(6px*var(--kf-flourish,1));filter:blur(calc(3px*var(--kf-flourish,1)))}}@keyframes kf-markdown-caret{50%{opacity:0.2}}
  }
</style>
