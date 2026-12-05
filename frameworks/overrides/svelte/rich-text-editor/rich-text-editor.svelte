<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { Snippet } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"
  import type { RichTextEditorOptions } from "$lib/components/keyframery/core/rich-text-editor-core"

  export type RichTextEditorProps = RichTextEditorOptions &
    Omit<PartProps<SdkPartProps<"div", StateOf<typeof richTextEditor, "root">>>, keyof RichTextEditorOptions> &
    SpeedProps & { subtitle?: string; footerAction?: Snippet }
</script>

<script lang="ts">
  import { Part, usePart, usePrimitive } from "@ui-sdk/svelte/primitive"
  import { setContext } from "svelte"
  import { richTextEditor } from "$lib/components/keyframery/core/rich-text-editor-core"
  import { MotionSpeed } from "$lib/keyframery"
  import EditorContents from "./editor-contents.svelte"
  import "./rich-text-editor.css"

  let {
    value = $bindable(), expanded = $bindable(), onValueChange, onExpandedChange,
    format, defaultValue, defaultExpanded, label, labelledBy, describedBy, placeholder, locale, dir,
    readOnly, disabled, required, invalid, layout, toolbar, counts, saveState, floatingToolbar,
    markdownShortcuts, spellCheck, autoCorrect, autoCapitalize, enableTables, enableMentions,
    enableSlashMenu, linkPolicy, imagePolicy, uploadImage, maxImageBytes, searchMentions,
    slashCommands, searchSlashCommands, onFocusChange, onSelectionChange, onUploadStateChange,
    onImportWarning, agentExcerpt,
    subtitle, footerAction, speed, children: content, ...attributes
  }: RichTextEditorProps = $props()

  const id = $props.id()
  const acceptValue: NonNullable<RichTextEditorOptions["onValueChange"]> = (next, details) => {
    onValueChange?.(next, details)
    if (!details.canceled && value !== undefined) value = next
  }
  const acceptExpanded: NonNullable<RichTextEditorOptions["onExpandedChange"]> = (next, details) => {
    onExpandedChange?.(next, details)
    if (!details.canceled && expanded !== undefined) expanded = next
  }
  function options(): RichTextEditorOptions & { id: string } {
    return {
      id: "ui-sdk-" + id, value, expanded, onValueChange: acceptValue, onExpandedChange: acceptExpanded,
      format, defaultValue, defaultExpanded, label: label ?? attributes["aria-label"] ?? undefined,
      labelledBy, describedBy, placeholder, locale, dir, readOnly, disabled, required, invalid,
      layout, toolbar, counts, saveState, floatingToolbar, markdownShortcuts, spellCheck,
      autoCorrect, autoCapitalize, enableTables, enableMentions, enableSlashMenu, linkPolicy,
      imagePolicy, uploadImage, maxImageBytes, searchMentions, slashCommands, searchSlashCommands,
      onFocusChange, onSelectionChange, onUploadStateChange, onImportWarning, agentExcerpt,
    }
  }

  // Memoize controlled options so store subscribers share one option reference per update.
  const snapshot = $derived(options())
  const handle = usePrimitive(richTextEditor, () => snapshot)
  setContext(richTextEditor, handle)
  const root = usePart(handle, "root")
</script>

{#snippet rootContents(state: StateOf<typeof richTextEditor, "root">)}
  {#if content}
    {@render content(state)}
  {:else}
    <EditorContents label={state.label} {subtitle} {footerAction} panel={state.panel} dismissPanel={state.dismissPanel} modalFinalFocus={state.modalFinalFocus} />
  {/if}
{/snippet}

<MotionSpeed {speed}>
  {#if root.present}
    <Part tag="div" part={root} props={{ ...attributes, children: rootContents }} />
  {/if}
</MotionSpeed>
