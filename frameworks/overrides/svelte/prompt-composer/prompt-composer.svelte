<script module lang="ts">
export type PromptComposerProps = Omit<HTMLAttributes<HTMLDivElement>, "onSubmit" | "defaultValue" | "children"> & SpeedProps & {
    value?: string
    defaultValue?: string
    /** `"ready"`, `"submitted"` (spinner), `"streaming"` (Send becomes Stop) or `"error"`. */
    status?: PromptComposerStatus
    placeholder?: string
    /** `"enter"`: Enter sends, Shift+Enter adds a line. `"mod+enter"`: Enter adds a line. Cmd/Ctrl+Enter always sends. */
    submitOn?: PromptComposerSubmitOn
    /** Shows a model picker in the toolbar. */
    models?: PromptComposerModel[]
    model?: string
    defaultModel?: string
    /** What @ suggests. */
    mentions?: PromptComposerItem[]
    /** What / suggests at the start of the message. */
    commands?: PromptComposerItem[]
    /** Which files can be attached, like `"image/*,.pdf"`. Pass `false` for no attachments. */
    accept?: string | false
    /** The most files at once. */
    maxFiles?: number
    /** Uploads a file as soon as it is attached; the card shows its progress, and Send waits for it. */
    upload?: (file: File, context: PromptComposerUploadContext) => Promise<void>
    /** The most lines before the text scrolls. */
    maxRows?: number
    /** The longest message. */
    maxLength?: number
    /** The count beside Send: characters, an estimate of tokens, or nothing. */
    counter?: "characters" | "tokens" | "none"
    /** Shown in the toolbar while `status` is "error" (or use the `error` slot). */
    errorMessage?: string
    disabled?: boolean
    /** Reaches the trigger menu, to open @ or / from a button. */
    menuController?: TriggerMenuController
    /** Stop was pressed while a reply was on its way (`onStop`). Without it Stop is disabled. */
    onStop?: () => void
    /** The composer's accessible name (`aria-label`). */
    /** Attaches to the textarea for focus or other imperative work. */
    inputRef?: (element: HTMLTextAreaElement | null) => void
    onSubmit?: (message: PromptComposerSubmit) => void
    onValueChange?: (value: string) => void
    onModelChange?: (model: string) => void
    actions?: Snippet
    error?: Snippet
}
</script>

<script lang="ts">
import { onDestroy, untrack, type Snippet } from "svelte"
import type { HTMLAttributes } from "svelte/elements"
import { createFileInputController, FileInput, FileInputTrigger as FileInputTriggerPart, formatFileSize } from "@ui-sdk/svelte/file-input"

import type { PromptComposerStatus, PromptComposerSubmitOn } from "$lib/components/keyframery/core/prompt-composer-core"
import {
  Attachment,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentProgress,
  AttachmentRemove,
  AttachmentTitle,
} from "$lib/components/keyframery/attachment"
import { Button } from "$lib/components/keyframery/button"
import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "$lib/components/keyframery/tooltip"
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuList,
  TriggerMenuStatus,
  type TriggerDefinition,
  type TriggerMenuController,
  type TriggerMenuData,
} from "$lib/components/keyframery/trigger-menu"
import { type SpeedProps, useSpeed, withSpeedStyle } from "$lib/keyframery"
import { cn } from "$lib/utils"
import { boxLook, dropLook, fieldLook, fileTriggerMotion, ghostIcon, modelTrigger, sendLook } from "./parts"
import PromptComposerAttachments from "./prompt-composer-attachments.svelte"
import PromptComposerCount from "./prompt-composer-count.svelte"
import PromptComposerDrop from "./prompt-composer-drop.svelte"
import PromptComposerDropzone from "./prompt-composer-dropzone.svelte"
import PromptComposerInput from "./prompt-composer-input.svelte"
import PromptComposerMenuRows from "./prompt-composer-menu-rows.svelte"
import PromptComposerRoot from "./prompt-composer-root.svelte"
import PromptComposerSend from "./prompt-composer-send.svelte"
import PromptComposerToolbar from "./prompt-composer-toolbar.svelte"
import type { PromptComposerItem, PromptComposerModel, PromptComposerSubmit, PromptComposerUploadContext } from "./types"

