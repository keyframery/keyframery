const extension = (framework: string) => framework === "Svelte" || framework === "Vue" ? framework.toLowerCase() : "tsx"
const componentName = (slug: string) => slug.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join("")

export function interactionExample(slug: string, framework: string, speed = 1) {
  const component = componentName(slug)
  const lang = extension(framework)
  const alias = framework === "Svelte" ? "$lib" : "@"
  const path = alias + "/components/keyframery/" + slug + "/" + component + (lang === "tsx" ? "" : "." + lang)
  const snippet = 'import ' + component + ' from "' + path + '"'
  let tag = "<" + component + " />"
  if (speed !== 1) {
    const value = Number(speed.toFixed(4))
    const style = lang === "tsx"
      ? 'style={{ "--kf-speed": ' + value + ' }' + (framework === "React" ? ' as React.CSSProperties' : '') + '}'
      : 'style="--kf-speed: ' + value + '"'
    tag = "<div " + style + ">" + tag + "</div>"
  }
  const code = framework === "Svelte"
    ? '<script lang="ts">\n  ' + snippet + '\n</script>\n\n' + tag
    : framework === "Vue"
      ? '<script setup lang="ts">\n' + snippet + '\n</script>\n\n<template>\n  ' + tag + '\n</template>'
      : snippet + '\n\nexport default function Example() {\n  return ' + tag + '\n}'
  return { lang, code }
}

export function interactionTarget(origin: string, slug: string, name: string) {
  const cli = name === "Vue" ? "shadcn-vue" : name === "Svelte" ? "shadcn-svelte" : "shadcn"
  const prefix = "npx " + cli + "@latest add " + origin + "/r/interactions/install/" + name.toLowerCase() + "/" + slug
  const base = name === "Svelte" ? "src/lib/" : name === "Solid" ? "src/" : ""
  const root = base + "components/keyframery/" + slug + "/"
  const files = [componentName(slug) + "." + extension(name), "core.ts", "style.css", "tokens.css", "engine.ts"]
  if (slug === "signal-square") files.push("qr.ts")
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
