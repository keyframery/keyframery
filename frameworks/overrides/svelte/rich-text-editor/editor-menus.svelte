<script lang="ts">
  import { Button as Key } from "@ui-sdk/svelte/button"
  import type { Choice } from "$lib/components/keyframery/core/rich-text-editor-core"
  import { KbdCombo } from "$lib/components/keyframery/kbd"
  import { cn } from "$lib/utils"
  import {
    RichTextEditorBlockMenu, RichTextEditorMentionList, RichTextEditorMentionOption, RichTextEditorSlashItem,
    RichTextEditorSlashMenu, RichTextEditorTableMenu, RichTextEditorTablePicker,
  } from "./index"
  import { key, panel, type LabelFor } from "./editor-ui"
  import EditorTooltip from "./editor-tooltip.svelte"
  import ToolIcon from "./editor-tool-icon.svelte"

  let { labelFor, activePanel }: { labelFor: LabelFor; activePanel: string | null } = $props()

  const sizes = Array.from({ length: 25 }, (_, index) => ({ rows: Math.floor(index / 5) + 1, cols: index % 5 + 1 }))
  const initials = (label: string) => label.trim().split(/\s+/u).slice(0, 2).map(word => Array.from(word)[0]).join("").toLocaleUpperCase()
  const hue = (id: string) => Array.from(id).reduce((hash, letter) => (hash * 31 + letter.codePointAt(0)!) % 360, 0)
</script>

{#snippet choicesList(choices: readonly Choice[])}
  {#each choices as choice, index (choice.id)}
    {#if choice.group && choice.group !== choices[index - 1]?.group}
      <div class="kf-editor-menu-group" aria-hidden="true">{labelFor(choice.group, choice.group)}</div>
    {/if}
    <RichTextEditorSlashItem value={choice.id} label={choice.label} class={choice.destructive ? "kf-editor-destructive" : undefined}>
      <ToolIcon tool={choice} />
      <span class="kf-editor-option-label">{choice.label}</span>
      {#if choice.hint}
        <kbd class="kf-editor-menu-hint" aria-hidden="true">{choice.hint}</kbd>
      {:else if choice.shortcut}
        <KbdCombo class="kf-editor-shortcut" keys={choice.shortcut.toLowerCase().split("+")} aria-hidden="true" />
      {/if}
    </RichTextEditorSlashItem>
  {/each}
{/snippet}

{#snippet status(text: string)}
  {#if text}<p class="kf-editor-menu-status">{text}</p>{/if}
{/snippet}

{#snippet palette(choices: readonly Choice[])}
  {#each ["Text colour", "Highlight"] as group (group)}
    {@const swatches = choices.filter(choice => choice.id.startsWith(group === "Highlight" ? "highlight-" : "color-"))}
    {#if swatches.length}
      <div class="kf-editor-palette-group">
        <div class="kf-editor-menu-group" aria-hidden="true">{labelFor(group, group)}</div>
        <div class="kf-editor-palette-row">
          {#each swatches as choice (choice.id)}
            <EditorTooltip label={choice.label}>
              {#snippet trigger(props)}
                {@const { type: _, ...optionProps } = props}
                <RichTextEditorSlashItem {...optionProps} value={choice.id} label={choice.label} aria-label={choice.label}
                  data-slot="rich-text-editor-slash-item">
                  <ToolIcon tool={choice} />
                </RichTextEditorSlashItem>
              {/snippet}
            </EditorTooltip>
          {/each}
        </div>
      </div>
    {/if}
  {/each}
{/snippet}

{#key activePanel}
  <RichTextEditorSlashMenu class={panel}>
    {#snippet children({ choices, searchStatus, panel: mode })}
      {#if mode === "slash"}
        <div data-editor-slash-scroll="">{@render choicesList(choices)}{@render status(searchStatus)}</div>
      {:else if mode === "color" || mode === "highlight"}
        {@render palette(choices)}
      {:else}
        {@render choicesList(choices)}{@render status(searchStatus)}
      {/if}
    {/snippet}
  </RichTextEditorSlashMenu>
{/key}

<RichTextEditorMentionList class={panel}>
  {#snippet children({ choices, searchStatus })}
    {#each choices as choice (choice.id)}
      {@const secondary = choice.mention?.description ?? choice.mention?.role ?? choice.mention?.email}
      <RichTextEditorMentionOption value={choice.id} label={choice.label}>
        <span class="kf-editor-mention-avatar" style:--rte-avatar-hue={hue(choice.mention?.id ?? choice.id)} aria-hidden="true">
          {initials(choice.label)}
          {#if choice.mention?.avatarUrl}
            {#key choice.mention.avatarUrl}
              <img src={choice.mention.avatarUrl} alt="" referrerpolicy="no-referrer" onerror={event => event.currentTarget.setAttribute("hidden", "")} />
            {/key}
          {/if}
        </span>
        <span class="kf-editor-mention-copy">
          <span class="kf-editor-option-label">{choice.label}</span>
          {#if secondary}<small class="kf-editor-option-detail">{secondary}</small>{/if}
        </span>
      </RichTextEditorMentionOption>
    {/each}
    {@render status(searchStatus)}
  {/snippet}
</RichTextEditorMentionList>

<RichTextEditorTableMenu class={panel}>
  {#snippet children({ choices })}{@render choicesList(choices)}{/snippet}
</RichTextEditorTableMenu>

{#key activePanel}
  <RichTextEditorBlockMenu class={panel}>
    {#snippet children({ choices })}{@render choicesList(choices)}{/snippet}
  </RichTextEditorBlockMenu>
{/key}

<RichTextEditorTablePicker class={cn(panel, "kf-editor-table-picker")}>
  {#snippet children({ size })}
    <div class="kf-editor-panel-label">
      <span>{labelFor("tableSize", "Table size")}</span>
      <output aria-live="polite">{size.rows} × {size.cols}</output>
    </div>
    <div class="kf-editor-table-grid">
      {#each sizes as { rows, cols } (rows * 5 + cols)}
        <Key type="button"
          aria-label={labelFor("tableDimensions", "{rows} rows × {cols} columns").replace("{rows}", String(rows)).replace("{cols}", String(cols))}
          data-table-rows={rows}
          data-table-cols={cols}
          data-filled={rows <= size.rows && cols <= size.cols ? "" : undefined}
          tabindex={rows === size.rows && cols === size.cols ? 0 : -1}
          class={cn(key, "kf-editor-table-grid-cell")} />
      {/each}
    </div>
  {/snippet}
</RichTextEditorTablePicker>
