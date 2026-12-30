import { installRegistry } from "./registry.mjs"

const web = {
  slug: "web",
  name: "Web Components",
  extension: /\.(?:js|ts|css)$/,
  dependency: /^(?:@ui-sdk\/(?:core|web)|motion)$/,
  guidance: "Link src/components/keyframery/keyframery.css and load each component as a module.",
  // The shared preset uses Tailwind's @theme directive. Plain HTML needs a CSS selector.
  preset: css => css.replace("@theme inline {", ":root {"),
}

export function installWeb(args, load) {
  return installRegistry(web, args, load)
}
