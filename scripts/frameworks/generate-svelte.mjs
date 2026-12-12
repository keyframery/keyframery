import fs from "node:fs"
import path from "node:path"

import { isMotion, moveImportLines, movesOf, movesScript, suffix, svelteMotionLib } from "./motion-engine.mjs"
import { svelteSlugs } from "./svelte-slugs.mjs"

const contentOnly = new Set([
  "AlertDialog", "Autocomplete", "ColorPickerPopover", "Combobox", "ComboboxValue",
  "CommandPage", "Dialog", "Drawer", "HoverCard", "Popover", "Select", "Tooltip", "TriggerMenu",
])
const valueGenerics = {
  AccordionItem: "T extends string = string",
  ComboboxChip: "T = string",
  ComboboxItem: "T = string",
  SelectItem: "T = string",
  TriggerMenuItem: "T = string",
}
const itemValueKeys = {
  TriggerMenuItem: '"value" | "onSelect"',
}
const styledList = {
  AutocompleteContent: "AutocompleteList",
  ComboboxContent: "ComboboxList",
  SelectContent: "SelectList",
  TriggerMenuContent: "TriggerMenuList",
}
const voidElements = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"])
const quote = JSON.stringify
const pad = (depth) => "  ".repeat(depth)

// Read the adapter's public declaration shape to preserve native generics and bindings.
const sdkPartCache = new Map()
function sdkPart(root, module, name) {
  const entry = module.slice("@ui-sdk/react/".length)
  const key = `${entry}/${name}`
  if (!sdkPartCache.has(key)) {
    const dir = path.join(root, "frameworks/test/svelte/node_modules/@ui-sdk/svelte/dist")
    const exports = fs.readFileSync(path.join(dir, `${entry}.d.ts`), "utf8")
    const source = exports.match(new RegExp(`export \\{ default as ${name} \\} from "([^"]+)"`))?.[1]
    const types = source ? fs.readFileSync(path.join(dir, `${source}.d.ts`), "utf8") : ""
    const generic = types.match(/declare function \$\$render<(.*)>\(\):/)?.[1]
    const bindings = types.match(/^    bindings: (.*);/m)?.[1]
      ?? types.match(/Component<.*\{\}, ("[^"]*"(?: \| "[^"]*")*)>/)?.[1]
    sdkPartCache.set(key, {
      generic,
      bindings: bindings ? [...bindings.matchAll(/"([^"]+)"/g)].map(([, prop]) => prop) : [],
    })
  }
  return sdkPartCache.get(key)
}

function moveImports(root, moved) {
  if (!moved.size) return []
  const moves = [...moved.keys()].flatMap((node) => node.moves)
  return [
    ...moveImportLines(root, moves, "$lib/components/keyframery/core/motion-moves-core").map((line) => `  ${line}`),
    '  import { move, type Move } from "$lib/keyframery-motion"',
  ]
}

/* Hand templates can place the prop receiver's recipe on the SDK part they render.
   Nested parts (e.g. the date picker's calendar buttons) carry their own moves. */
function withHandMoves(sfc, data, root) {
  const marker = /^  @@MOVES\((\w+)\)\n/m
  const name = sfc.match(marker)?.[1]
  if (!name) return sfc
  if (!sfc.includes(" @@ATTACH")) throw new Error(`${name}: missing @@ATTACH`)
  if (!isMotion) return sfc.replace(marker, "").replace(" @@ATTACH", "")
  const host = data.parts[name].tree.find((node) => node.receivesProps)
  if (!host?.moves?.length) throw new Error(`${name}: no extracted moves on the prop receiver`)
  const moved = new Map([[host, "moves"]])
  const script = [...moveImports(root, moved), ...movesScript(moved, "  ")].join("\n")
  return sfc.replace(marker, () => script + "\n").replace("@@ATTACH", "{@attach move(moves)}")
}