let {
  speed, value, defaultValue = "", status = "ready", placeholder = "Write a message…", submitOn = "enter",
  models, model, defaultModel, mentions, commands, accept, maxFiles, upload, maxRows = 8, maxLength,
  counter = "characters", errorMessage = "Something went wrong. Send it again.", disabled = false,
  menuController, onStop, onSubmit, onValueChange, onModelChange, actions, inputRef, error: errorContent,
  "aria-label": ariaLabel = "Message composer", class: className, style, ...rest
}: PromptComposerProps = $props()
const readSpeed = useSpeed(() => speed)
let ownText = $state(untrack(() => defaultValue))
let ownModel = $state(untrack(() => defaultModel ?? models?.[0]?.value ?? ""))
const text = $derived(value ?? ownText)
const chosenModel = $derived(model ?? ownModel)
function setText(next: string) {
  if (value === undefined) ownText = next
  onValueChange?.(next)
}
function setModel(next: string) {
  if (model === undefined) ownModel = next
  onModelChange?.(next)
}

type FileMeta = { id: string; status: "uploading" | "error" | "done"; progress: number; url?: string; error?: string; abort?: AbortController }

let nextId = 0
const ids = new WeakMap<File, string>()
const idOf = (file: File) => {
  let id = ids.get(file)
  if (!id) ids.set(file, (id = `kf-file-${++nextId}`))
  return id
}

let files = $state.raw<File[]>([])
let meta = $state.raw<Record<string, FileMeta>>({})
const fileInput = createFileInputController()

/* Free the previews when the composer goes. */
onDestroy(() => {
  for (const m of Object.values(meta)) {
    m.abort?.abort()
    if (m.url) URL.revokeObjectURL(m.url)
  }
})

const patch = (id: string, change: Partial<FileMeta>) => {
  if (meta[id]) meta = { ...meta, [id]: { ...meta[id], ...change } }
}

/* New files get an id, a preview if they are pictures, and an upload if there is one. */
function onFilesChange(next: File[]) {
  const added = next.filter((file) => !meta[idOf(file)])
  files = next
  if (!added.length) return
  for (const file of added) {
    const id = idOf(file)
    const abort = upload ? new AbortController() : undefined
    const entry: FileMeta = {
      id,
      status: upload ? "uploading" : "done",
      progress: 0,
      url: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
      abort,
    }
    meta = { ...meta, [id]: entry }
    if (upload && abort) {
      Promise.resolve()
        .then(() => upload(file, { signal: abort.signal, onProgress: (p) => patch(id, { progress: Math.max(0, Math.min(100, p)) }) }))
        .then(() => patch(id, { status: "done", progress: 100 }))
        .catch((error: unknown) => {
          if (abort.signal.aborted) return
          patch(id, { status: "error", error: error instanceof Error ? error.message : "Upload failed" })
        })
    }
  }
}

/* After its card has left: drop the file and its preview. */
function removeFile(id: string | undefined) {
  const file = files.find((f) => idOf(f) === id)
  if (!file) return
  const m = meta[idOf(file)]
  m?.abort?.abort()
  if (m?.url) URL.revokeObjectURL(m.url)
  const { [idOf(file)]: _gone, ...rest } = meta
  meta = rest
  fileInput.removeFile(file)
}

const trimmed = $derived(text.trim())
const uploading = $derived(files.some((f) => meta[idOf(f)]?.status === "uploading"))
const failed = $derived(files.some((f) => meta[idOf(f)]?.status === "error"))
const over = $derived(maxLength !== undefined && text.length > maxLength)
const empty = $derived((!trimmed && files.length === 0) || uploading || failed || over)
const busy = $derived(status === "submitted" || status === "streaming")

function send() {
  if (disabled || empty || busy) return
  onSubmit?.({ text: trimmed, attachments: files, ...(models?.length ? { model: chosenModel } : null) })
  setText("")
  for (const f of files) {
    const m = meta[idOf(f)]
    if (m?.url) URL.revokeObjectURL(m.url)
  }
  meta = {}
  fileInput.clear()
}
const stop = () => onStop?.()

