"use client"

/* Theming
   --rich-text-editor-surface       background
   --rich-text-editor-ink           foreground
   --rich-text-editor-muted-ink     muted-foreground
   --rich-text-editor-toolbar       muted
   --rich-text-editor-selection     accent
   --rich-text-editor-radius        12px
   --rich-text-editor-measure       64ch
   --rich-text-editor-min-height    12rem */

import type * as React from "react"
import { memo } from "react"
import { Button } from "@ui-sdk/react/button"
import { AlertDialog, AlertDialogBackdrop, AlertDialogContent, AlertDialogTitle, AlertDialogDescription } from "@/components/ui/alert-dialog"
import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from "@/components/ui/dialog"
import * as Parts from "@/components/primitives/rich-text-editor"
import { Speed, type SpeedProps } from "@/lib/keyframery"
import { cn } from "@/lib/utils"

export * from "@/components/primitives/rich-text-editor"

const key = cn("kf-editor-key", Parts.commandMotion)
const panel = cn("kf-editor-panel", Parts.panelMotion)

type RootProps = React.ComponentProps<typeof Parts.RichTextEditor> & SpeedProps & {
  subtitle?: string
  footerAction?: React.ReactNode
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
        />)}
      </Parts.RichTextEditor>
      <style href="kf-rich-text-editor" precedence="kf">{editorCSS}</style>
    </Speed>
  )
}

function withClass<S>(base: string, className: string | ((state: S) => string | undefined) | undefined) {
  return typeof className === "function" ? (state: S) => cn(base, className(state)) : cn(base, className)
}

function RichTextEditorViewport(props: React.ComponentProps<typeof Parts.RichTextEditorViewport>) {
  return (
    <Parts.RichTextEditorViewport {...props} className={withClass("kf-editor-text", props.className)}>
      {props.children ?? (state => !state.ready && state.html ? (
        <div className="kf-editor-server" role="document" data-agent-hidden="" data-agent-secret="" dangerouslySetInnerHTML={{ __html: state.html }} />
      ) : null)}
    </Parts.RichTextEditorViewport>
  )
}

function RichTextEditorPlaceholder(props: React.ComponentProps<typeof Parts.RichTextEditorPlaceholder>) {
  return <Parts.RichTextEditorPlaceholder {...props}>{props.children ?? (state => state.text)}</Parts.RichTextEditorPlaceholder>
}

function RichTextEditorCommand(props: React.ComponentProps<typeof Parts.RichTextEditorCommand>) {
  return <Parts.RichTextEditorCommand {...props} className={withClass(key, props.className)} />
}

function RichTextEditorInsertTrigger(props: React.ComponentProps<typeof Parts.RichTextEditorInsertTrigger>) {
  return <Parts.RichTextEditorInsertTrigger {...props} className={withClass(key, props.className)}>{props.children ?? "Insert"}</Parts.RichTextEditorInsertTrigger>
}

function RichTextEditorCount(props: React.ComponentProps<typeof Parts.RichTextEditorCount>) {
  return (
    <Parts.RichTextEditorCount {...props}>
      {props.children ?? (state => state.counts === "none" ? "" : [
        state.counts !== "characters" && `${state.words} ${state.words === 1 ? "word" : "words"}`,
        state.counts !== "words" && `${state.characters} ${state.characters === 1 ? "character" : "characters"}`,
      ].filter(Boolean).join(" · "))}
    </Parts.RichTextEditorCount>
  )
}

function RichTextEditorStatus(props: React.ComponentProps<typeof Parts.RichTextEditorStatus>) {
  return (
    <Parts.RichTextEditorStatus {...props}>
      {props.children ?? (({ text, ...summary }) => <Parts.RichTextEditorSummary {...summary}>{text}</Parts.RichTextEditorSummary>)}
    </Parts.RichTextEditorStatus>
  )
}

function RichTextEditorPreview(props: React.ComponentProps<typeof Parts.RichTextEditorPreview>) {
  return (
    <Parts.RichTextEditorPreview {...props} className={withClass("kf-editor-text", props.className)}>
      {props.children ?? (state => <div data-agent-hidden="" data-agent-secret="" dangerouslySetInnerHTML={{ __html: state.html }} />)}
    </Parts.RichTextEditorPreview>
  )
}

