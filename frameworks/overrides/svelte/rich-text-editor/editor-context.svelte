<script lang="ts">
  import { Copy, Ellipsis, GripVertical, Pencil, Plus } from "@lucide/svelte"
  import { Button as Key } from "@ui-sdk/svelte/button"
  import { Select, SelectContent, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"
  import { cn } from "$lib/utils"
  import {
    RichTextEditorBlockHandle, RichTextEditorBlockInsert, RichTextEditorCellTools, RichTextEditorCodeToolbar, RichTextEditorImageToolbar,
  } from "./index"
  import { iconKey, panel, type LabelFor } from "./editor-ui"
  import EditorTooltip from "./editor-tooltip.svelte"

  let { labelFor, setCodeLanguage }: { labelFor: LabelFor; setCodeLanguage: (language: string) => void } = $props()

  const languages = [
    ["plaintext", "Plain text"], ["typescript", "TypeScript"], ["tsx", "TSX"], ["javascript", "JavaScript"],
    ["jsx", "JSX"], ["json", "JSON"], ["css", "CSS"], ["html", "HTML"], ["bash", "Bash"],
  ] as const
  const items = $derived(languages.map(([value, text]) => ({ value, label: labelFor(value, text) })))
</script>

<RichTextEditorBlockInsert class={cn(iconKey, "kf-editor-block-insert")}>
  <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
</RichTextEditorBlockInsert>
<RichTextEditorBlockHandle class={cn(iconKey, "kf-editor-block-handle")}>
  <GripVertical size={16} strokeWidth={1.5} aria-hidden="true" />
</RichTextEditorBlockHandle>
<RichTextEditorCellTools class={cn(iconKey, "kf-editor-cell-tools")}>
  <Ellipsis size={16} strokeWidth={1.5} aria-hidden="true" />
</RichTextEditorCellTools>
<RichTextEditorCodeToolbar class="kf-editor-context kf-editor-code-context">
  {#snippet children({ language })}
    <Select presentation="popover" value={language || "plaintext"} {items}
      onValueChange={value => { if (value) setCodeLanguage(value) }}>
      <SelectTrigger aria-label={labelFor("codeLanguage", "Code language")} class="kf-editor-language">
        <SelectValue />
      </SelectTrigger>
      <SelectContent />
    </Select>
    <EditorTooltip label={labelFor("copyCode", "Copy code")}>
      {#snippet trigger(props)}
        <Key {...props} type="button" class={cn(typeof props.class === "string" && props.class, iconKey)}
          data-slot="button" aria-label={labelFor("copyCode", "Copy code")} data-editor-action="copy-code">
          <Copy size={16} strokeWidth={1.5} aria-hidden="true" />
        </Key>
      {/snippet}
    </EditorTooltip>
  {/snippet}
</RichTextEditorCodeToolbar>
<RichTextEditorImageToolbar class={cn(panel, "kf-editor-context")}>
  <EditorTooltip label={labelFor("editImage", "Edit image")}>
    {#snippet trigger(props)}
      <Key {...props} type="button" class={cn(typeof props.class === "string" && props.class, iconKey)}
        data-slot="button" aria-label={labelFor("editImage", "Edit image")} data-editor-action="edit-image">
        <Pencil size={16} strokeWidth={1.5} aria-hidden="true" />
      </Key>
    {/snippet}
  </EditorTooltip>
</RichTextEditorImageToolbar>