/* Grouped trigger data for UI SDK, from the flat items given as props. */
function toData(items: PromptComposerItem[]): TriggerMenuData<string> {
  const plain = (item: PromptComposerItem) => ({ value: item.value, label: item.label, keywords: item.keywords })
  if (!items.some((item) => item.group)) return items.map(plain)
  const groups: { type: "group"; label: string; items: ReturnType<typeof plain>[] }[] = []
  for (const item of items) {
    const label = item.group ?? ""
    let group = groups.find((g) => g.label === label)
    if (!group) groups.push((group = { type: "group", label, items: [] }))
    group.items.push(plain(item))
  }
  return groups as TriggerMenuData<string>
}

/* The suggestions, and how to find a row's icon and detail again. */
const triggers = $derived.by(() => {
  const list: TriggerDefinition<string>[] = []
  if (mentions?.length) list.push({ char: "@", spaces: 1, items: toData(mentions) })
  if (commands?.length) list.push({ char: "/", boundary: "start", items: toData(commands) })
  return list
})
const lookup = (trigger: string | null | undefined) => (v: string) => (trigger === "/" ? commands : mentions)?.find((item) => item.value === v)

const count = $derived.by(() => {
  const length = text.length
  if (counter === "tokens") {
    const tokens = Math.ceil(length / 4)
    return `≈ ${tokens.toLocaleString()} ${tokens === 1 ? "token" : "tokens"}`
  }
  return maxLength !== undefined ? `${length.toLocaleString()} / ${maxLength.toLocaleString()}` : length.toLocaleString()
})
const near = $derived(maxLength !== undefined && text.length >= maxLength * 0.9)

const sendLabel = $derived((busy ? "Stop" : "Send"))
const canPress = $derived((busy ? Boolean(onStop) && !disabled : !empty && !disabled))
const modelItems = $derived(models?.map((m) => ({ value: m.value, label: m.label })))
</script>

<FileInput
  multiple accept={accept || undefined} {maxFiles} value={files}
  disabled={disabled || accept === false} controller={fileInput}
  {...rest}
  class={cn("@container/prompt-composer w-full min-w-0", className)}
  style={withSpeedStyle(`--prompt-composer-rows: ${maxRows};${style ?? ""}`, readSpeed())}
  onValueChange={(next) => onFilesChange([...next])}