function LinkGlyph() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.7 1.7M14 11a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.7-1.7" />
    </svg>
  )
}

type EditorPanels = {
  activePanel: string | null
  dismissPanel: (restoreFocus?: boolean) => void
  modalFinalFocus: () => HTMLElement | undefined
}

const EditorLayout = memo(function EditorLayout({ label, subtitle, footerAction, activePanel, dismissPanel, modalFinalFocus }: EditorPanels & {
  label: string
  subtitle?: string
  footerAction?: React.ReactNode
}) {
  return (
    <>
      <div className="kf-editor-header">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <Parts.RichTextEditorLabel>{label}</Parts.RichTextEditorLabel>
          {subtitle && <Parts.RichTextEditorDescription>{subtitle}</Parts.RichTextEditorDescription>}
        </div>
      </div>
      <Parts.RichTextEditorToolbar>
        {({ tools }) => tools.map(tool => (
          <RichTextEditorCommand key={tool.id} value={tool.id}>
            {tool.id === "link" ? <LinkGlyph /> : tool.glyph ?? tool.label}
          </RichTextEditorCommand>
        ))}
      </Parts.RichTextEditorToolbar>
      <div className="kf-editor-body">
        <RichTextEditorViewport />
        <RichTextEditorPlaceholder />
        <RichTextEditorPreview />
      </div>
      <EditorUploads />
      <div className="kf-editor-footer">
        <div><RichTextEditorStatus /><RichTextEditorCount /></div>
        <div>
          <Parts.RichTextEditorPreviewTrigger className={key}>{state => state.pressed ? "Write" : "Preview"}</Parts.RichTextEditorPreviewTrigger>
          <Parts.RichTextEditorExpandTrigger className={key}>{state => state.expanded ? "Collapse" : "Expand"}</Parts.RichTextEditorExpandTrigger>
          {footerAction}
        </div>
      </div>
      <Parts.RichTextEditorFloatingToolbar className={panel}>
        <Parts.RichTextEditorFloatingCommand value="bold" className={cn(key, "kf-editor-bold")}>B</Parts.RichTextEditorFloatingCommand>
        <Parts.RichTextEditorFloatingCommand value="italic" className={cn(key, "kf-editor-italic")}>I</Parts.RichTextEditorFloatingCommand>
        <Parts.RichTextEditorFloatingCommand value="link" className={key}><LinkGlyph /></Parts.RichTextEditorFloatingCommand>
      </Parts.RichTextEditorFloatingToolbar>
      <EditorMenus />
      <EditorForms activePanel={activePanel} dismissPanel={dismissPanel} modalFinalFocus={modalFinalFocus} />
    </>
  )
})

function EditorMenus() {
  return (
    <>
      <Parts.RichTextEditorSlashMenu className={panel}>
        {({ choices, searchStatus }) => <>
          {choices.map(choice => (
            <Parts.RichTextEditorSlashItem key={choice.id} value={choice.id} label={choice.label}>{choice.label}</Parts.RichTextEditorSlashItem>
          ))}
          {searchStatus && <p className="px-2 py-1.5">{searchStatus}</p>}
        </>}
      </Parts.RichTextEditorSlashMenu>
      <Parts.RichTextEditorMentionList className={panel}>
        {({ choices, searchStatus }) => <>
          {choices.map(choice => (
            <Parts.RichTextEditorMentionOption key={choice.id} value={choice.id} label={choice.label}>
              {choice.label}
              {choice.mention?.description && <small>{choice.mention.description}</small>}
            </Parts.RichTextEditorMentionOption>
          ))}
          {searchStatus && <p className="px-2 py-1.5">{searchStatus}</p>}
        </>}
      </Parts.RichTextEditorMentionList>
      <Parts.RichTextEditorTableMenu className={panel}>
        {({ choices }) => choices.map(choice => (
          <Parts.RichTextEditorSlashItem key={choice.id} value={choice.id} label={choice.label}>{choice.label}</Parts.RichTextEditorSlashItem>
        ))}
      </Parts.RichTextEditorTableMenu>
    </>
  )
}

