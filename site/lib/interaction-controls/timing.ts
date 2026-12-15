import { locations } from "@/interactions/daylight-dial/cities"
import type { InteractionControls } from "./types"

const openingCities = Object.values(locations).flatMap(region => region.map(city => city[1]))
  .sort((a, b) => a.localeCompare(b, "en"))

export const timing = {
  "orbit-copy": {
    url: { type: "text", label: "Link URL", default: "https://keyframery.com", attr: "data-kf-orbit-url" },
    title: { type: "text", label: "Link title", default: "Keyframery", attr: "data-kf-orbit-title" },
    format: { type: "select", label: "Default format", options: ["Link", "Title", "Markdown", "HTML"], default: "Link", attr: "data-kf-orbit-format" },
    hover: { type: "switch", label: "Open on hover", default: true, attr: "data-kf-orbit-hover" },
    radius: { type: "slider", label: "Button corners", min: 4, max: 32, default: 32, unit: "px", css: "--kf-orbit-radius", suffix: "px" },
    color: { type: "color", label: "Button colour", default: "", css: "--kf-orbit-color" },
  },
  "ribbon-gallery": {
    photo: {
      type: "select", label: "Opening photo", default: "Milford Lake", attr: "data-kf-ribbon-photo",
      options: ["Milford Lake", "Cloud Shadows", "Jebel Kissu", "Whitefish Lake", "Yamato Mountains", "Fault Lines", "Suwannee River", "Slessor Glacier"],
    },
    comparing: { type: "switch", label: "Start in compare", default: false, attr: "data-kf-ribbon-compare" },
    curve: { type: "slider", label: "Curvature", min: 0, max: 120, step: 5, default: 100, unit: "%", attr: "data-kf-ribbon-curve" },
    gap: { type: "slider", label: "Photo gap", min: 0, max: 20, default: 5, unit: "px", attr: "data-kf-ribbon-gap" },
    momentum: { type: "slider", label: "Swipe momentum", min: 0, max: 200, step: 10, default: 100, unit: "%", attr: "data-kf-ribbon-momentum" },
    backdrop: { type: "color", label: "Backdrop tint", default: "", css: "--kf-ribbon-backdrop" },
  },
  "rewind-send": {
    draft: { type: "text", label: "Starting draft", default: "I’ll bring the good coffee.", attr: "data-kf-rewind-draft" },
    undo: { type: "slider", label: "Undo window", min: 3, max: 30, default: 7, unit: "s", attr: "data-kf-rewind-undo" },
    enter: { type: "switch", label: "Send on Enter", default: true, attr: "data-kf-rewind-enter" },
    arc: { type: "slider", label: "Letter arc", min: 0, max: 52, step: 2, default: 26, unit: "px", attr: "data-kf-rewind-arc" },
    width: { type: "slider", label: "Chat width", min: 304, max: 608, step: 8, default: 456, unit: "px", css: "--kf-rewind-width", suffix: "px" },
    accent: { type: "color", label: "Message colour", default: "", css: "--kf-rewind-accent" },
  },
  "daylight-dial": {
    firstCity: { type: "select", label: "First city", options: openingCities, default: "New York", attr: "data-kf-daylight-first" },
    secondCity: { type: "select", label: "Second city", options: openingCities, default: "Tokyo", attr: "data-kf-daylight-second" },
    clock: { type: "select", label: "Clock format", options: ["12 hour", "24 hour"], default: "12 hour", attr: "data-kf-daylight-clock" },
    duration: { type: "slider", label: "Meeting length", min: 15, max: 60, step: 15, default: 30, unit: " min", attr: "data-kf-daylight-duration" },
    radius: { type: "slider", label: "Skyline corners", min: 0, max: 40, default: 27, unit: "px", css: "--kf-daylight-radius", suffix: "px" },
    button: { type: "color", label: "Calendar button", default: "", css: "--kf-daylight-button" },
  },
} as const satisfies Record<string, InteractionControls>
