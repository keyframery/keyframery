import type { InteractionControls } from "./types"

export const spatial = {
  "prism-picker": {
    artwork: { type: "select", label: "Artwork", options: ["Spectrum", "Coast", "Orchid", "Graphite"], default: "Spectrum", attr: "data-kf-prism-artwork" },
    copyFormat: { type: "select", label: "Copy as", options: ["CSS", "CSS variables", "JSON"], default: "CSS", attr: "data-kf-prism-copy" },
    sampleArea: { type: "select", label: "Sample area", options: ["1 × 1", "3 × 3", "5 × 5", "9 × 9"], default: "1 × 1", attr: "data-kf-prism-sample" },
    lensZoom: { type: "slider", label: "Lens zoom", min: 0.5, max: 3, step: 0.25, default: 1, unit: "×", attr: "data-kf-prism-zoom" },
    lensSize: { type: "slider", label: "Lens size", min: 0.8, max: 1.2, step: 0.05, default: 1, unit: "×", css: "--kf-prism-size" },
    lensRim: { type: "color", label: "Lens rim", default: "", css: "--kf-prism-rim" },
  },
  "walk-filter": {
    minutes: { type: "slider", label: "Initial walk", min: 3, max: 15, default: 9, unit: " min", attr: "data-kf-walk-minutes" },
    pinAction: { type: "select", label: "Pin action", options: ["Extend walk", "Exact time"], default: "Extend walk", attr: "data-kf-walk-action" },
    labels: { type: "select", label: "Café names", options: ["Reachable", "All", "On focus"], default: "Reachable", attr: "data-kf-walk-labels" },
    mapDetail: { type: "select", label: "Map detail", options: ["Full", "Streets", "Monochrome"], default: "Full", attr: "data-kf-walk-map" },
    routeWidth: { type: "slider", label: "Route width", min: 2, max: 7, step: 0.5, default: 4.5, unit: "px", css: "--kf-walk-width", suffix: "px" },
    routeColor: { type: "color", label: "Route colour", default: "", css: "--kf-walk-route" },
  },
  "gravity-bag": {
    capacity: { type: "slider", label: "Bag capacity", min: 1, max: 3, default: 3, attr: "data-kf-bag-capacity" },
    repeats: { type: "switch", label: "Allow repeats", default: true, attr: "data-kf-bag-repeats" },
    currency: { type: "select", label: "Currency", options: ["USD", "EUR", "GBP", "INR"], default: "USD", attr: "data-kf-bag-currency" },
    bagHue: { type: "slider", label: "Bag hue", min: -180, max: 180, step: 5, unit: "°", default: 0, css: "--kf-bag-hue", suffix: "deg" },
    impact: { type: "slider", label: "Landing force", min: 0, max: 1.6, step: 0.1, unit: "×", default: 1, css: "--kf-bag-impact" },
    surface: { type: "color", label: "Backdrop tint", default: "", css: "--kf-bag-surface" },
  },
  "sound-field": {
    mix: { type: "select", label: "Starting mix", options: ["Balanced", "Rainfall", "Coast", "Campfire"], default: "Balanced", attr: "data-kf-sound-mix" },
    volume: { type: "select", label: "Output level", options: ["Quiet", "Normal", "Full"], default: "Normal", attr: "data-kf-sound-volume" },
    density: { type: "select", label: "Line density", options: ["Fine", "Regular", "Dense"], default: "Regular", attr: "data-kf-sound-density" },
    fieldHue: { type: "slider", label: "Field hue", min: -180, max: 180, step: 5, unit: "°", default: 0, css: "--kf-sound-hue", suffix: "deg" },
    orbSize: { type: "slider", label: "Orb size", min: 0.85, max: 1.2, step: 0.05, unit: "×", default: 1, css: "--kf-sound-size" },
    playColor: { type: "color", label: "Play colour", default: "", css: "--kf-sound-play" },
  },
} as const satisfies Record<string, InteractionControls>
