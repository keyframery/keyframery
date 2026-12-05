<script module lang="ts">
  import type { Editor } from "@tiptap/core"
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { Snippet } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"
  import type { RichTextEditorOptions } from "$lib/components/keyframery/core/rich-text-editor-core"

  export type RichTextEditorProps = RichTextEditorOptions &
    Omit<PartProps<SdkPartProps<"div", StateOf<typeof richTextEditor, "root">>>, keyof RichTextEditorOptions> &
    SpeedProps & { subtitle?: string; footerAction?: Snippet; instance?: Editor }
</script>

<script lang="ts">
  import { Part, usePart, type PrimitiveHandle } from "@ui-sdk/svelte/primitive"
  import { onDestroy, setContext, untrack } from "svelte"
  import { richTextEditor } from "$lib/components/keyframery/core/rich-text-editor-core"
  import { MotionSpeed } from "$lib/keyframery"
  import EditorContents from "./editor-contents.svelte"
  import "./rich-text-editor.css"

  let {
    value = $bindable(), expanded = $bindable(), instance = $bindable(), onValueChange, onExpandedChange, onReady,
    format, defaultValue, defaultExpanded, label, labelledBy, describedBy, placeholder, locale, dir,
    readOnly, disabled, required, invalid, layout, toolbar, toolbarSticky, bubbleMenu, counts, saveState, floatingToolbar,
    extensions, starterKit, features, headingLevels, maxLength, labels, onRetrySave,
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
  function editorReady(editor: Editor) {
    instance = editor
    onReady?.(editor)
  }
  const snapshot = $derived<RichTextEditorOptions & { id: string }>({
    id: "ui-sdk-" + id, value, expanded, onValueChange: acceptValue, onExpandedChange: acceptExpanded,
    onReady: editorReady, format, defaultValue, defaultExpanded, label: label ?? attributes["aria-label"] ?? undefined,
    labelledBy, describedBy, placeholder, locale, dir, readOnly, disabled, required, invalid,
    layout, toolbar, toolbarSticky, bubbleMenu, counts, saveState, floatingToolbar,
    extensions, starterKit, features, headingLevels, maxLength, labels, onRetrySave,
    markdownShortcuts, spellCheck, autoCorrect, autoCapitalize, enableTables, enableMentions, enableSlashMenu,
    linkPolicy, imagePolicy, uploadImage, maxImageBytes, searchMentions, slashCommands, searchSlashCommands,
    onFocusChange, onSelectionChange, onUploadStateChange, onImportWarning, agentExcerpt,
  })
  // Sync options once per prop update. Store reads during toolbar measurement must not rebuild the tool arrays.
  const primitive = richTextEditor(untrack(() => snapshot))
  const handle: PrimitiveHandle<typeof richTextEditor> = {
    instance: primitive,
    get api() { return primitive.api },
    get state() { return primitive.get() },
    controls(key) { return snapshot[key as keyof RichTextEditorOptions] !== undefined },
  }
  setContext(richTextEditor, handle)
  const root = usePart(handle, "root")
  $effect.pre(() => {
    const next = snapshot
    untrack(() => primitive.setOptions(next))
  })
  onDestroy(() => {
    primitive.destroy()
    instance = undefined
  })
</script>

{#snippet rootContents(state: StateOf<typeof richTextEditor, "root">)}
  {#if content}
    {@render content(state)}
  {:else}
    <EditorContents label={state.label} {subtitle} {footerAction} layout={state.layout}
      counts={state.counts} {onRetrySave} activePanel={state.panel}
      dismissPanel={state.dismissPanel} modalFinalFocus={state.modalFinalFocus} labelFor={state.labelFor}
      setCodeLanguage={state.setCodeLanguage} hasUpload={!!uploadImage} {locale} {maxLength} />
  {/if}
{/snippet}

<MotionSpeed {speed}>
  {#if root.present}
    <Part tag="div" part={root} props={{ ...attributes, children: rootContents }} />
  {/if}
</MotionSpeed>
