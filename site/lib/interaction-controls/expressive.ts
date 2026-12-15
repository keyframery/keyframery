import type { InteractionControls } from "./types"

export const expressive = {
  "elastic-feedback": {
    rating: { type: "select", label: "Initial rating", options: ["Awful", "Poor", "Okay", "Good", "Great"], default: "Okay", attr: "data-kf-feedback-rating" },
    priority: { type: "select", label: "Initial priority", options: ["Low", "Normal", "High"], default: "Low", attr: "data-kf-feedback-priority" },
    sendOnRelease: { type: "switch", label: "Send on release", default: true, attr: "data-kf-feedback-release" },
    fruitSize: { type: "slider", label: "Fruit size", min: 60, max: 100, step: 5, unit: "%", default: 100, attr: "data-kf-feedback-size" },
    corners: { type: "slider", label: "Button radius", min: 0, max: 22, unit: "px", default: 13, css: "--kf-feedback-radius", suffix: "px" },
    accent: { type: "color", label: "Button colour", default: "", css: "--kf-feedback-accent" },
  },
  "variable-wave": {
    word: { type: "text", label: "Initial word", default: "Boing", attr: "data-kf-wave-word" },
    direction: { type: "select", label: "Wave direction", options: ["Forward", "Reverse", "Center out"], default: "Forward", attr: "data-kf-wave-direction" },
    stagger: { type: "slider", label: "Letter delay", min: 0, max: 200, step: 4, unit: "ms", default: 88, attr: "data-kf-wave-delay" },
    lift: { type: "slider", label: "Lift", min: 20, max: 130, step: 5, unit: "%", default: 100, attr: "data-kf-wave-lift" },
    ink: { type: "color", label: "Ink", default: "", css: "--kf-wave-ink" },
    paper: { type: "color", label: "Background", default: "", css: "--kf-wave-paper" },
  },
  "shortcut-stage": {
    shortcut: { type: "select", label: "Shortcut", options: ["Shift + /", "Cmd + K", "Ctrl + K"], default: "Shift + /", attr: "data-kf-shortcut-keys" },
    scope: { type: "select", label: "Search in", options: ["All docs", "Components", "Guides"], default: "All docs", attr: "data-kf-shortcut-scope" },
    startOpen: { type: "switch", label: "Start open", default: false, attr: "data-kf-shortcut-open" },
    size: { type: "slider", label: "Key size", min: 84, max: 164, step: 4, unit: "px", default: 140, css: "--kf-shortcut-size", suffix: "px" },
    depth: { type: "slider", label: "Key depth", min: 5, max: 20, step: 0.2, unit: "%", default: 13.8, css: "--kf-shortcut-depth" },
    accent: { type: "color", label: "Action key", default: "", css: "--kf-shortcut-accent" },
  },
  "signal-square": {
    url: { type: "text", label: "Initial URL", default: "https://keyframery.com/", attr: "data-kf-signal-url" },
    shape: { type: "select", label: "Module shape", options: ["Soft", "Square", "Round"], default: "Soft", attr: "data-kf-signal-shape" },
    ink: { type: "select", label: "Code colour", options: ["Navy", "Black", "Forest", "Plum"], default: "Navy", attr: "data-kf-signal-ink" },
    margin: { type: "slider", label: "Quiet zone", min: 4, max: 8, unit: " cells", default: 4, attr: "data-kf-signal-margin" },
    size: { type: "slider", label: "Code size", min: 180, max: 276, step: 4, unit: "px", default: 252, css: "--kf-signal-size", suffix: "px" },
    backdrop: { type: "color", label: "Backdrop", default: "", css: "--kf-signal-backdrop" },
  },
} as const satisfies Record<string, InteractionControls>