/** Emit typed Svelte wrappers from the extracted React render tree. */
function renderPart(slug, part, api) {
  const { banner, partsUsed, walk, speedRoles, sdkModule, domAttr, textEsc, isSimple } = api
  const receiving = []
  walk(part.tree, (node) => {
    if (node.receivesProps) receiving.push(node)
  })
  const host = receiving[0]
  if (!host) throw new Error(`svelte: no prop receiver for ${slug}/${part.export}`)
  const native = host.t === "part"
  const headless = contentOnly.has(part.export)
  const role = speedRoles(slug).get(part.export)
  const ownsSpeed = role === "wrap" || role === "self"
  const wrapSpeed = role === "wrap" && headless
  const styleSpeed = (ownsSpeed && !wrapSpeed) || role === "portal"
  const sdk = native ? sdkPart(api.root, host.module, host.name) : {}
  const bindingNames = sdk.bindings ?? []
  const generic = valueGenerics[part.export] ?? sdk.generic
  const typeArgs = generic?.split(",").map((param) => param.trim().split(" ")[0]).join(", ")
  const variants = Object.entries(part.variants ?? {})
  const [variantProp, variant] = variants[0] ?? []
  const variantType = variant ? [variant.default, ...Object.keys(variant.values)].map(quote).join(" | ") : undefined
  const hasRenderClass = part.renderClass !== undefined
  const variantTrees = Object.entries(variant?.values ?? {})
  const attrShape = (node) => quote(node.attrs, (key, value) => value?.param ? { param: value.param } : value)
  // Changing a visual variant must keep the SDK element, its focus and its attachments.
  const stableVariantRoot = variant && native && part.tree[0] === host && part.tree.length === 1 && variantTrees.every(([, tree]) =>
    tree.length === 1 && tree[0].t === host.t && tree[0].name === host.name && attrShape(tree[0]) === attrShape(host),
  )
  const variantChildren = stableVariantRoot
    ? variantTrees.filter(([, tree]) => quote(tree[0].children) !== quote(host.children))
    : []
  const consts = new Map()
  const constFor = (classes) => {
    if (!consts.has(classes)) consts.set(classes, `classes${consts.size || ""}`)
    return consts.get(classes)
  }
  const sdkParts = new Map()
  const styledParts = new Set()
  const addSources = (tree) => {
    for (const [name, mod] of partsUsed(tree)) sdkParts.set(name, sdkModule(mod, "svelte"))
  }
  addSources(part.tree)
  for (const [, spec] of variants) for (const tree of Object.values(spec.values)) addSources(tree)

  const moved = movesOf(part.tree, walk)
  const render = (nodes, state, depth) => (nodes ?? []).map((node) => renderNode(node, state, depth)).join("\n")

  function renderNode(node, state, depth) {
    const ind = pad(depth)
    if (node.t === "text") return ind + textEsc(node.value)
    if (node.t === "slot") {
      const args = state ?? ""
      if (!node.fallback?.length) return `${ind}{@render content?.(${args})}`
      return `${ind}{#if content}\n${ind}  {@render content(${args})}\n${ind}{:else}\n${render(node.fallback, state, depth + 1)}\n${ind}{/if}`
    }
    if (node.t === "stateFn") return render(node.children, state, depth)
    if (node.t === "if") {
      const condition = `${node.state.negate ? "!" : ""}${state}.${node.state.key}`
      return `${ind}{#if ${condition}}\n${render(node.then, state, depth + 1)}${node.else?.length ? `\n${ind}{:else}\n${render(node.else, state, depth + 1)}` : ""}\n${ind}{/if}`
    }
    const isPart = node.t === "part"
    const own = node.receivesProps
    const styledChild = !own && isPart && node.name === styledList[part.export]
    if (styledChild) styledParts.add(node.name)
    const tag = isPart && !styledChild ? `Sdk${node.name}` : node.name ?? node.tag
    const attrs = Object.entries(node.attrs ?? {}).map(([key, value]) => {
      const attr = isPart ? key : domAttr(key)
      const expression = value?.param ?? (value?.state ? `${value.state} || undefined` : quote(value))
      return `${attr}={${expression}}`
    })
    if (own && part.export === "DialogClose") {
      if (stableVariantRoot) attrs.push('aria-label={variant === "icon" && !content ? "Close" : undefined}')
      else if (node.attrs["data-variant"].value === "icon") attrs.push('aria-label={content ? undefined : "Close"}')
    }
    if (own) attrs.push("{...rest}", ...bindingNames.map((name) => `bind:${name}`))
    if (moved.has(node)) attrs.push(`{@attach move(${moved.get(node)})}`)
    if (own && styleSpeed) {
      attrs.push(role === "portal" ? "style={withSpeedStyle(style, speed())}" : "style={withSpeedStyle(style, speedValue(speed))}")
    }
    if (!styledChild && !headless && (node.class || own)) {
      const base = own && stableVariantRoot ? `variantClasses[${variantProp}]` : node.class ? constFor(node.class) : '""'
      const generated = hasRenderClass && own ? `render ? ${constFor(part.renderClass)} : ${base}` : base
      attrs.push(own ? `class={cn(${generated}, className)}` : `class={${base}}`)
    }
    if (own && hasRenderClass) attrs.push("{render}")
    const simple = own && isPart && !variantChildren.length && isSimple(node)
    if (simple) attrs.push("children={content}")
    const open = `${ind}<${tag}${attrs.length ? " " + attrs.join(" ") : ""}`
    if (simple || !node.children.length && !(own && variantChildren.length)) {
      if (isPart || voidElements.has(tag)) return open + " />"
      return open + `></${tag}>`
    }
    if (isPart) {
      const stateName = `state${depth}`
      let body = render(node.children, stateName, depth + 2)
      if (own && variantChildren.length) {
        const branches = variantChildren.map(([value, tree], index) =>
          `${pad(depth + 2)}{${index ? ":else if" : "#if"} ${variantProp} === ${quote(value)}}\n${render(tree[0].children, stateName, depth + 3)}`)
        body = `${branches.join("\n")}\n${pad(depth + 2)}{:else}\n${render(node.children, stateName, depth + 3)}\n${pad(depth + 2)}{/if}`
      }
      if (own && part.export === "AlertDialogClose") {
        const inset = pad(depth + 2)
        body = `${inset}{#if render}\n${pad(depth + 3)}{@render content?.(${stateName})}\n${inset}{:else}\n${body.split("\n").map((line) => "  " + line).join("\n")}\n${inset}{/if}`
      }
      const param = new RegExp(`\\b${stateName}\\b`).test(body) ? stateName : ""
      return `${open}>\n${ind}  {#snippet children(${param})}\n${body}\n${ind}  {/snippet}\n${ind}</${tag}>`
    }
    return `${open}>\n${render(node.children, state, depth + 1)}\n${ind}</${tag}>`
  }

  let markup
  const depth = wrapSpeed ? 1 : 0
  if (variant && !stableVariantRoot) {
    const branches = variantTrees.map(([value, tree], i) =>
      `${pad(depth)}{${i ? ":else if" : "#if"} ${variantProp} === ${quote(value)}}\n${render(tree, null, depth + 1)}`)
    markup = `${branches.join("\n")}\n${pad(depth)}{:else}\n${render(part.tree, null, depth + 1)}\n${pad(depth)}{/if}`
  } else markup = render(part.tree, null, depth)
  if (wrapSpeed) markup = `<MotionSpeed {speed}>\n${markup}\n</MotionSpeed>`

  const typeName = `${part.export}Props`
  const genericDeclaration = generic ? `<${generic}>` : ""
  const componentType = native
    ? `PartProps<ComponentProps<typeof Sdk${host.name}${sdk.generic ? `<${typeArgs}>` : ""}>>`
    : `ElementProps<${quote(host.tag)}>`
  const valueKeys = itemValueKeys[part.export] ?? '"value"'
  const sdkType = valueGenerics[part.export]
    ? `Omit<${componentType}, ${valueKeys}> & Pick<ValueProps<T>, ${valueKeys}>`
    : componentType
  const extras = [ownsSpeed && "SpeedProps", variant && `{ ${variantProp}?: ${variantType} }`].filter(Boolean)
  const definitions = [
    native ? '  import type { ComponentProps } from "svelte"' : '  import type { SvelteHTMLElements } from "svelte/elements"',
    native && `  import type { PartProps${ownsSpeed ? ", SpeedProps" : ""} } from "$lib/keyframery"`,
    native && `  import { ${host.name} as Sdk${host.name} } from "${sdkModule(host.module, "svelte")}"`,
    valueGenerics[part.export] && `  import type { ${part.export}Props as ValueProps } from "${sdkModule(host.module, "svelte")}"`,
    !native && '  type ElementProps<Tag extends keyof SvelteHTMLElements> = SvelteHTMLElements[Tag] & { [attribute: `data-${string}`]: unknown }',
    `  export type ${typeName}${genericDeclaration} = ${[sdkType, ...extras].join(" & ")}`,
  ].filter(Boolean)

  const helpers = [
    wrapSpeed && "MotionSpeed",
    ownsSpeed && !wrapSpeed && "useSpeed",
    ownsSpeed && !wrapSpeed && "speedValue",
    role === "portal" && "useInheritedSpeed",
    styleSpeed && "withSpeedStyle",
  ].filter(Boolean)
  const defaults = [
    !headless && "class: className",
    "children: content",
    ownsSpeed && "speed",
    styleSpeed && "style",
    hasRenderClass && "render",
    ...bindingNames.map((name) => `${name} = $bindable()`),
    variant && `${variantProp} = ${quote(variant.default)}`,
    "...rest",
  ].filter(Boolean)

  const script = [
    `  /* ${banner} */`,
    ...[...sdkParts].filter(([name]) => (!native || name !== host.name) && !styledParts.has(name))
      .map(([name, module]) => `  import { ${name} as Sdk${name} } from "${module}"`),
    ...[...styledParts].map((name) => `  import ${name} from "./${api.kebab(name)}.svelte"`),
    !headless && '  import { cn } from "$lib/utils"',
    helpers.length && `  import { ${helpers.join(", ")} } from "$lib/keyframery"`,
    ...moveImports(api.root, moved),
    "",
    `  let { ${defaults.join(", ")} }: ${typeName}${generic ? `<${typeArgs}>` : ""} = $props()`,
    ownsSpeed && !wrapSpeed && "  useSpeed(() => speed)",
    ...movesScript(moved, "  "),
    role === "portal" && "  const speed = useInheritedSpeed()",
    ...part.behaviors.filter((b) => b.kind === "ready-after" && new RegExp(`\\b${b.state}\\b`).test(markup)).flatMap((b) => [
      "",
      `  let ${b.state} = $state(false)`,
      "  $effect(() => {",
      `    const timer = setTimeout(() => (${b.state} = true), ${b.ms})`,
      "    return () => clearTimeout(timer)",
      "  })",
    ]),
    ...[...consts].map(([classes, name]) => `  const ${name} = ${quote(classes)}`),
    ...(stableVariantRoot ? [
      "  const variantClasses = {",
      ...[[variant.default, part.tree], ...variantTrees].map(([value, tree]) => `    ${quote(value)}: ${quote(tree[0].class ?? "")},`),
      "  }",
    ] : []),
  ].filter((line) => typeof line === "string")
  return `<script module lang="ts">\n${definitions.join("\n")}\n</script>\n\n<script lang="ts"${generic ? ` generics="${generic}"` : ""}>\n${script.join("\n")}\n</script>\n\n${markup}\n`
}

