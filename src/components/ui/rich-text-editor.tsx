"use client"

/* Theming
   --rich-text-editor-surface       --background
   --rich-text-editor-ink           --foreground
   --rich-text-editor-muted-ink     --muted-foreground
   --rich-text-editor-toolbar       --muted mixed 45% into the editor surface
   --rich-text-editor-selection     --primary mixed 22% into --accent
   --rich-text-editor-radius        14px
   --rich-text-editor-measure       68ch
   --rich-text-editor-min-height    12rem
   --rich-text-editor-popup         --popover
   --rich-text-editor-popup-ink     --popover-foreground
   --rich-text-editor-popup-radius  14px
   --rich-text-editor-key-radius    8px
   --rich-text-editor-body-size     1rem
   --rich-text-editor-leading       1.7
   --rich-text-editor-row-height    32px
   --rich-text-editor-inset         clamp(2.5rem, 9cqi, 4.5rem)
   --rich-text-editor-code-accent   --destructive
   --rich-text-editor-code-string   success green mixed 58% into the editor ink */

import { createElement, Fragment, isValidElement, memo, useId } from "react"
import type { ComponentProps, ComponentType, ReactElement, ReactNode } from "react"
import {
  AlignCenter, AlignEndHorizontal, AlignJustify, AlignStartHorizontal, ArrowDown,
  ArrowUp, Bold, Braces, CaseSensitive, ChevronDown, ChevronUp, CircleAlert,
  Code, Columns3, Combine, Copy, Ellipsis, ExternalLink, GripVertical, Heading, Heading1,
  Heading2, Heading3, Highlighter, Image, IndentDecrease, IndentIncrease, Italic, Link2, List,
  ListChecks, ListOrdered, Minus, PanelTop, Pencil, Pilcrow, Plus, Quote, Redo2, Rows3, Search,
  Smile, Split, SquarePen, Strikethrough, Subscript, Superscript, Table2, Trash2, Type,
  Underline, Undo2, Unlink2, Upload, UserRound, X,
} from "lucide-react"
import { AlertDialog, AlertDialogBackdrop, AlertDialogContent, AlertDialogTitle, AlertDialogDescription } from "@/components/ui/alert-dialog"
import { Button as Key } from "@ui-sdk/react/button"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { KbdCombo } from "@/components/ui/kbd"
import { Select, SelectContent, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import * as Parts from "@/components/primitives/rich-text-editor"
import { Speed, type SpeedProps } from "@/lib/keyframery"
import { cn } from "@/lib/utils"

export * from "@/components/primitives/rich-text-editor"

const key = cn("kf-editor-key", Parts.commandMotion)
const panel = cn("kf-editor-panel", Parts.panelMotion)
const iconKey = cn(key, "kf-editor-icon-key")
const languages = [
  ["plaintext", "Plain text"], ["typescript", "TypeScript"], ["tsx", "TSX"], ["javascript", "JavaScript"],
  ["jsx", "JSX"], ["json", "JSON"], ["css", "CSS"], ["html", "HTML"], ["bash", "Bash"],
] as const

type LabelFor = (key: string, fallback?: string) => string
type VisualTool = {
  id: string
  label: string
  icon?: unknown
  shortcut?: string
  group?: string
  swatch?: string
  separator?: boolean
  mention?: { description?: string }
  emoji?: string
}

const glyphs: Record<string, ComponentType<{ size: number; strokeWidth: number; "aria-hidden": true }>> = {
  bold: Bold, italic: Italic, underline: Underline, strike: Strikethrough, code: Code,
  link: Link2, unlink: Unlink2, subscript: Subscript, superscript: Superscript,
  highlight: Highlighter, color: Type, heading: Heading, paragraph: Pilcrow, "heading-1": Heading1,
  "heading-2": Heading2, "heading-3": Heading3, turnInto: Heading, "turn-into": Heading,
  bulletList: List, orderedList: ListOrdered, taskList: ListChecks, quote: Quote, codeBlock: Braces,
  details: PanelTop, callout: SquarePen, warning: CircleAlert, rule: Minus, image: Image,
  insert: Plus, more: Ellipsis, "bubble-more": Ellipsis, "insert-table": Table2, "table-tools": Table2,
  undo: Undo2, redo: Redo2, indent: IndentIncrease, outdent: IndentDecrease, find: Search,
  "align-start": AlignStartHorizontal, "align-end": AlignEndHorizontal, "align-center": AlignCenter,
  "align-justify": AlignJustify, "clear-format": CaseSensitive, clear: Trash2,
  addRowBefore: Rows3, addRowAfter: Rows3, deleteRow: Rows3,
  addColumnBefore: Columns3, addColumnAfter: Columns3, deleteColumn: Columns3,
  toggleHeader: PanelTop, mergeCells: Combine, splitCell: Split, deleteTable: Trash2,
  duplicate: Copy, copy: Copy, delete: Trash2, up: ArrowUp, down: ArrowDown,
  "move-up": ArrowUp, "move-down": ArrowDown, "block-duplicate": Copy, "block-copy": Copy,
  "block-delete": Trash2, "block-up": ArrowUp, "block-down": ArrowDown,
}

function ToolIcon({ tool }: { tool: VisualTool }) {
  if (tool.swatch) return <span className="kf-editor-swatch" style={{ backgroundColor: tool.swatch }} aria-hidden />
  if (tool.emoji) return <span className="kf-editor-glyph" aria-hidden>{tool.emoji}</span>
  if (isValidElement(tool.icon)) return <span className="kf-editor-glyph" aria-hidden>{tool.icon}</span>
  if (typeof tool.icon === "function" || (tool.icon && typeof tool.icon === "object" && "$$typeof" in tool.icon)) {
    return createElement(tool.icon as ComponentType<{ size: number; strokeWidth: number; "aria-hidden": true }>,
      { size: 16, strokeWidth: 1.5, "aria-hidden": true })
  }
  if (typeof tool.icon === "string") return <span className="kf-editor-glyph" aria-hidden>{tool.icon}</span>
  const Icon = glyphs[tool.id] ?? (tool.id.startsWith("emoji:") ? Smile
    : tool.id.startsWith("person:") ? UserRound
    : tool.id.startsWith("highlight-") ? Highlighter
    : tool.id.startsWith("color-") ? Type : Braces)
  return <Icon size={16} strokeWidth={1.5} aria-hidden />
}

function Shortcut({ keys }: { keys: string }) {
  return <KbdCombo className="kf-editor-shortcut" keys={keys.toLowerCase().split("+")} aria-hidden />
}

function ToolTip({ label, shortcut, children }: { label: string; shortcut?: string; children: ReactElement }) {
  return (
    <Tooltip delay={420}>
      <TooltipTrigger render={children} className="kf-editor-tooltip-trigger" />
      <TooltipContent className="kf-editor-tooltip" side="bottom">
        {label}{shortcut && <Shortcut keys={shortcut} />}
      </TooltipContent>
    </Tooltip>
  )
}

type RootProps = ComponentProps<typeof Parts.RichTextEditor> & SpeedProps & {
  subtitle?: string
  footerAction?: ReactNode
}

function RichTextEditor({ speed, className, children, subtitle, footerAction, ...props }: RootProps) {
  return (
    <Speed speed={speed}>
      <Parts.RichTextEditor {...props} className={className}>
        {children ?? (state => <EditorLayout
          label={state.label}
          subtitle={subtitle}
          footerAction={footerAction}
          activePanel={state.panel}
          dismissPanel={state.dismissPanel}
          modalFinalFocus={state.modalFinalFocus}
          labelFor={state.labelFor}
          setCodeLanguage={state.setCodeLanguage}
          hasUpload={!!props.uploadImage}
          locale={props.locale}
          maxLength={props.maxLength}
        />)}
      </Parts.RichTextEditor>
      <style href="kf-rich-text-editor" precedence="kf">{editorCSS}</style>
    </Speed>
  )
}

function withClass<S>(base: string, className: string | ((state: S) => string | undefined) | undefined) {
  return typeof className === "function" ? (state: S) => cn(base, className(state)) : cn(base, className)
}

function RichTextEditorViewport(props: ComponentProps<typeof Parts.RichTextEditorViewport>) {
  return (
    <Parts.RichTextEditorViewport {...props} className={withClass("kf-editor-text", props.className)}>
      {props.children ?? (state => !state.ready && state.html ? (
        <div className="kf-editor-server" role="document" data-agent-hidden="" data-agent-secret="" dangerouslySetInnerHTML={{ __html: state.html }} />
      ) : null)}
    </Parts.RichTextEditorViewport>
  )
}

function RichTextEditorPlaceholder(props: ComponentProps<typeof Parts.RichTextEditorPlaceholder>) {
  return <Parts.RichTextEditorPlaceholder {...props}>{props.children ?? (state => state.text)}</Parts.RichTextEditorPlaceholder>
}

function RichTextEditorCommand(props: ComponentProps<typeof Parts.RichTextEditorCommand>) {
  return <Parts.RichTextEditorCommand {...props} className={withClass(key, props.className)} />
}

function RichTextEditorInsertTrigger(props: ComponentProps<typeof Parts.RichTextEditorInsertTrigger>) {
  return <Parts.RichTextEditorInsertTrigger {...props} className={withClass(key, props.className)}>{props.children ?? "Insert"}</Parts.RichTextEditorInsertTrigger>
}

const defaultLabel: LabelFor = (key, fallback) => fallback ?? key

function RichTextEditorCount({ labelFor = defaultLabel, locale, maxLength, ...props }: ComponentProps<typeof Parts.RichTextEditorCount> & {
  labelFor?: LabelFor
  locale?: string
  maxLength?: number
}) {
  let format: Intl.NumberFormat
  try {
    format = new Intl.NumberFormat(locale)
  } catch {
    format = new Intl.NumberFormat()
  }
  return (
    <Parts.RichTextEditorCount {...props}>
      {props.children ?? (state => state.counts === "none" ? "" : [
        state.counts !== "characters" && `${format.format(state.words)} ${state.words === 1 ? labelFor("word", "word") : labelFor("words", "words")}`,
        state.counts !== "words" && (maxLength
          ? `${format.format(state.characters)} / ${format.format(maxLength)} ${labelFor("characters", "characters")}`
          : `${format.format(state.characters)} ${state.characters === 1 ? labelFor("character", "character") : labelFor("characters", "characters")}`),
      ].filter(Boolean).join(" · "))}
    </Parts.RichTextEditorCount>
  )
}

function RichTextEditorStatus(props: ComponentProps<typeof Parts.RichTextEditorStatus>) {
  return (
    <Parts.RichTextEditorStatus {...props}>
      {props.children ?? (({ text, ...summary }) => <Parts.RichTextEditorSummary {...summary}>
        {text && <><span className="kf-editor-status-dot" aria-hidden />{text}</>}
      </Parts.RichTextEditorSummary>)}
    </Parts.RichTextEditorStatus>
  )
}

function RichTextEditorPreview(props: ComponentProps<typeof Parts.RichTextEditorPreview>) {
  return (
    <Parts.RichTextEditorPreview {...props} className={withClass("kf-editor-text", props.className)}>
      {props.children ?? (state => <div data-agent-hidden="" data-agent-secret="" dangerouslySetInnerHTML={{ __html: state.html }} />)}
    </Parts.RichTextEditorPreview>
  )
}

type EditorPanels = {
  activePanel: string | null
  dismissPanel: (restoreFocus?: boolean) => void
  modalFinalFocus: () => HTMLElement | undefined
  labelFor: LabelFor
  hasUpload: boolean
}

function ToolRail({ tools, floating = false }: { tools: readonly VisualTool[]; floating?: boolean }) {
  const Command = floating ? Parts.RichTextEditorFloatingCommand : Parts.RichTextEditorCommand
  return tools.map(tool => tool.separator || tool.id === "|" ? <Parts.RichTextEditorSeparator key={tool.id} /> : (
    <ToolTip key={tool.id} label={tool.label} shortcut={tool.shortcut}>
      <Command value={tool.id} className={iconKey}><ToolIcon tool={tool} /></Command>
    </ToolTip>
  ))
}

const EditorLayout = memo(function EditorLayout({
  label, subtitle, footerAction, activePanel, dismissPanel, modalFinalFocus, labelFor, hasUpload,
  setCodeLanguage, locale, maxLength,
}: EditorPanels & {
  label: string
  subtitle?: string
  footerAction?: ReactNode
  setCodeLanguage: (language: string) => void
  locale?: string
  maxLength?: number
}) {
  return (
    <>
      <Parts.RichTextEditorLabel className="sr-only">{label}</Parts.RichTextEditorLabel>
      <Parts.RichTextEditorToolbar>
        {({ tools }) => <ToolRail tools={tools} />}
      </Parts.RichTextEditorToolbar>
      <div className="kf-editor-body">
        {subtitle && <Parts.RichTextEditorDescription className="kf-editor-description"><span>{subtitle}</span></Parts.RichTextEditorDescription>}
        <RichTextEditorViewport />
        <RichTextEditorPlaceholder />
        <RichTextEditorPreview />
        <EditorContext labelFor={labelFor} setCodeLanguage={setCodeLanguage} />
      </div>
      <EditorUploads labelFor={labelFor} />
      <div className="kf-editor-footer">
        <RichTextEditorCount labelFor={labelFor} locale={locale} maxLength={maxLength} />
        <div className="kf-editor-footer-end"><RichTextEditorStatus />{footerAction}</div>
      </div>
      <Parts.RichTextEditorFloatingToolbar className={panel}>
        {({ tools }) => <ToolRail tools={tools} floating />}
      </Parts.RichTextEditorFloatingToolbar>
      <EditorMenus labelFor={labelFor} />
      <EditorForms activePanel={activePanel} dismissPanel={dismissPanel} modalFinalFocus={modalFinalFocus} labelFor={labelFor} hasUpload={hasUpload} />
      <EditorFind labelFor={labelFor} />
    </>
  )
})

function MenuChoices({ choices, labelFor }: { choices: readonly VisualTool[]; labelFor: LabelFor }) {
  return choices.map((choice, index) => (
    <Fragment key={choice.id}>
      {choice.group && choice.group !== choices[index - 1]?.group && (
        <div className="kf-editor-menu-group" aria-hidden>{labelFor(choice.group, choice.group)}</div>
      )}
      <Parts.RichTextEditorSlashItem value={choice.id} label={choice.label}>
        <ToolIcon tool={choice} />
        <span className="kf-editor-option-label">{choice.label}</span>
        {choice.shortcut && <Shortcut keys={choice.shortcut} />}
      </Parts.RichTextEditorSlashItem>
    </Fragment>
  ))
}

function MenuStatus({ children }: { children: string }) {
  return children ? <p className="kf-editor-menu-status">{children}</p> : null
}

function EditorMenus({ labelFor }: { labelFor: LabelFor }) {
  return (
    <>
      <Parts.RichTextEditorSlashMenu className={panel}>
        {({ choices, searchStatus }) => <>
          <MenuChoices choices={choices} labelFor={labelFor} />
          <MenuStatus>{searchStatus}</MenuStatus>
        </>}
      </Parts.RichTextEditorSlashMenu>
      <Parts.RichTextEditorMentionList className={panel}>
        {({ choices, searchStatus }) => <>
          {choices.map(choice => (
            <Parts.RichTextEditorMentionOption key={choice.id} value={choice.id} label={choice.label}>
              <ToolIcon tool={choice} />
              <span className="kf-editor-option-label">{choice.label}</span>
              {choice.mention?.description && <small className="kf-editor-option-detail">{choice.mention.description}</small>}
            </Parts.RichTextEditorMentionOption>
          ))}
          <MenuStatus>{searchStatus}</MenuStatus>
        </>}
      </Parts.RichTextEditorMentionList>
      <Parts.RichTextEditorTableMenu className={panel}>
        {({ choices }) => <MenuChoices choices={choices} labelFor={labelFor} />}
      </Parts.RichTextEditorTableMenu>
      <Parts.RichTextEditorBlockMenu className={panel}>
        {({ choices }) => <MenuChoices choices={choices} labelFor={labelFor} />}
      </Parts.RichTextEditorBlockMenu>
      <Parts.RichTextEditorTablePicker className={cn(panel, "kf-editor-table-picker")}>
        {({ size }) => <>
          <div className="kf-editor-panel-label">
            <span>{labelFor("tableSize", "Table size")}</span>
            <output aria-live="polite">{size.rows} × {size.cols}</output>
          </div>
          <div className="kf-editor-table-grid">
            {Array.from({ length: 25 }, (_, index) => {
              const rows = Math.floor(index / 5) + 1
              const cols = (index % 5) + 1
              return <Key
                key={index}
                type="button"
                aria-label={labelFor("tableDimensions", "{rows} rows × {cols} columns")
                  .replace("{rows}", String(rows)).replace("{cols}", String(cols))}
                data-table-rows={rows}
                data-table-cols={cols}
                data-filled={rows <= size.rows && cols <= size.cols ? "" : undefined}
                tabIndex={rows === size.rows && cols === size.cols ? 0 : -1}
                className={cn(key, "kf-editor-table-grid-cell")}
              />
            })}
          </div>
        </>}
      </Parts.RichTextEditorTablePicker>
    </>
  )
}

function EditorContext({ labelFor, setCodeLanguage }: { labelFor: LabelFor; setCodeLanguage: (language: string) => void }) {
  return (
    <>
      <Parts.RichTextEditorBlockHandle className={cn(iconKey, "kf-editor-block-handle")}>
        <GripVertical size={16} strokeWidth={1.5} aria-hidden />
      </Parts.RichTextEditorBlockHandle>
      <Parts.RichTextEditorCellTools className={cn(iconKey, "kf-editor-cell-tools")}>
        <Table2 size={16} strokeWidth={1.5} aria-hidden />
      </Parts.RichTextEditorCellTools>
      <Parts.RichTextEditorCodeToolbar className={cn(panel, "kf-editor-context")}>
        {({ language }) => <>
          <Select
            presentation="popover"
            value={language || "plaintext"}
            onValueChange={value => { if (value) setCodeLanguage(value) }}
            items={languages.map(([value, text]) => ({ value, label: labelFor(value, text) }))}
          >
            <SelectTrigger aria-label={labelFor("codeLanguage", "Code language")} className="kf-editor-language">
              <SelectValue />
            </SelectTrigger>
            <SelectContent />
          </Select>
          <ToolTip label={labelFor("copyCode", "Copy code")}>
            <Key type="button" className={iconKey} aria-label={labelFor("copyCode", "Copy code")} data-editor-action="copy-code">
              <Copy size={16} strokeWidth={1.5} aria-hidden />
            </Key>
          </ToolTip>
        </>}
      </Parts.RichTextEditorCodeToolbar>
      <Parts.RichTextEditorImageToolbar className={cn(panel, "kf-editor-context")}>
        <ToolTip label={labelFor("editImage", "Edit image")}>
          <Key type="button" className={iconKey} aria-label={labelFor("editImage", "Edit image")} data-editor-action="edit-image">
            <Pencil size={16} strokeWidth={1.5} aria-hidden />
          </Key>
        </ToolTip>
      </Parts.RichTextEditorImageToolbar>
    </>
  )
}

function Field({ label, ...props }: ComponentProps<typeof Input> & { label: string }) {
  return <label className="kf-editor-field"><span>{label}</span><Input {...props} /></label>
}

function DecorativeField({ label, defaultChecked }: { label: string; defaultChecked?: boolean }) {
  const id = useId()
  return <div className="kf-editor-checkbox">
    <Checkbox id={id} name="decorative" defaultChecked={defaultChecked} />
    <label htmlFor={id}>{label}</label>
  </div>
}

function FileField({ labelFor }: { labelFor: LabelFor }) {
  const id = useId()
  return <div className="kf-editor-file">
    <input id={id} className="sr-only" name="file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" tabIndex={-1} />
    <Button
      type="button"
      size="sm"
      className={key}
      onClick={event => event.currentTarget.ownerDocument.getElementById(id)?.click()}
    >
      <Upload size={16} strokeWidth={1.5} aria-hidden />
      {labelFor("chooseFile", "Choose file")}
    </Button>
    <span className="kf-editor-file-name" data-editor-file-name aria-live="polite" />
  </div>
}

function EditorForms({ activePanel, dismissPanel, modalFinalFocus, labelFor, hasUpload }: EditorPanels) {
  return (
    <>
      <Parts.RichTextEditorLinkPopover className={panel}>
        {({ link }) => (
          <form className="kf-editor-form" noValidate>
            <p className="kf-editor-panel-title">{link ? labelFor("editLink", "Edit link") : labelFor("insertLink", "Insert link")}</p>
            <Field label={labelFor("linkAddress", "Link address")} name="href" inputMode="url" defaultValue={link?.href} />
            <Field label={labelFor("displayText", "Display text")} name="text" />
            <p data-editor-form-error role="alert" />
            <div className="kf-editor-panel-actions">
              {link && <div className="kf-editor-link-actions">
                <ToolTip label={labelFor("openLink", "Open link")}>
                  <Key type="button" className={iconKey} data-editor-action="open-link" aria-label={labelFor("openLink", "Open link")}>
                    <ExternalLink size={16} strokeWidth={1.5} aria-hidden />
                  </Key>
                </ToolTip>
                <ToolTip label={labelFor("copyLink", "Copy link")}>
                  <Key type="button" className={iconKey} data-editor-action="copy-link" aria-label={labelFor("copyLink", "Copy link")}>
                    <Copy size={16} strokeWidth={1.5} aria-hidden />
                  </Key>
                </ToolTip>
                <ToolTip label={labelFor("removeLink", "Remove link")}>
                  <Key type="button" className={iconKey} data-editor-action="unlink" aria-label={labelFor("removeLink", "Remove link")}>
                    <Unlink2 size={16} strokeWidth={1.5} aria-hidden />
                  </Key>
                </ToolTip>
              </div>}
              <Key type="button" className={key} data-editor-action="cancel">{labelFor("cancel", "Cancel")}</Key>
              <Button type="submit" size="sm" variant="primary">{labelFor("saveLink", "Save link")}</Button>
            </div>
          </form>
        )}
      </Parts.RichTextEditorLinkPopover>
      <Dialog open={activePanel === "image"} onOpenChange={(open, details) => {
        if (!open) dismissPanel(details.reason !== "outside-press")
      }}>
        <DialogBackdrop />
        <DialogContent inline className="kf-editor-modal" finalFocus={modalFinalFocus}>
          <Parts.RichTextEditorImageDialog>
            {({ image }) => (
              <form className="kf-editor-form" noValidate>
                <DialogTitle>{image ? labelFor("editImage", "Edit image") : labelFor("insertImage", "Insert image")}</DialogTitle>
                <Field label={labelFor("imageUrl", "Image URL")} name="src" inputMode="url" defaultValue={image?.src} />
                {hasUpload && !image && <FileField labelFor={labelFor} />}
                <Field label={labelFor("altText", "Alt text")} name="alt" defaultValue={image?.alt} />
                <DecorativeField label={labelFor("decorativeImage", "Decorative image")} defaultChecked={image?.alt === ""} />
                {image && <div className="kf-editor-form-columns">
                  <Field label={labelFor("imageWidth", "Width (px)")} name="width" inputMode="numeric" defaultValue={image.width?.toString()} />
                  <div className="kf-editor-field">
                    <span>{labelFor("alignment", "Alignment")}</span>
                    <Select name="align" defaultValue={image.align || "start"} presentation="popover"
                      items={[
                        { value: "start", label: labelFor("align-start", "Start") },
                        { value: "center", label: labelFor("align-center", "Center") },
                        { value: "end", label: labelFor("align-end", "End") },
                      ]}>
                      <SelectTrigger aria-label={labelFor("alignment", "Alignment")}><SelectValue /></SelectTrigger>
                      <SelectContent />
                    </Select>
                  </div>
                </div>}
                <p data-editor-form-error role="alert" />
                <div className="kf-editor-panel-actions">
                  {image && <Key type="button" className={cn(key, "kf-editor-remove")} data-editor-action="removeImage">{labelFor("removeImage", "Remove image")}</Key>}
                  <Key type="button" className={key} data-editor-action="cancel">{labelFor("cancel", "Cancel")}</Key>
                  <Button type="submit" size="sm" variant="primary">{image ? labelFor("saveImage", "Save image") : labelFor("insertImage", "Insert image")}</Button>
                </div>
              </form>
            )}
          </Parts.RichTextEditorImageDialog>
        </DialogContent>
      </Dialog>
      <AlertDialog open={activePanel === "clear"} onOpenChange={open => { if (!open) dismissPanel(true) }}>
        <AlertDialogBackdrop />
        <AlertDialogContent inline className="kf-editor-modal" initialFocus="[data-editor-action=cancel]" finalFocus={modalFinalFocus}>
          <Parts.RichTextEditorClearDialog>
            <div className="kf-editor-form">
              <AlertDialogTitle>{labelFor("clearDraftQuestion", "Clear draft?")}</AlertDialogTitle>
              <AlertDialogDescription>{labelFor("clearDraftDescription", "This replaces the current draft. You can undo the change in the editor.")}</AlertDialogDescription>
              <div className="kf-editor-panel-actions">
                <Key className={key} type="button" data-editor-action="cancel">{labelFor("cancel", "Cancel")}</Key>
                <Button size="sm" variant="primary" type="button" data-editor-action="confirm-clear" data-agent-confirm={labelFor("confirmClear", "Replace or clear the current draft")}>
                  {labelFor("clearDraftNow", "Clear draft now")}
                </Button>
              </div>
            </div>
          </Parts.RichTextEditorClearDialog>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function EditorFind({ labelFor }: { labelFor: LabelFor }) {
  return (
    <Parts.RichTextEditorFindBar className={cn(panel, "kf-editor-find")}>
      {({ find }) => find && (
        <>
          <div className="kf-editor-find-row">
            <Search size={16} strokeWidth={1.5} aria-hidden />
            <Input name="find" aria-label={labelFor("find", "Find")} placeholder={labelFor("find", "Find")} defaultValue={find.query} />
            <output aria-live="polite" className="kf-editor-match-count">
              {find.query && (find.total
                ? labelFor("matchCount", "{index} of {total}").replace("{index}", String(find.index)).replace("{total}", String(find.total))
                : labelFor("noMatches", "No matches"))}
            </output>
            <Key type="button" className={iconKey} data-editor-action="find-previous" aria-label={labelFor("previousMatch", "Previous match")}>
              <ChevronUp size={16} strokeWidth={1.5} aria-hidden />
            </Key>
            <Key type="button" className={iconKey} data-editor-action="find-next" aria-label={labelFor("nextMatch", "Next match")}>
              <ChevronDown size={16} strokeWidth={1.5} aria-hidden />
            </Key>
            <Key type="button" className={iconKey} data-editor-action="cancel" aria-label={labelFor("closeFind", "Close find")}>
              <X size={16} strokeWidth={1.5} aria-hidden />
            </Key>
          </div>
          <div className="kf-editor-find-row">
            <Input name="replace" aria-label={labelFor("replaceWith", "Replace with")} placeholder={labelFor("replaceWith", "Replace with")} />
            <Key type="button" className={key} data-editor-action="replace">{labelFor("replace", "Replace")}</Key>
            <Key type="button" className={key} data-editor-action="replace-all">{labelFor("replaceAll", "Replace all")}</Key>
          </div>
        </>
      )}
    </Parts.RichTextEditorFindBar>
  )
}

function EditorUploads({ labelFor }: { labelFor: LabelFor }) {
  return (
    <Parts.RichTextEditorUploadStatus>
      {({ uploads }) => uploads.map(upload => (
        <form key={upload.id} className="kf-editor-upload-row" data-upload-id={upload.id} data-upload-state={upload.state}>
          <input type="hidden" name="id" value={upload.id} />
          <span className="kf-editor-upload-name"><Image size={16} strokeWidth={1.5} aria-hidden />{upload.name}</span>
          {upload.state === "needs-alt" && <>
            <Input name="alt" aria-label={labelFor("altText", "Alt text")} placeholder={labelFor("altText", "Alt text")} />
            <DecorativeField label={labelFor("decorativeImage", "Decorative image")} />
            <Button type="submit" size="sm" variant="primary">{labelFor("uploadImage", "Upload image")}</Button>
          </>}
          {upload.state === "uploading" && <span className="kf-editor-upload-progress" role="progressbar" aria-label={labelFor("uploadProgress", "Image upload progress")}
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(upload.progress * 100)}>
            <span style={{ inlineSize: `${Math.round(upload.progress * 100)}%` }} />
          </span>}
          {upload.state === "error" && <>
            <span className="kf-editor-upload-error">{labelFor("uploadFailed", "Upload failed")}</span>
            <Key type="button" className={key} data-upload-action="retry">{labelFor("retry", "Retry")}</Key>
          </>}
          <Key type="button" className={iconKey} aria-label={labelFor("removeUpload", "Remove upload")} data-upload-action="remove">
            <X size={16} strokeWidth={1.5} aria-hidden />
          </Key>
        </form>
      ))}
    </Parts.RichTextEditorUploadStatus>
  )
}

export {
  RichTextEditor, RichTextEditorViewport, RichTextEditorPlaceholder, RichTextEditorCommand,
  RichTextEditorInsertTrigger, RichTextEditorCount, RichTextEditorStatus, RichTextEditorPreview,
  type RootProps as RichTextEditorProps,
}

export const editorCSS = `
[data-slot="rich-text-editor"] {
  --rte-muted: var(--rich-text-editor-muted-ink, var(--muted-foreground));
  --rte-ink: var(--rich-text-editor-ink, var(--foreground));
  --rte-paper: var(--rich-text-editor-surface, var(--background));
  --rte-row: var(--rich-text-editor-row-height, 32px);
  --rte-key-radius: var(--rich-text-editor-key-radius, 8px);
  --rte-body-size: var(--rich-text-editor-body-size, 1rem);
  --rte-selection: var(--rich-text-editor-selection, color-mix(in oklab, var(--primary) 22%, var(--accent)));
  --rte-padding: var(--rich-text-editor-inset, clamp(2.5rem, 9cqi, 4.5rem));
  /* Lucide SquarePen and CircleAlert, used in engine-owned callouts. */
  --kf-editor-note-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7'/%3E%3Cpath d='M18.375 2.625a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4Z'/%3E%3C/svg%3E");
  --kf-editor-warning-icon: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.5' stroke-linecap='round'%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3Cpath d='M12 8v4m0 4h.01'/%3E%3C/svg%3E");
  position: relative;
  display: flex;
  flex-direction: column;
  min-inline-size: 0;
  inline-size: 100%;
  container: rich-text / inline-size;
  border: 1px solid var(--border);
  border-radius: var(--rich-text-editor-radius, 14px);
  background: var(--rte-paper);
  color: var(--rte-ink);
  text-align: start;
}
[data-slot="rich-text-editor"][data-expanded] {
  position: fixed;
  z-index: 40;
  inset: max(1rem, env(safe-area-inset-top)) max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left));
  inline-size: auto;
  overflow: auto;
  box-shadow: 0 0 0 100vmax color-mix(in oklab, var(--foreground) 20%, transparent);
}
[data-slot="rich-text-editor"][data-invalid] { border-color: var(--destructive); }
[data-slot="rich-text-editor"][data-disabled] { opacity: .65; }
[data-slot="rich-text-editor"] [hidden] { display: none; }
.kf-editor-body { position: relative; min-inline-size: 0; }
[data-layout="composer"] > [data-slot="rich-text-editor-toolbar"] { order: 1; }
[data-slot="rich-text-editor"] > [data-slot="rich-text-editor-upload-status"] { order: 2; }
.kf-editor-footer { order: 3; }
.kf-editor-description {
  margin: 0 auto;
  padding-block-start: var(--rte-padding);
  padding-inline: var(--rte-padding);
  max-inline-size: calc(var(--rich-text-editor-measure, 68ch) + var(--rte-padding) * 2);
  color: var(--rte-muted);
  font-size: var(--rte-body-size);
  font-weight: 550;
  line-height: 1.05rem;
}
.kf-editor-description > span { display: block; font-size: .75rem; }
.kf-editor-description + .kf-editor-text { padding-block-start: .75rem; }
[data-layout="composer"] .kf-editor-description { padding: 1rem 1.125rem 0; max-inline-size: none; }
.kf-editor-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  min-block-size: 2.5rem;
  gap: .5rem 1rem;
  padding: .4rem .875rem;
  border-block-start: 1px solid color-mix(in oklab, var(--border) 68%, transparent);
  color: var(--rte-muted);
  font-size: .75rem;
  font-variant-numeric: tabular-nums;
}
.kf-editor-footer-end { display: flex; align-items: center; gap: .75rem; margin-inline-start: auto; }
.kf-editor-footer:has(output:empty):not(:has([data-save-state]:not([data-save-state="idle"]), .kf-editor-footer-end > :not([data-slot="rich-text-editor-status"]))) {
  min-block-size: 0;
  border: 0;
  padding-block: 0;
}
[data-slot="rich-text-editor-summary"] { display: inline-flex; align-items: center; gap: .4rem; }
.kf-editor-status-dot { inline-size: .35rem; block-size: .35rem; border-radius: 50%; background: currentColor; }
[data-save-state="saved"] .kf-editor-status-dot { background: oklch(0.62 0.16 150); }
[data-save-state="error"] { color: var(--destructive); }
[data-slot="rich-text-editor"][data-toolbar="sticky"] > [data-slot="rich-text-editor-toolbar"] {
  position: sticky;
  inset-block-start: 0;
  z-index: 5;
}
[data-layout="composer"][data-toolbar="sticky"] > [data-slot="rich-text-editor-toolbar"] { inset-block-start: auto; inset-block-end: 0; }
[data-slot="rich-text-editor-toolbar"],
[data-slot="rich-text-editor-floating-toolbar"] {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  min-inline-size: 0;
}
[data-slot="rich-text-editor-toolbar"] {
  flex: none;
  padding: .375rem 12px;
  border-radius: inherit;
  border-end-start-radius: 0;
  border-end-end-radius: 0;
  background: var(--rich-text-editor-toolbar, color-mix(in oklab, var(--muted) 45%, var(--rte-paper)));
  box-shadow: inset 0 -1px color-mix(in oklab, var(--border) 72%, transparent);
}
[data-layout="composer"] > [data-slot="rich-text-editor-toolbar"] { border-radius: 0; box-shadow: inset 0 1px color-mix(in oklab, var(--border) 72%, transparent); }
[data-slot="rich-text-editor-toolbar-group"] { display: inline-flex; align-items: center; }
[data-slot="rich-text-editor-separator"] { flex: 0 0 1px; block-size: 1rem; margin-inline: 4px; background: var(--border); }
.kf-editor-key {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: .375rem;
  min-inline-size: var(--rte-row, var(--rich-text-editor-row-height, 32px));
  min-block-size: var(--rte-row, var(--rich-text-editor-row-height, 32px));
  padding: .25rem .625rem;
  border-radius: var(--rte-key-radius, var(--rich-text-editor-key-radius, 8px));
  color: inherit;
  font-size: .8125rem;
  font-weight: 500;
  line-height: 1.25;
  white-space: nowrap;
}
.kf-editor-key:hover { background: var(--accent); }
.kf-editor-key[aria-pressed="true"], .kf-editor-key[aria-expanded="true"], .kf-editor-key[data-open], .kf-editor-key[data-mixed] {
  background: var(--accent);
  color: var(--accent-foreground);
  box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--border) 55%, transparent);
}
.kf-editor-key[data-mixed] { text-decoration: underline dotted; }
.kf-editor-key:focus-visible, .kf-editor-tooltip-trigger:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 1px;
}
.kf-editor-key:disabled, .kf-editor-key[aria-disabled="true"] { opacity: .4; }
.kf-editor-icon-key { inline-size: 34px; min-inline-size: 34px; padding-inline: 0; color: var(--rte-muted, var(--muted-foreground)); }
.kf-editor-icon-key:hover { color: var(--foreground); }
.kf-editor-glyph { display: inline-flex; align-items: center; justify-content: center; inline-size: 1rem; block-size: 1rem; font-size: .75rem; }
.kf-editor-glyph > svg { inline-size: 100%; block-size: 100%; }
.kf-editor-text {
  min-block-size: var(--rich-text-editor-min-height, 12rem);
  padding: var(--rte-padding);
  overflow-wrap: anywhere;
  font-size: var(--rte-body-size);
  line-height: var(--rich-text-editor-leading, 1.7);
}
[data-layout="document"] .kf-editor-text {
  max-inline-size: calc(var(--rich-text-editor-measure, 68ch) + var(--rte-padding) * 2);
  margin-inline: auto;
}
[data-layout="composer"] .kf-editor-text { padding: 1rem 1.125rem; }
[data-slot="rich-text-editor-editable"] {
  min-block-size: max(2em, calc(var(--rich-text-editor-min-height, 12rem) - 2 * var(--rte-padding)));
  outline: none;
  white-space: pre-wrap;
  caret-color: var(--rte-ink);
}
[data-layout="composer"] [data-slot="rich-text-editor-editable"] { min-block-size: max(2em, calc(var(--rich-text-editor-min-height, 12rem) - 2rem)); }
.kf-editor-text ::selection { background: var(--rte-selection); }
.kf-editor-text :is(p, blockquote, ul, ol, pre, figure, hr, aside, .tableWrapper, [data-type="details"], [data-slot="rich-text-editor-table-scroll"]) { margin-block: 0 .9em; }
.kf-editor-text :is(p, ul, ol, blockquote, pre, figure, hr, aside, [data-type="details"]):last-child { margin-block-end: 0; }
.kf-editor-text :is(h1, h2, h3, h4, h5, h6) {
  margin-block: 1.2em .4em;
  font-weight: 650;
  line-height: 1.18;
  letter-spacing: -.025em;
}
.kf-editor-text :is(h1, h2, h3, h4, h5, h6):first-child { margin-block-start: 0; }
.kf-editor-text h1 { font-size: clamp(1.8rem, 5cqi, 2.4rem); }
.kf-editor-text h2 { font-size: 1.45rem; }
.kf-editor-text h3 { font-size: 1.125rem; }
.kf-editor-text :is(h4, h5, h6) { font-size: 1rem; }
.kf-editor-text p:empty { min-block-size: 1lh; }
.kf-editor-text ol { list-style: decimal; padding-inline-start: 1.5em; }
.kf-editor-text ul { list-style: disc; padding-inline-start: 1.5em; }
.kf-editor-text li::marker { color: var(--rte-muted); }
.kf-editor-text li p { margin-block-end: .2em; }
.kf-editor-text li > :is(ol, ul) { margin-block: .15em .35em; }
.kf-editor-text ul[data-type="taskList"] { list-style: none; padding-inline-start: 0; }
.kf-editor-text li > ul[data-type="taskList"], .kf-editor-text li > div > ul[data-type="taskList"] { padding-inline-start: 1em; }
.kf-editor-text li[data-slot="rich-text-editor-task-item"] { display: flex; align-items: flex-start; gap: .625rem; }
.kf-editor-text li[data-slot="rich-text-editor-task-item"] > div { min-inline-size: 0; flex: 1; }
.kf-editor-text [data-task-control] {
  display: inline-grid;
  position: relative;
  place-items: center;
  flex: none;
  inline-size: 1rem;
  block-size: 1rem;
  margin-block-start: .35em;
  border: 1px solid var(--border);
  border-radius: calc(var(--rte-key-radius) * .5);
  background: var(--rte-paper);
  color: var(--primary-foreground);
}
.kf-editor-text [data-task-control]::before { content: ""; position: absolute; inset: -.4375rem; }
.kf-editor-text [data-task-control]:not(:disabled):hover { border-color: var(--rte-muted); }
.kf-editor-text [data-task-control]:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
.kf-editor-text [data-task-control][aria-checked="true"] { background: var(--primary); border-color: var(--primary); }
.kf-editor-text [data-task-control][aria-checked="true"]::after {
  content: "";
  inline-size: .5rem;
  block-size: .28rem;
  border: solid currentColor;
  border-width: 0 0 1.5px 1.5px;
  rotate: -45deg;
  translate: 0 -1px;
}
.kf-editor-text li[data-checked="true"] > div > p:first-child { color: var(--rte-muted); }
.kf-editor-text blockquote { padding-inline-start: 1rem; border-inline-start: 2px solid var(--border); color: var(--rte-muted); }
.kf-editor-text hr { border: 0; border-block-start: 1px solid var(--border); margin-block: 1.5em; }
.kf-editor-text a { text-decoration: underline; text-underline-offset: .2em; text-decoration-color: var(--rte-muted); }
.kf-editor-text a:hover { text-decoration-color: currentColor; }
.kf-editor-text pre {
  position: relative;
  overflow: auto;
  padding: 1rem;
  border-radius: var(--rte-key-radius);
  background: var(--muted);
  white-space: pre;
  tab-size: 2;
}
.kf-editor-text pre:has(code:hover), .kf-editor-text pre:focus-within { scrollbar-color: var(--border) transparent; }
.kf-editor-text code { font-size: .875em; }
.kf-editor-text :not(pre) > code { border-radius: calc(var(--rte-key-radius) * .5); background: var(--muted); padding: .12em .3em; }
.kf-editor-text :is(.hljs-keyword, .hljs-selector-tag, .hljs-literal, [data-code-token="keyword"]) { color: var(--rich-text-editor-code-accent, var(--destructive)); }
.kf-editor-text :is(.hljs-string, .hljs-attr, .hljs-template-variable, [data-code-token="string"]) { color: var(--rich-text-editor-code-string, color-mix(in oklab, oklch(0.62 0.16 150) 58%, var(--rte-ink))); }
.kf-editor-text :is(.hljs-comment, .hljs-quote, [data-code-token="comment"]) { color: var(--rte-muted); }
.kf-editor-text :is(.hljs-number, .hljs-title, .hljs-built_in, [data-code-token="number"]) { font-weight: 650; }
.kf-editor-text img { display: block; max-inline-size: 100%; block-size: auto; border-radius: var(--rte-key-radius); }
.kf-editor-text [data-resize-container] { max-inline-size: 100%; margin-block-end: .9em; }
.kf-editor-text [data-resize-wrapper] { max-inline-size: 100%; }
.kf-editor-text img[data-rte-align="center"] { margin-inline: auto; }
.kf-editor-text img[data-rte-align="end"] { margin-inline-start: auto; }
.kf-editor-text [data-resize-container]:has(img[data-rte-align="center"]) { justify-content: center; }
.kf-editor-text [data-resize-container]:has(img[data-rte-align="end"]) { justify-content: flex-end; }
.kf-editor-text [data-resize-handle] {
  position: absolute;
  z-index: 2;
  border: 1px solid var(--background);
  border-radius: 99px;
  inline-size: .5rem;
  block-size: .5rem;
  background: var(--ring);
  opacity: 0;
  pointer-events: none;
}
.kf-editor-text [data-resize-container]:is(:focus-within, .ProseMirror-selectednode) [data-resize-handle],
.kf-editor-text [data-resize-container][data-resize-state="true"] [data-resize-handle] { opacity: 1; pointer-events: auto; }
.kf-editor-text [data-resize-handle]::after { content: ""; position: absolute; inset: -.5rem; }
.kf-editor-text [data-resize-handle="top-left"] { inset: 0 auto auto 0; cursor: nwse-resize; }
.kf-editor-text [data-resize-handle="top-right"] { inset: 0 0 auto auto; cursor: nesw-resize; }
.kf-editor-text [data-resize-handle="bottom-left"] { inset: auto auto 0 0; cursor: nesw-resize; }
.kf-editor-text [data-resize-handle="bottom-right"] { inset: auto 0 0 auto; cursor: nwse-resize; }
.kf-editor-text :is([data-slot="rich-text-editor-mention"], [data-type="mention"]) {
  padding: .07em .27em;
  border-radius: calc(var(--rte-key-radius) * .63);
  background: var(--accent);
  color: var(--accent-foreground);
  font-weight: 550;
}
.kf-editor-text aside[data-rte-callout] {
  position: relative;
  border-radius: var(--rte-key-radius);
  padding: .75em 1em;
  padding-inline-start: 2.6em;
  background: var(--muted);
}
.kf-editor-text aside[data-rte-callout="warning"] { background: color-mix(in oklab, var(--destructive) 9%, var(--rte-paper)); }
.kf-editor-text aside[data-rte-callout]::before {
  content: "";
  position: absolute;
  inset-block-start: 1em;
  inset-inline-start: 1em;
  inline-size: 1em;
  block-size: 1em;
  background: currentColor;
  mask: var(--kf-editor-note-icon) center / contain no-repeat;
  opacity: .6;
}
.kf-editor-text aside[data-rte-callout="warning"]::before { mask-image: var(--kf-editor-warning-icon); color: var(--destructive); opacity: 1; }
.kf-editor-text [data-type="details"] { position: relative; padding-inline-start: 1.4em; }
.kf-editor-text [data-type="details"] > button {
  position: absolute;
  inset-block-start: .2em;
  inset-inline-start: -.1em;
  inline-size: 1.25em;
  block-size: 1.25em;
  display: grid;
  place-items: center;
  color: var(--rte-muted);
  border-radius: calc(var(--rte-key-radius) * .6);
}
.kf-editor-text [data-type="details"] > button:hover { background: var(--accent); }
.kf-editor-text [data-type="details"] > button::before {
  content: "";
  inline-size: .42em;
  block-size: .42em;
  border: solid currentColor;
  border-width: 0 1.5px 1.5px 0;
  rotate: -45deg;
}
.kf-editor-text [data-type="details"] > button:dir(rtl)::before { rotate: 135deg; }
.kf-editor-text [data-type="details"]:is(.is-open,[open]) > button::before { rotate: 45deg; }
.kf-editor-text [data-type="details"] summary { font-weight: 580; list-style: none; }
.kf-editor-text [data-type="details"] summary::-webkit-details-marker { display: none; }
.kf-editor-text [data-type="detailsContent"]:not([hidden]) { padding-block-start: .25em; }
.kf-editor-text :is(.tableWrapper, [data-slot="rich-text-editor-table-scroll"]) { overflow-x: auto; }
.kf-editor-text table { border-collapse: collapse; inline-size: 100%; min-inline-size: 15rem; table-layout: fixed; font-size: .875em; }
.kf-editor-text :is(td, th) { position: relative; border: 1px solid var(--border); padding: .45rem .7rem; min-inline-size: 4.5rem; vertical-align: top; }
.kf-editor-text th { background: var(--muted); text-align: start; font-weight: 600; }
.kf-editor-text .selectedCell { background: var(--rte-selection); }
.kf-editor-text .ProseMirror-selectednode:not(.tableWrapper) { outline: 1px solid var(--ring); outline-offset: 2px; }
.kf-editor-text .column-resize-handle { position: absolute; inset-block: 0; inset-inline-end: -1px; inline-size: 2px; z-index: 3; background: var(--ring); }
.kf-editor-text .resize-cursor { cursor: col-resize; }
.kf-editor-text .ProseMirror-dropcursor-block { background: var(--ring); }
.kf-editor-text [data-editor-drop] { position: relative; }
.kf-editor-text [data-editor-drop]::after {
  content: "";
  position: absolute;
  inset-inline: 0;
  inset-block-start: 0;
  block-size: 2px;
  border-radius: 1px;
  background: var(--ring);
  pointer-events: none;
}
.kf-editor-text [data-editor-drop="after"]::after { inset-block-start: auto; inset-block-end: 0; }
.kf-editor-text .ProseMirror-gapcursor { display: none; position: absolute; pointer-events: none; }
.kf-editor-text .ProseMirror-focused .ProseMirror-gapcursor { display: block; }
.kf-editor-text .ProseMirror-gapcursor::after { content: ""; display: block; inline-size: 1em; border-block-start: 1px solid currentColor; }
.kf-editor-text [data-rte-find-match] { background: color-mix(in oklab, var(--rte-selection) 76%, transparent); border-radius: .15em; }
.kf-editor-text [data-rte-find-current] { background: var(--rte-selection); outline: 1px solid var(--ring); }
[data-slot="rich-text-editor-placeholder"] {
  position: absolute;
  inset-block-start: var(--rte-padding);
  inset-inline-start: max(var(--rte-padding), calc(50% - var(--rich-text-editor-measure, 68ch) / 2));
  pointer-events: none;
  color: var(--rte-muted);
  font-size: var(--rte-body-size);
  line-height: var(--rich-text-editor-leading, 1.7);
}
.kf-editor-body:has(.kf-editor-description) > [data-slot="rich-text-editor-placeholder"] { inset-block-start: calc(var(--rte-padding) + 1.8rem); }
[data-layout="composer"] [data-slot="rich-text-editor-placeholder"] { inset-block-start: 1rem; inset-inline-start: 1.125rem; }
[data-layout="composer"] .kf-editor-body:has(.kf-editor-description) > [data-slot="rich-text-editor-placeholder"] { inset-block-start: 2.7rem; }
.kf-editor-text .ProseMirror-focused .is-empty:not(.is-editor-empty)[data-placeholder]:has(> br.ProseMirror-trailingBreak:only-child)::before {
  content: attr(data-placeholder);
  float: inline-start;
  block-size: 0;
  color: var(--rte-muted);
  pointer-events: none;
}
.kf-editor-panel {
  z-index: 45;
  max-inline-size: min(var(--available-width, 100vw), calc(100vw - 1.25rem), 22rem);
  max-block-size: min(var(--available-height, 21rem), 21rem);
  overflow: auto;
  overscroll-behavior: contain;
  color: var(--rich-text-editor-popup-ink, var(--popover-foreground));
  background: var(--rich-text-editor-popup, var(--popover));
  border-radius: var(--rich-text-editor-popup-radius, 14px);
  box-shadow: 0 0 0 1px rgb(0 0 0 / .06), 0 2px 6px -2px rgb(0 0 0 / .08), 0 12px 32px -8px rgb(0 0 0 / .18);
  padding: .375rem;
}
.dark .kf-editor-panel { box-shadow: 0 0 0 1px rgb(255 255 255 / .08), 0 12px 32px -8px rgb(0 0 0 / .7); }
.kf-editor-panel:focus-visible { outline: none; }
.kf-editor-panel[data-slot="rich-text-editor-floating-toolbar"],
.kf-editor-context {
  display: flex;
  align-items: center;
  max-inline-size: min(var(--available-width, 100vw), calc(100vw - 1rem));
  padding: .25rem;
}
.kf-editor-panel:where([role="listbox"], [role="menu"]) { inline-size: min(15rem, calc(100vw - 1.25rem)); }
.kf-editor-panel :is([role="option"], [role="menuitem"]) {
  display: flex;
  align-items: center;
  min-block-size: var(--rte-row, var(--rich-text-editor-row-height, 32px));
  gap: .625rem;
  padding: .25rem .5rem;
  border-radius: var(--rte-key-radius, var(--rich-text-editor-key-radius, 8px));
  cursor: default;
  font-size: .8125rem;
  line-height: 1.35;
  scroll-margin-block: .375rem;
}
.kf-editor-panel [data-highlighted] { background: var(--accent); color: var(--accent-foreground); }
.kf-editor-panel [aria-disabled="true"] { opacity: .45; }
.kf-editor-panel :is([role="option"], [role="menuitem"]) > svg { flex: none; color: var(--rte-muted); }
.kf-editor-option-label { flex: 1; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.kf-editor-option-detail { flex: none; max-inline-size: 42%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--rte-muted); font-size: .6875rem; }
.kf-editor-menu-group, .kf-editor-menu-status { padding: .375rem .5rem .25rem; color: var(--rte-muted); font-size: .6875rem; font-weight: 550; line-height: 1.4; }
.kf-editor-menu-group:not(:first-child) { margin-block-start: .375rem; }
.kf-editor-menu-status { font-weight: 400; }
.kf-editor-shortcut {
  --kbd-size: 1.125rem;
  --kbd-radius: 4px;
  --kbd-font: 10px;
  --kbd-face: var(--muted);
  flex: none;
}
.kf-editor-tooltip { --kbd-face: color-mix(in oklab, var(--background) 13%, var(--foreground)); --kbd-ink: var(--background); z-index: 55; }
.kf-editor-tooltip [data-slot="kbd-combo-key"] { box-shadow: none; }
.kf-editor-swatch {
  flex: none;
  inline-size: 1rem;
  block-size: 1rem;
  border-radius: .25rem;
  box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--foreground) 14%, transparent);
}
.kf-editor-block-handle { cursor: grab; touch-action: none; }
.kf-editor-block-handle:active { cursor: grabbing; }
.kf-editor-cell-tools { background: var(--rte-paper); box-shadow: 0 0 0 1px var(--border); }
:is(.kf-editor-block-handle, .kf-editor-cell-tools, .kf-editor-context) {
  position: fixed;
  z-index: 12;
  inset: var(--rich-text-editor-context-y, 0px) auto auto var(--rich-text-editor-context-x, 0px);
}
:is(.kf-editor-block-handle, .kf-editor-cell-tools, .kf-editor-context):not([data-intent]) {
  visibility: hidden;
  pointer-events: none;
}
.kf-editor-context .kf-editor-language {
  --select-height: var(--rte-row);
  min-inline-size: 6.5rem;
  padding-inline: .55rem;
  box-shadow: none;
  background: transparent;
}
.kf-editor-context .kf-editor-language:hover { background: var(--accent); }
.kf-editor-panel-label { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-block-end: .625rem; font-size: .8125rem; font-weight: 550; }
.kf-editor-panel-label output { color: var(--rte-muted); font-weight: 450; font-variant-numeric: tabular-nums; }
.kf-editor-table-picker { padding: .75rem; }
.kf-editor-table-grid { display: grid; grid-template-columns: repeat(5, auto); justify-content: start; gap: .25rem; }
.kf-editor-table-grid-cell {
  inline-size: calc(var(--rte-row) * .85);
  block-size: calc(var(--rte-row) * .85);
  min-inline-size: 0;
  min-block-size: 0;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: calc(var(--rte-key-radius) * .5);
  background: var(--muted);
}
.kf-editor-table-grid-cell[data-filled] { background: var(--rte-selection); border-color: color-mix(in oklab, var(--ring) 50%, var(--border)); }
.kf-editor-table-grid-cell[data-filled]:hover { background: var(--rte-selection); }
.kf-editor-find { min-inline-size: min(22rem, calc(100vw - 1.25rem)); }
.kf-editor-find-row { display: flex; align-items: center; gap: .25rem; }
.kf-editor-find-row + .kf-editor-find-row { margin-block-start: .375rem; }
.kf-editor-find-row > svg { flex: none; margin-inline-start: .4rem; color: var(--rte-muted); }
.kf-editor-find-row [data-slot="input"] { --input-height: var(--rte-row); flex: 1; min-inline-size: 0; padding-inline: .5rem; box-shadow: none; }
.kf-editor-find-row [data-slot="input"]:focus-visible { outline-offset: -2px; }
.kf-editor-match-count { flex: none; font-size: .6875rem; color: var(--rte-muted); font-variant-numeric: tabular-nums; }
.kf-editor-form { display: grid; gap: .75rem; min-inline-size: min(17rem, 78vw); }
.kf-editor-panel > .kf-editor-form { padding: .5rem; }
.kf-editor-form-columns { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; }
.kf-editor-field { display: grid; gap: .375rem; min-inline-size: 0; color: var(--muted-foreground); font-size: .75rem; font-weight: 550; }
.kf-editor-checkbox { display: flex; min-block-size: var(--rte-row, 32px); align-items: center; gap: .625rem; font-size: .8125rem; }
.kf-editor-panel-title { color: inherit; font-size: .9375rem; font-weight: 650; }
.kf-editor-form [data-editor-form-error] { color: var(--destructive); font-size: .75rem; }
.kf-editor-form [data-editor-form-error]:empty { display: none; }
.kf-editor-panel-actions { display: flex; align-items: center; justify-content: flex-end; gap: .25rem; flex-wrap: wrap; }
.kf-editor-link-actions { display: flex; align-items: center; margin-inline-end: auto; }
.kf-editor-remove { margin-inline-end: auto; color: var(--destructive); }
.kf-editor-modal { z-index: 50; }
.kf-editor-file { display: flex; min-inline-size: 0; align-items: center; gap: .625rem; }
.kf-editor-file-name { min-inline-size: 0; overflow: hidden; color: var(--rte-muted); font-size: .75rem; white-space: nowrap; text-overflow: ellipsis; }
.kf-editor-upload-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .375rem .625rem;
  border-block-start: 1px solid color-mix(in oklab, var(--border) 68%, transparent);
  padding: .5rem .875rem;
  font-size: .8125rem;
}
.kf-editor-upload-name { display: inline-flex; align-items: center; flex: 1; min-inline-size: 0; gap: .5rem; overflow-wrap: anywhere; }
.kf-editor-upload-name svg { flex: none; color: var(--rte-muted); }
.kf-editor-upload-row [data-slot="input"] { max-inline-size: 12rem; }
.kf-editor-upload-error { color: var(--destructive); font-size: .75rem; }
.kf-editor-upload-progress { flex: 0 1 5rem; block-size: .25rem; overflow: hidden; border-radius: 1rem; background: var(--muted); }
.kf-editor-upload-progress > span {
  display: block;
  block-size: 100%;
  background: var(--primary);
  transition: inline-size calc(140ms * var(--kf-speed, 1)) var(--ease-house);
}
@container rich-text (max-width: 448px) {
  .kf-editor-description, .kf-editor-text { padding-inline-end: 1.125rem; }
  .kf-editor-text { padding-block: 1.625rem; }
  .kf-editor-description { padding-block-start: 1.625rem; }
  [data-slot="rich-text-editor-placeholder"] { inset-block-start: 1.625rem; inset-inline-start: var(--rte-padding); }
  .kf-editor-body:has(.kf-editor-description) > [data-slot="rich-text-editor-placeholder"] { inset-block-start: 3.425rem; }
  [data-slot="rich-text-editor-toolbar"] .kf-editor-icon-key { inline-size: 44px; min-inline-size: 44px; min-block-size: 44px; }
  [data-slot="rich-text-editor-floating-toolbar"] .kf-editor-icon-key { inline-size: 36px; min-inline-size: 36px; }
}
@media (pointer: coarse) {
  [data-slot="rich-text-editor-toolbar"] .kf-editor-icon-key { inline-size: 44px; min-inline-size: 44px; }
  .kf-editor-key, .kf-editor-panel :is([role="option"], [role="menuitem"]) { min-block-size: 44px; }
  .kf-editor-table-grid-cell { inline-size: 36px; block-size: 36px; min-block-size: 36px; }
}
@media (forced-colors: active) {
  .kf-editor-key[aria-pressed="true"], .kf-editor-panel [data-highlighted] { outline: 1px solid Highlight; }
}
@media (prefers-reduced-motion: reduce) {
  .kf-editor-upload-progress > span { transition: none; }
}
`
