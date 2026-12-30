import { installRegistry } from "./registry.mjs"

const solid = {
  slug: "solid",
  name: "Solid",
  extension: /\.(?:tsx?|css)$/,
  dependency: /^(?:@(?:ui-sdk|tiptap)\/[a-z0-9-]+|tailwind-merge|motion|shiki)$/,
  checkProject(installed) {
    if (!installed) throw new Error("Run this in your Solid 2 project directory.")
    if (["solid-js", "@solidjs/web"].some(name => !installed[name] || /^[~^]?1(?:\.|$)/.test(installed[name]))) {
      throw new Error("Install Solid 2 and @solidjs/web in this project first.")
    }
  },
  guidance: "Import ./components/keyframery/keyframery.css after Tailwind in your src stylesheet.",
}

export function installSolid(args, load) {
  return installRegistry(solid, args, load)
}
