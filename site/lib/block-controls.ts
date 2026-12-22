import type { Block } from "./blocks"
import type { InteractionControls } from "./interaction-controls/types"

const locale = { type: "select", label: "Language", options: ["en", "es", "ar"], labels: { en: "English", es: "Español", ar: "العربية" }, default: "en", attr: "lang" } as const
const color = (label: string, css: `--${string}`) =>
  ({ type: "color", label, default: "", css }) as const
const corners = (defaultRadius: number, css: `--${string}`) =>
  ({ type: "slider", label: "Corners", min: 0, max: 36, default: defaultRadius, unit: "px", css, suffix: "px" }) as const

// The first is the block's own colour. The rest are named after their stock, as printers do.
const looks = { signal: "Signal", cotton: "Cotton", night: "Night", cobalt: "Cobalt", citron: "Citron", forest: "Forest", blush: "Blush", blackout: "Blackout" }

export const blockControls: Record<Block["slug"], InteractionControls> = {
  waitlist: {
    locale,
    look: { type: "select", label: "Colors", options: Object.keys(looks), labels: looks, default: "signal", attr: "data-kf-look" },
    paper: color("Paper", "--waitlist-paper"), ink: color("Ink", "--waitlist-ink"), foil: color("Foil", "--waitlist-foil"),
    radius: corners(16, "--waitlist-corners"),
    grain: { type: "slider", label: "Paper grain", min: 0, max: 1.6, step: 0.1, default: 1, css: "--waitlist-grain" },
  },
}
