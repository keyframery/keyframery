<script lang="ts">
  import { ChevronDown } from "@lucide/svelte"
  import { RichTextEditorFloatingCommand, RichTextEditorSeparator } from "./index"
  import { cn } from "$lib/utils"
  import EditorCommandPart from "./editor-command-part.svelte"
  import { iconKey, key, type RailState } from "./editor-ui"
  import EditorTooltip from "./editor-tooltip.svelte"
  import ToolIcon from "./editor-tool-icon.svelte"

  let { tools, blockLabel, textColor, alignment, floating = false }: RailState & { floating?: boolean } = $props()
  const Command = $derived(floating ? RichTextEditorFloatingCommand : EditorCommandPart)
</script>

{#each tools as tool (tool.id)}
  {#if tool.separator || tool.id === "|"}
    <RichTextEditorSeparator />
  {:else}
    {@const blockType = tool.id === "heading"}
    {@const menuKey = tool.id === "align" || tool.id === "insert"}
    {@const className = blockType ? cn(key, "kf-editor-block-type") : menuKey ? cn(key, "kf-editor-menu-key") : iconKey}
    <EditorTooltip label={tool.label} shortcut={tool.shortcut}>
      {#snippet trigger(props)}
        <Command {...props} value={tool.id} class={typeof props.class === "string" ? `${props.class} ${className}` : className}
          data-slot={floating ? "rich-text-editor-floating-command" : "rich-text-editor-command"}
          aria-description={blockType ? blockLabel : undefined}>
          {#if blockType}
            <span>{blockLabel}</span><ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
          {:else if menuKey}
            <ToolIcon tool={tool.id === "align" ? { ...tool, id: `align-${alignment}` } : tool} />
            <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
          {:else if tool.id === "color"}
            <span class="kf-editor-colour-letter" aria-hidden="true">A<span style:background-color={textColor}></span></span>
          {:else}
            <ToolIcon {tool} />
          {/if}
        </Command>
      {/snippet}
    </EditorTooltip>
  {/if}
{/each}