>
  <TriggerMenu {triggers} controller={menuController}>
    <PromptComposerRoot aria-label={ariaLabel} {status} {submitOn} {empty} {disabled} class="w-full" onSubmit={send} onStop={stop}>
      <PromptComposerDropzone class={boxLook}>
        <PromptComposerAttachments>
          <AttachmentGroup aria-label="Attached files" class="pb-1.5">
            {#each files as file (idOf(file))}
              {@const item = meta[idOf(file)]}
              <Attachment value={idOf(file)} size="sm" status={item?.status ?? "done"} progress={item?.progress ?? 0} class="max-w-60" onRemove={removeFile}>
                <AttachmentMedia variant={item?.url ? "image" : "icon"}>
                  {#if item?.url}<img src={item.url} alt="" />
                  {:else}
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M9.25 1.75h-4.5a1.5 1.5 0 0 0-1.5 1.5v9.5a1.5 1.5 0 0 0 1.5 1.5h6.5a1.5 1.5 0 0 0 1.5-1.5v-7.5ZM9.25 1.75v4h4" />
                    </svg>
                  {/if}
                </AttachmentMedia>
                <AttachmentContent>
                  <AttachmentTitle>{file.name}</AttachmentTitle>
                  <AttachmentDescription>{item?.status === "uploading" ? `Uploading · ${Math.round(item.progress)}%` : item?.status === "error" ? item.error ?? "Upload failed" : formatFileSize(file.size)}</AttachmentDescription>
                </AttachmentContent>
                <AttachmentProgress />
                <AttachmentActions><AttachmentRemove aria-label={`Remove ${file.name}`} /></AttachmentActions>
              </Attachment>
            {/each}
          </AttachmentGroup>
        </PromptComposerAttachments>

        <PromptComposerInput aria-label="Message" {placeholder} value={text} {disabled} rows={1} class={fieldLook} onValueChange={setText}
          {@attach (element: Element) => {
            inputRef?.(element as HTMLTextAreaElement)
            return () => inputRef?.(null)
          }} />

        <PromptComposerToolbar class="flex min-w-0 items-center gap-1">
          {#if accept !== false}
            <Tooltip>
              <TooltipTrigger aria-label="Attach files">
                {#snippet render({ props })}
                  <FileInputTriggerPart {...props} class={cn(fileTriggerMotion, props.class as string)}>
                    {#snippet render({ props })}
                      <Button {...props} variant="ghost" size="icon" class={cn(props.class as string, ghostIcon)}>
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="m13.25 7.4-5.1 5.1a3.18 3.18 0 0 1-4.5-4.5l5.43-5.43a2.12 2.12 0 0 1 3 3l-5.42 5.42a1.06 1.06 0 0 1-1.5-1.5l4.84-4.84" />
                        </svg>
                      </Button>
                    {/snippet}
                  </FileInputTriggerPart>
                {/snippet}
              </TooltipTrigger>
              <TooltipContent>Attach files</TooltipContent>
            </Tooltip>
          {/if}
          {#if models?.length}
            <Select value={chosenModel} items={modelItems} {disabled} onValueChange={(next) => { if (next !== null) setModel(next) }}>
              <SelectTrigger aria-label="Model" class={modelTrigger}><SelectValue /></SelectTrigger>
              <SelectContent class="w-64">
                {#each models as item (item.value)}
                  <SelectItem value={item.value} label={item.label} class="items-start py-2">
                    <span class="flex min-w-0 flex-1 flex-col gap-1">
                      <SelectItemText class="flex-none">{item.label}</SelectItemText>
                      {#if item.description}<span class="text-[12px] leading-4 text-muted-foreground">{item.description}</span>{/if}
                    </span>
                    <SelectItemIndicator class="mt-px" />
                  </SelectItem>
                {/each}
              </SelectContent>
            </Select>
          {/if}
          {@render actions?.()}

          <span class="ms-auto flex min-w-0 items-center gap-2.5 ps-2">
            {#if status === "error"}
              <span role="alert" class="truncate text-[12px] text-destructive">
                {#if errorContent}{@render errorContent()}{:else}{errorMessage}{/if}
              </span>
            {:else if counter !== "none"}
              <PromptComposerCount {near} {over} aria-hidden={text.length === 0 || undefined}
                class={cn("truncate text-[12px] text-muted-foreground/80 tabular-nums @max-[24rem]/prompt-composer:hidden", text.length === 0 && "opacity-0", "data-near:text-foreground data-over:text-destructive")}>
                {count}
              </PromptComposerCount>
            {/if}
            <Tooltip shortcut={busy ? undefined : submitOn === "enter" ? "enter" : "mod+enter"}>
              <TooltipTrigger>
                {#snippet render({ props })}
                  <PromptComposerSend
                    {...props}
                    class={cn(props.class as string, sendLook)} aria-label={sendLabel} data-composer-part="send" disabled={!canPress} focusableWhenDisabled
                    onclick={(event) => {
                      if (busy) stop()
                      else send()
                      if (typeof props.onclick === "function") props.onclick(event)
                    }}
                  />
                {/snippet}
              </TooltipTrigger>
              <TooltipContent>{busy ? "Stop the reply" : "Send"}{#if !busy}<TooltipShortcut />{/if}</TooltipContent>
            </Tooltip>
          </span>
        </PromptComposerToolbar>

        <PromptComposerDrop class={dropLook}>
          <span class="flex items-center gap-2 text-[13px] font-medium text-foreground [&_svg]:size-4 [&_svg]:text-muted-foreground">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M8 10.25V2.75M4.75 6 8 2.75 11.25 6M2.75 10.5v1.25c0 .83.67 1.5 1.5 1.5h7.5c.83 0 1.5-.67 1.5-1.5V10.5" />
            </svg>Drop files to attach
          </span>
        </PromptComposerDrop>
      </PromptComposerDropzone>
    </PromptComposerRoot>
    <TriggerMenuContent class="w-72">
      <TriggerMenuEmpty>Nothing matches</TriggerMenuEmpty>
      <TriggerMenuList>
        {#snippet children(state)}<PromptComposerMenuRows items={state.items} lookup={lookup(state.trigger)} />{/snippet}
      </TriggerMenuList>
    </TriggerMenuContent>
    <TriggerMenuStatus />
  </TriggerMenu>
</FileInput>
