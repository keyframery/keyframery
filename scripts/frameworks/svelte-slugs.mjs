/** Svelte's installable components, grouped by their porting method. */
export const sveltePilotSlugs = [
  "accordion",
  "badge",
  "checkbox",
  "dialog",
  "menu",
  "popover",
  "segmented-control",
  "select",
  "slider",
  "stepper",
  "switch",
  "tabs",
]

export const svelteGeneratedSlugs = [
  "alert-dialog", "autocomplete", "avatar", "button", "carousel", "collapsible", "color-picker",
  "combobox", "command", "drawer", "field", "file-input", "hover-card", "image-cropper",
  "input", "label", "meter", "navigation-menu", "number-input", "otp-input", "password-input",
  "progress", "radio", "rating", "resizable", "scroll-area", "separator", "textarea",
  "timeline", "toast", "toggle", "tooltip", "trigger-menu",
]

export const svelteHandSlugs = [
  "calendar", "context-menu", "date-input", "date-picker", "listbox", "menubar", "motion-style",
  "pagination", "preferences", "time-input", "token-input", "toolbar", "tree", "waterfall",
]

export const svelteCoreSlugs = [
  "agent-pointer", "alert", "approval", "aspect-ratio", "attachment", "breadcrumb", "bubble",
  "button-group", "card", "chart", "code-block", "data-table", "description-list", "diff-viewer",
  "direction", "empty", "filter", "form", "input-group", "item", "kbd", "markdown", "marker",
  "message-scroller", "message", "native-select", "prompt-composer", "questionnaire", "reasoning",
  "sidebar", "skeleton", "sparkline", "spinner", "stat", "table", "tool-call", "trace",
  "event-calendar",
  "kanban",
  "rich-text-editor",
]

export const svelteSlugs = [...sveltePilotSlugs, ...svelteGeneratedSlugs, ...svelteHandSlugs, ...svelteCoreSlugs].sort()