export function generateSvelte(args, datas, api) {
  const { root, fw, banner, kebab, sdkModule, renderHandPart, styleFor, write } = api
  const bySlug = new Map(datas.map((data) => [data.slug, data]))
  const targets = args.length ? svelteSlugs.filter((slug) => args.includes(slug)) : svelteSlugs
  const output = path.join(fw, "svelte" + suffix)
  if (isMotion) write(path.join(output, "_lib/keyframery-motion.ts"), svelteMotionLib)
  let count = 0
  const copiedCores = new Set()
  const copyCore = (slug) => {
    if (copiedCores.has(slug)) return
    copiedCores.add(slug)
    const destination = path.join(output, "core", `${slug}-core.ts`)
    const source = fs.readFileSync(path.join(root, "src/components/core", `${slug}.ts`), "utf8")
    const dependencies = new Set()
    const rewritten = source.replace(/(["'])@\/components\/core\/([\w-]+)\1/g, (_, q, name) => {
      dependencies.add(name)
      return `${q}$lib/components/keyframery/core/${name}-core${q}`
    })
    write(destination, rewritten)
    for (const dependency of dependencies) copyCore(dependency)
  }

  for (const slug of targets) {
    const data = bySlug.get(slug)
    const dest = path.join(output, slug)
    const override = path.join(fw, "overrides/svelte", slug)
    if (fs.existsSync(override)) {
      fs.rmSync(dest, { recursive: true, force: true })
      fs.cpSync(override, dest, { recursive: true })
      if (fs.existsSync(path.join(root, "src/components/core", `${slug}.ts`))) copyCore(slug)
      count++
      continue
    }
    if (!data) continue
    const hook = path.join(root, "scripts/frameworks/svelte-parts", slug)
    const hookFiles = fs.existsSync(hook) ? fs.readdirSync(hook) : []
    const names = new Set(Object.values(data.parts).filter((part) => part.tree.length).map((part) => part.export))
    for (const file of hookFiles) if (file.endsWith(".svelte")) names.add(file.slice(0, -7))
    const outputs = new Map()
    const index = [`/* ${banner} */`, `export * from "${sdkModule(data.module, "svelte")}"`]
    for (const name of names) {
      const part = data.original?.[name] ?? data.parts[name]
      const template = path.join(hook, `${name}.svelte`)
      const sfc = fs.existsSync(template) ? withHandMoves(renderHandPart(data, template), data, root) : renderPart(slug, part, api)
      const file = `${kebab(name)}.svelte`
      outputs.set(file, sfc)
      if (!name.startsWith("_")) {
        index.push(`export { default as ${name} } from "./${file}"`)
        if (new RegExp(`\\bexport type ${name}Props\\b`).test(sfc)) index.push(`export type { ${name}Props } from "./${file}"`)
      }
    }
    const rootFile = `${slug}.svelte`
    const styles = styleFor(data, [...outputs.values()])
    const additionalStyles = hookFiles.includes("style.css") ? fs.readFileSync(path.join(hook, "style.css"), "utf8").trim() : ""
    if (styles || additionalStyles) {
      const file = outputs.has(rootFile) ? rootFile : outputs.keys().next().value
      const css = styles.replace(/^\s*<style>\s*|\s*<\/style>\s*$/g, "")
      outputs.set(file, outputs.get(file) + `\n<style>\n:global {\n${[css, additionalStyles].filter(Boolean).join("\n")}\n}\n</style>\n`)
    }
    fs.rmSync(dest, { recursive: true, force: true })
    for (const [file, sfc] of outputs) write(path.join(dest, file), sfc)
    for (const file of hookFiles.filter((file) => file.endsWith(".ts") && file !== "index.ts")) {
      write(path.join(dest, file), renderHandPart(data, path.join(hook, file)))
    }
    if (hookFiles.includes("index.ts")) index.push(renderHandPart(data, path.join(hook, "index.ts")).trim())
    write(path.join(dest, "index.ts"), index.join("\n") + "\n")
    count++
  }
  console.log(`svelte: ${count} components generated or copied from overrides`)
}
