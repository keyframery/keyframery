import type { Component } from "svelte"

/** Something @ or / suggests: a person, an order, a file, a command. */
export type PromptComposerItem = {
  value: string
  /** What the menu shows and what is inserted after the trigger. */
  label: string
  /** A short detail at the end of the row. */
  description?: string
  /** A component drawn at the start of the row. */
  icon?: Component
  /** Rows with the same group are listed under it. */
  group?: string
  keywords?: string[]
}

export type PromptComposerModel = {
  value: string
  label: string
  description?: string
}

export type PromptComposerSubmit = {
  /** The message, trimmed. */
  text: string
  /** The files attached to it. */
  attachments: File[]
  /** The chosen model, when there is a model picker. */
  model?: string
}

export type PromptComposerUploadContext = { onProgress: (percent: number) => void; signal: AbortSignal }
