<script lang="ts">
  import type { Snippet } from "svelte"
  import type { MarkdownBlock, MarkdownInline } from "$lib/components/keyframery/core/markdown-core"

  import MarkdownCaret from "./markdown-caret.svelte"
  import MarkdownCodeBlock from "./markdown-code-block.svelte"
  import type { MarkdownComponents, MarkdownElement } from "./parts"

  let { block, components, caret = false }: {
    block: MarkdownBlock
    components?: MarkdownComponents
    caret?: boolean
  } = $props()

  function lastNonemptyCell(row: MarkdownInline[][]): number {
    for (let i = row.length - 1; i >= 0; i--) if (row[i]?.length) return i
    return 0
  }
</script>

{#snippet element(tag: MarkdownElement, attributes: Record<string, unknown>, content?: Snippet)}
  {@const replacement = components?.[tag]}
  {#if typeof replacement === "function"}
    {#snippet children()}{@render content?.()}{/snippet}
    {@render replacement(attributes, children)}
  {:else if content}
    <svelte:element this={replacement ?? tag} {...attributes}>{@render content()}</svelte:element>
  {:else}
    <svelte:element this={replacement ?? tag} {...attributes} />
  {/if}
{/snippet}

{#snippet inlines(nodes: MarkdownInline[])}
  {#each nodes as node, index (index)}
    {#if node.type === "text"}{node.text}
    {:else if node.type === "break"}{@render element("br", {})}
    {:else if node.type === "code"}
      {#snippet content()}{node.text}{/snippet}
      {@render element("code", { "data-slot": "markdown-code" }, content)}
    {:else if node.type === "link"}
      {@const external = node.href && /^(?:https?:)?\/\//i.test(node.href)}
      {#snippet content()}{@render inlines(node.children)}{/snippet}
      {@render element("a", { "data-slot": "markdown-link", "data-pending": node.href ? undefined : "", href: node.href,
        title: node.title, rel: "noreferrer", target: external ? "_blank" : undefined }, content)}
    {:else}
      {#snippet content()}{@render inlines(node.children)}{/snippet}
      {@render element(node.type, { "data-slot": `markdown-${node.type}` }, content)}
    {/if}
  {/each}
{/snippet}

{#snippet blocks(list: MarkdownBlock[], showCaret: boolean)}
  {#each list as child, i (i)}
    {@render draw(child, showCaret && i === list.length - 1)}
  {/each}
{/snippet}

{#snippet draw(value: MarkdownBlock, showCaret: boolean)}
  {#if value.type === "paragraph" || value.type === "heading"}
    {#snippet content()}{@render inlines(value.children)}{#if showCaret}<MarkdownCaret />{/if}{/snippet}
    {#if value.type === "paragraph"}
      {@render element("p", { "data-slot": "markdown-paragraph" }, content)}
    {:else}
      {@render element(`h${value.level}`, { "data-slot": "markdown-heading", "data-level": value.level }, content)}
    {/if}
  {:else if value.type === "rule"}
    {@render element("hr", { "data-slot": "markdown-rule" })}
  {:else if value.type === "quote"}
    {#snippet content()}{@render blocks(value.children, showCaret)}{/snippet}
    {@render element("blockquote", { "data-slot": "markdown-quote" }, content)}
  {:else if value.type === "code"}
    {@const props = { code: value.code, language: value.language, info: value.info, complete: value.complete }}
    <div data-slot="markdown-code-block" data-writing={value.complete ? undefined : ""}>
      {#if components?.codeBlock}{@render components.codeBlock(props)}{:else}<MarkdownCodeBlock {...props} />{/if}
    </div>
  {:else if value.type === "list"}
    {#snippet content()}
      {#each value.items as item, i (i)}
        {@const end = showCaret && i === value.items.length - 1}
        {@const only = item.children.length === 1 ? item.children[0] : undefined}
        {#snippet row()}
          {#if item.checked !== undefined}
            <span data-slot="markdown-checkbox" data-checked={item.checked ? "" : undefined} role="img" aria-label={item.checked ? "Done" : "To do"}>
              {#if item.checked}
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M4 8.5 6.75 11 12 5.25" />
                </svg>
              {/if}
            </span>
          {/if}
          {#if only?.type === "paragraph"}
            {@render inlines(only.children)}{#if end}<MarkdownCaret />{/if}
          {:else}
            {@render blocks(item.children, end)}
          {/if}
        {/snippet}
        {@render element("li", { "data-slot": "markdown-item", "data-task": item.checked === undefined ? undefined : "",
          "data-checked": item.checked ? "" : undefined }, row)}
      {/each}
    {/snippet}
    {@render element(value.ordered ? "ol" : "ul", { "data-slot": "markdown-list", "data-ordered": value.ordered ? "" : undefined,
      "data-tasks": value.items.some((item) => item.checked !== undefined) ? "" : undefined,
      start: value.ordered && value.start !== 1 ? value.start : undefined }, content)}
  {:else if value.type === "table"}
    {#snippet table()}
      {#snippet head()}
        {#snippet row()}
          {#each value.head as cell, i (i)}
            {#snippet body()}{@render inlines(cell)}{/snippet}
            {@render element("th", { scope: "col", "data-align": value.align[i], style: value.align[i] ? `text-align: ${value.align[i]}` : undefined }, body)}
          {/each}
        {/snippet}
        {@render element("tr", {}, row)}
      {/snippet}
      {@render element("thead", {}, head)}
      {#if value.rows.length}
        {#snippet body()}
          {#each value.rows as row, r (r)}
            {@const last = showCaret && r === value.rows.length - 1 ? lastNonemptyCell(row) : -1}
            {#snippet cells()}
              {#each row as cell, i (i)}
                {#snippet content()}{@render inlines(cell)}{#if last === i}<MarkdownCaret />{/if}{/snippet}
                {@render element("td", { "data-align": value.align[i], style: value.align[i] ? `text-align: ${value.align[i]}` : undefined }, content)}
              {/each}
            {/snippet}
            {@render element("tr", {}, cells)}
          {/each}
        {/snippet}
        {@render element("tbody", {}, body)}
      {/if}
    {/snippet}
    <div data-slot="markdown-table">{@render element("table", {}, table)}</div>
  {/if}
{/snippet}

{@render draw(block, caret)}
