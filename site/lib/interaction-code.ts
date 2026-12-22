import type { ControlValues } from "@/lib/controls"
import type { InteractionControls } from "./interaction-controls/types"

const extension = (framework: string) => framework === "Svelte" || framework === "Vue" ? framework.toLowerCase() : "tsx"
const componentName = (slug: string) => slug.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join("")

// Keep user text literal in JSX and template attributes, including Svelte braces.
const quoteAttribute = (value: string) => '"' + value
  .replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replace(/[{}\r\n]/g, char => "&#" + char.charCodeAt(0) + ";") + '"'
const indent = (text: string, pad = "  ") => text.split("\n").map(line => pad + line).join("\n")

export function interactionExample(slug: string, framework: string, speed = 1, controls: InteractionControls = {}, values: ControlValues = {}, motionStyle?: string) {
  const component = componentName(slug)
  const lang = extension(framework)
  const alias = framework === "Svelte" ? "$lib" : "@"
  const path = alias + "/components/keyframery/" + slug + "/" + component + (lang === "tsx" ? "" : "." + lang)
  const snippet = 'import ' + component + ' from "' + path + '"'

  const attributes: Record<string, string> = {}
  const style: Record<string, string> = {}
  for (const [key, control] of Object.entries(controls)) {
    const value = values[key] ?? control.default
    if (value === control.default) continue
    if ("attr" in control) attributes[control.attr] = String(value)
    else style[control.css] = String(value) + (control.suffix ?? "")
  }
  if (motionStyle && motionStyle !== "subtle") attributes["data-motion"] = motionStyle
  if (attributes.lang === "ar") attributes.dir = "rtl"
  if (speed !== 1) style["--kf-speed"] = String(Number(speed.toFixed(4)))

  const props = Object.entries(attributes).map(([name, value]) => name + "=" + quoteAttribute(value))
  const rules = Object.entries(style)
  if (rules.length) {
    if (lang === "tsx") {
      const lines = rules.map(([key, value]) => '"' + key + '": ' + JSON.stringify(value) + ",")
      props.push("style={{\n" + indent(lines.join("\n")) + "\n}" + (framework === "React" ? " as React.CSSProperties" : "") + "}")
    } else {
      props.push("style=" + quoteAttribute(rules.map(([key, value]) => key + ": " + value).join("; ")))
    }
  }
  const example = "<" + component + " />"
  const tag = props.length ? "<div\n" + indent(props.join("\n")) + "\n>\n  " + example + "\n</div>" : example
  const result = props.length ? "(\n" + indent(tag, "    ") + "\n  )" : tag
  const code = framework === "Svelte"
    ? '<script lang="ts">\n  ' + snippet + '\n</script>\n\n' + tag
    : framework === "Vue"
      ? '<script setup lang="ts">\n' + snippet + '\n</script>\n\n<template>\n' + indent(tag) + '\n</template>'
      : snippet + '\n\nexport default function Example() {\n  return ' + result + '\n}'
  return { lang, code, attributes, style }
}

export function interactionTarget(origin: string, slug: string, name: string, collection: "blocks" | "interactions" = "interactions") {
  const cli = name === "Vue" ? "shadcn-vue" : name === "Svelte" ? "shadcn-svelte" : "shadcn"
  const framework = name.toLowerCase()
  const route = collection === "blocks"
    ? (name === "React" ? "" : framework + "/") + "block-"
    : "interactions/install/" + framework + "/"
  const prefix = "npx " + cli + "@latest add " + origin + "/r/" + route + slug
  const base = name === "Svelte" ? "src/lib/" : name === "Solid" ? "src/" : ""
  const root = base + "components/keyframery/" + slug + "/"
  const files = [componentName(slug) + "." + extension(name), "core.ts", "style.css", "tokens.css", "engine.ts"]
  if (slug === "signal-square") files.push("qr.ts")
  if (slug === "daylight-dial") files.push("cities.ts")
  if (slug === "waitlist") files.push("config.ts", "scene.ts", "ticket.ts", "print.ts", "paper.ts")
  return {
    name, root, files,
    command: prefix + ".json",
    installs: ["UI SDK", "Motion tokens"],
    buildsOn: [],
    forExamples: [],
    motion: {
      files: [...files, "tokens.ts", "spring.ts"],
      command: prefix + "-motion.json",
      installs: ["UI SDK", "Motion tokens", "Motion"],
    },
  }
}