function EditorForms({ activePanel, dismissPanel, modalFinalFocus }: EditorPanels) {
  return (
    <>
      <Parts.RichTextEditorLinkPopover className={panel}>
        {({ link }) => (
          <form noValidate>
            <h3>{link ? "Edit link" : "Insert link"}</h3>
            <label>Link address<input name="href" inputMode="url" defaultValue={link?.href} /></label>
            <label>Display text<input name="text" /></label>
            <p data-editor-form-error role="alert" />
            <div className="kf-editor-panel-actions">
              {link && <Button className={key} data-editor-action="unlink">Remove link</Button>}
              <Button className={key} data-editor-action="cancel">Cancel</Button>
              <Button type="submit" className="kf-editor-primary">Save link</Button>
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
              <form noValidate>
                <DialogTitle>{image ? "Edit image" : "Insert image"}</DialogTitle>
                <label>Image URL<input name="src" inputMode="url" defaultValue={image?.src} /></label>
                <label className="kf-editor-file">
                  <span>Image file</span>
                  <input className="sr-only" name="file" type="file" accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={event => {
                      const label = event.currentTarget.nextElementSibling
                      if (label) label.textContent = event.currentTarget.files?.[0]?.name ?? "Choose file"
                    }}
                  />
                  <span aria-hidden="true">Choose file</span>
                </label>
                <label>Alt text<input name="alt" defaultValue={image?.alt} /></label>
                <label><input type="checkbox" name="decorative" defaultChecked={image?.alt === ""} />Decorative image</label>
                <p data-editor-form-error role="alert" />
                <div className="kf-editor-panel-actions">
                  {image && <Button className={key} data-editor-action="removeImage">Remove image</Button>}
                  <Button className={key} data-editor-action="cancel">Cancel</Button>
                  <Button type="submit" className="kf-editor-primary">{image ? "Save image" : "Insert image"}</Button>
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
            <form noValidate>
              <AlertDialogTitle>Clear draft?</AlertDialogTitle>
              <AlertDialogDescription>This replaces the current draft. You can undo the change in the editor.</AlertDialogDescription>
              <div className="kf-editor-panel-actions">
                <Button className={key} data-editor-action="cancel" autoFocus>Cancel</Button>
                <Button className="kf-editor-primary" data-editor-action="confirm-clear" data-agent-confirm="Replace or clear the current draft">Clear draft now</Button>
              </div>
            </form>
          </Parts.RichTextEditorClearDialog>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function EditorUploads() {
  return (
    <Parts.RichTextEditorUploadStatus>
      {({ uploads }) => uploads.map(upload => (
        <form key={upload.id} className="kf-editor-upload-row" data-upload-id={upload.id} data-upload-state={upload.state}>
          <input type="hidden" name="id" value={upload.id} />
          <span>{upload.name}</span>
          {upload.state === "needs-alt" && <>
            <input name="alt" aria-label="Alt text" />
            <label className="flex gap-1"><input type="checkbox" name="decorative" />Decorative image</label>
            <Button type="submit" className={key}>Upload image</Button>
          </>}
          {upload.state === "uploading" && <progress aria-label="Image upload progress" value={upload.progress} max={1} />}
          {upload.state === "error" && <><span>Upload failed</span><Button className={key} data-upload-action="retry">Retry</Button></>}
          <Button className={key} data-upload-action="remove">Remove</Button>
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
  color: var(--rich-text-editor-ink, var(--foreground));
  background: var(--rich-text-editor-surface, var(--background));
  border: 1px solid var(--border);
  border-radius: var(--rich-text-editor-radius, 12px);
  box-shadow: 0 1px 3px rgb(0 0 0 / .06);
  container: rich-text / inline-size;
  display: grid;
  inline-size: 100%;
  min-inline-size: 0;
  text-align: start;
}
[data-slot="rich-text-editor"][data-expanded] {
  position: fixed;
  z-index: 40;
  inset: max(1rem, env(safe-area-inset-top)) max(1rem, env(safe-area-inset-right)) max(1rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left));
  inline-size: auto;
  align-content: start;
  overflow: auto;
  box-shadow: 0 0 0 100vmax color-mix(in oklab, var(--foreground) 20%, transparent);
}
[data-slot="rich-text-editor"][data-invalid] { border-color: var(--destructive); }
[data-slot="rich-text-editor"][data-disabled] { opacity: .65; }
.kf-editor-header, .kf-editor-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: .375rem .75rem;
  padding: .625rem 1.125rem;
}
.kf-editor-header { grid-row: 1; border-block-end: 1px solid var(--border); }
.kf-editor-footer { border-block-start: 1px solid var(--border); }
.kf-editor-footer > div { display: flex; align-items: center; gap: .5rem; flex-wrap: wrap; }
.kf-editor-footer > div:last-child { margin-inline-start: auto; }
[data-slot="rich-text-editor-label"] { font-size: .875rem; font-weight: 600; }
[data-slot="rich-text-editor-description"], [data-slot="rich-text-editor-count"], [data-slot="rich-text-editor-status"] {
  font-size: .75rem;
  color: var(--rich-text-editor-muted-ink, var(--muted-foreground));
}
[data-slot="rich-text-editor-status"][data-save-state="saved"] { color: color-mix(in oklab, oklch(0.62 0.16 150), var(--foreground) 40%); }
[data-slot="rich-text-editor-status"][data-save-state="error"] { color: var(--destructive); }
.kf-editor-body { position: relative; min-inline-size: 0; }
[data-layout="composer"] > .kf-editor-body { grid-row: 2; }
[data-layout="composer"] > [data-slot="rich-text-editor-toolbar"] { grid-row: 3; }
[data-slot="rich-text-editor"][data-toolbar="sticky"] > [data-slot="rich-text-editor-toolbar"] {
  position: sticky; inset-block-start: 0; z-index: 2;
}
[data-slot="rich-text-editor-toolbar"],
[data-slot="rich-text-editor-floating-toolbar"] {
  display: flex;
  align-items: center;
  gap: .125rem;
  flex-wrap: wrap;
}
[data-slot="rich-text-editor-toolbar"] {
  border-block: 1px solid color-mix(in oklab, var(--border) 65%, transparent);
  background: var(--rich-text-editor-toolbar, color-mix(in oklab, var(--muted) 45%, var(--rich-text-editor-surface, var(--background))));
  padding: .25rem 1rem;
}
[data-slot="rich-text-editor-toolbar-group"] { display: inline-flex; gap: .125rem; align-items: center; }
[data-slot="rich-text-editor-separator"] { block-size: 1rem; border-inline-start: 1px solid var(--border); margin-inline: .25rem; }
.kf-editor-key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-inline-size: 2rem;
  min-block-size: 2rem;
  padding: .25rem .5rem;
  border-radius: 7px;
  color: inherit;
  font-size: .8125rem;
  line-height: 1.3;
  white-space: nowrap;
}
.kf-editor-key:hover { background: color-mix(in oklab, var(--foreground) 7%, transparent); }
.kf-editor-key[aria-pressed="true"], .kf-editor-key[data-open], .kf-editor-key[data-mixed] {
  background: var(--background);
  box-shadow: 0 0 0 1px var(--border), 0 1px 2px rgb(0 0 0 / .08);
}
.kf-editor-key[data-mixed] { text-decoration: underline dotted; }
.kf-editor-key:focus-visible, .kf-editor-primary:focus-visible, .kf-editor-panel :is(input, button):focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}
.kf-editor-key:disabled { opacity: .5; }
.kf-editor-key[data-command="bold"], .kf-editor-bold { font-weight: 650; }
.kf-editor-key[data-command="italic"], .kf-editor-italic { font-style: italic; }
.kf-editor-key[data-command="underline"] { text-decoration: underline; }
.kf-editor-text {
  min-block-size: var(--rich-text-editor-min-height, 12rem);
  padding: 1.125rem;
  overflow-wrap: anywhere;
  font-size: .9375rem;
  line-height: 1.65;
}
[data-layout="document"] .kf-editor-text {
  max-inline-size: calc(var(--rich-text-editor-measure, 64ch) + 2.25rem);
  margin-inline: auto;
}
[data-slot="rich-text-editor-editable"] { outline: none; white-space: pre-wrap; }
[data-slot="rich-text-editor-editable"]:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 4px;
  border-radius: 3px;
}
:is([data-autoplaying], [data-editor-playing]) [data-slot="rich-text-editor-editable"]:focus-visible { outline: none; }
.kf-editor-text ::selection { background: var(--rich-text-editor-selection, var(--accent)); }
.kf-editor-text :is(p, blockquote, ul, ol, pre, figure, hr, [data-slot="rich-text-editor-table-scroll"]) { margin-block: 0 .8em; }
.kf-editor-text :is(p, ul, ol, blockquote, pre, figure, hr):last-child { margin-block-end: 0; }
.kf-editor-text :is(h1, h2, h3, h4, h5, h6) { margin-block: .8em .35em; font-weight: 650; line-height: 1.2; letter-spacing: -.025em; }
.kf-editor-text h1 { font-size: clamp(1.625rem, 6cqi, 2.15rem); }
.kf-editor-text h2 { font-size: 1.375rem; }
.kf-editor-text h3 { font-size: 1.125rem; }
.kf-editor-text :is(h4, h5, h6) { font-size: 1rem; }
.kf-editor-text ol { list-style: decimal; padding-inline-start: 1.4em; }
.kf-editor-text ul { list-style: disc; padding-inline-start: 1.4em; }
.kf-editor-text li p { margin-block-end: .2em; }
.kf-editor-text li[data-slot="rich-text-editor-task-item"] { list-style: none; }
.kf-editor-text input[type="checkbox"] { margin-inline-end: .5rem; accent-color: var(--primary); }
.kf-editor-text blockquote { border-inline-start: 2px solid var(--border); padding-inline-start: .875rem; }
.kf-editor-text a { text-decoration: underline; text-underline-offset: .16em; }
.kf-editor-text pre { padding: .75rem; border-radius: 8px; background: var(--muted); overflow: auto; white-space: pre; }
.kf-editor-text code { font-size: .9em; }
.kf-editor-text :not(pre) > code { background: var(--muted); border-radius: .25em; padding: .08em .3em; }
.kf-editor-text img { max-inline-size: 100%; block-size: auto; border-radius: 8px; }
.kf-editor-text [data-slot="rich-text-editor-mention"] { background: var(--accent); border-radius: .3em; padding-inline: .22em; }
.kf-editor-text :is(.tableWrapper, [data-slot="rich-text-editor-table-scroll"]) { overflow-x: auto; }
.kf-editor-text table { border-collapse: collapse; min-inline-size: max(100%, 25rem); }
.kf-editor-text :is(td, th) { border: 1px solid var(--border); padding: .4rem .65rem; min-inline-size: 6rem; vertical-align: top; }
.kf-editor-text th { background: var(--muted); text-align: start; font-weight: 600; }
.kf-editor-text .selectedCell, .kf-editor-text .ProseMirror-selectednode { outline: 2px solid var(--ring); outline-offset: -2px; }
[data-slot="rich-text-editor-placeholder"] {
  position: absolute;
  inset-block-start: 1.125rem;
  inset-inline-start: 1.125rem;
  pointer-events: none;
  color: var(--rich-text-editor-muted-ink, var(--muted-foreground));
  font-size: .9375rem;
  line-height: 1.65;
}
.kf-editor-panel {
  z-index: 45;
  color: var(--popover-foreground);
  background: var(--popover);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: 0 12px 32px -8px rgb(0 0 0 / .22), 0 2px 5px rgb(0 0 0 / .07);
  max-inline-size: min(var(--available-width, 100vw), calc(100vw - 1.25rem), 23rem);
  max-block-size: min(var(--available-height, 19rem), 19rem);
  overflow: auto;
  padding: .3rem;
}
.kf-editor-panel:focus-visible { outline: 2px solid var(--ring); outline-offset: 1px; }
.kf-editor-panel[data-slot="rich-text-editor-floating-toolbar"] { overflow: visible; padding: .2rem; }
.kf-editor-panel :is([role="option"], [role="menuitem"]) {
  display: grid;
  cursor: default;
  min-inline-size: 10rem;
  min-block-size: 2rem;
  align-content: center;
  padding: .375rem .625rem;
  border-radius: 7px;
  font-size: .8125rem;
  line-height: 1.3;
}
.kf-editor-panel [data-highlighted] { background: var(--accent); }
:is(.kf-editor-panel, .kf-editor-modal) input:not([type="checkbox"], [type="file"]) {
  display: block;
  inline-size: 100%;
  min-block-size: 2.25rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: .25rem .5rem;
  color: var(--foreground);
  background: var(--background);
}
:is(.kf-editor-panel, .kf-editor-modal) form { display: grid; gap: .65rem; padding: .55rem; min-inline-size: min(17rem, 73vw); }
:is(.kf-editor-panel, .kf-editor-modal) label { display: grid; gap: .25rem; font-size: .8125rem; }
:is(.kf-editor-panel, .kf-editor-modal) label:has(input[type="checkbox"]) { display: flex; }
.kf-editor-panel h3 { font-size: .9375rem; font-weight: 650; margin: 0; }
.kf-editor-panel :is(p, small) { font-size: .75rem; color: var(--muted-foreground); }
:is(.kf-editor-panel, .kf-editor-modal) [data-editor-form-error]:empty { display: none; }
.kf-editor-panel-actions { display: flex; justify-content: end; gap: .375rem; flex-wrap: wrap; }
[data-slot="rich-text-editor"] .kf-editor-modal { z-index: 50; }
:is(.kf-editor-text, .kf-editor-modal, .kf-editor-upload-row) input[type="checkbox"] {
  appearance: none;
  inline-size: 1rem;
  block-size: 1rem;
  vertical-align: text-bottom;
  border: 1px solid var(--border);
  border-radius: .25rem;
  background: var(--background);
}
:is(.kf-editor-text, .kf-editor-modal, .kf-editor-upload-row) input[type="checkbox"]:checked {
  background: var(--primary);
  border-color: var(--primary);
}
:is(.kf-editor-text, .kf-editor-modal, .kf-editor-upload-row) input[type="checkbox"]:checked::after {
  display: block;
  content: "";
  inline-size: .55rem;
  block-size: .3rem;
  margin: .15rem auto;
  border: solid var(--primary-foreground);
  border-width: 0 0 2px 2px;
  rotate: -45deg;
}
.kf-editor-file { cursor: pointer; }
.kf-editor-file > span:last-child {
  justify-self: start;
  border: 1px solid var(--border);
  border-radius: 7px;
  padding: .35rem .65rem;
}
.kf-editor-file:hover > span:last-child { background: var(--accent); }
.kf-editor-file:focus-within > span:last-child { outline: 2px solid var(--ring); outline-offset: 2px; }
.kf-editor-primary {
  min-block-size: 2rem;
  border-radius: 8px;
  padding-inline: .7rem;
  background: var(--primary);
  color: var(--primary-foreground);
  box-shadow: inset 0 1px 0 rgb(255 255 255 / .15), 0 1px 2px rgb(0 0 0 / .25);
  font-size: .8125rem;
  font-weight: 500;
}
.kf-editor-primary:hover { background: color-mix(in oklab, var(--primary) 90%, var(--primary-foreground)); }
.kf-editor-upload-row {
  display: flex;
  flex-wrap: wrap;
  gap: .4rem .65rem;
  align-items: center;
  border-block-start: 1px solid var(--border);
  padding: .5rem 1.125rem;
  font-size: .8125rem;
}
.kf-editor-upload-row input:not([type="checkbox"]) { min-inline-size: 0; border: 1px solid var(--border); border-radius: 6px; padding: .25rem .4rem; }
@container rich-text (max-width: 28rem) {
  .kf-editor-header, .kf-editor-footer { padding-inline: .75rem; }
  .kf-editor-text { padding-inline: .875rem; }
  [data-slot="rich-text-editor-placeholder"] { inset-inline-start: .875rem; }
  [data-slot="rich-text-editor-toolbar"] { padding-inline: .5rem; }
  [data-slot="rich-text-editor-toolbar"] .kf-editor-key { min-inline-size: 2.5rem; min-block-size: 2.75rem; }
  .kf-editor-footer { gap: .375rem; }
  .kf-editor-footer > div:last-child { margin-inline-start: 0; }
}
@media (pointer: coarse) {
  .kf-editor-key, .kf-editor-primary, .kf-editor-panel :is([role="option"], [role="menuitem"]) { min-block-size: 2.75rem; }
}
@media (forced-colors: active) {
  .kf-editor-key[aria-pressed="true"], .kf-editor-panel [data-highlighted] { outline: 1px solid Highlight; }
}
`
