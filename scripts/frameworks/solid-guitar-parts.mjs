/* The extractor captures the first frame. Keep the changing text and generic SDK types too. */
export function guitarParts(slug, source) {
  if (slug === "slider") {
    return source
      .replace('import { content, withClass }', 'import { Roll } from "./lib/roll"\nimport { withClass }')
      .replace(/const SliderValueClass1 = [\s\S]*$/, `export function SliderValue(props: Parameters<typeof SliderValuePart>[0]) {
  const rest = omit(props, "class", "children")
  return (
    <SliderValuePart {...rest} class={withClass(SliderValueClass0, props.class)}>
      {props.children ?? (state => <Roll text={state.text} centered />)}
    </SliderValuePart>
  )
}
`)
  }
  if (slug !== "select") return source
  return source
    .replace(/import \{ omit[^}]*\} from "solid-js"/, 'import { omit, onSettled, Show } from "solid-js"')
    .replace(/export function Select\([\s\S]*?\n\}/, `export function Select<T = string, Multiple extends boolean | undefined = false>(props: Parameters<typeof SelectPart<T, Multiple>>[0] & { speed?: SpeedValue }) {
  const rest = omit(props, "speed") as Parameters<typeof SelectPart<T, Multiple>>[0]
  return <Speed speed={props.speed}><SelectPart<T, Multiple> presentation="auto" {...rest} /></Speed>
}`)
    .replace(/export function SelectItem\([\s\S]*?\n\}/, `export function SelectItem<T = string>(props: Parameters<typeof SelectItemPart<T>>[0]) {
  const rest = omit(props, "class")
  return <SelectItemPart<T> {...rest} class={withClass(SelectItemClass0, props.class)} />
}`)
    .replace(/export function SelectValueIcon\([\s\S]*?\n\}/, `export function SelectValueIcon(props: Parameters<typeof SelectValueIconPart>[0]) {
  const rest = omit(props, "class")
  return <SelectValueIconPart {...rest} class={withClass(SelectValueIconClass0, props.class)} />
}`)
    .replace(/export function SelectValue\([\s\S]*?\n\}/, `export function SelectValue(props: Parameters<typeof SelectValuePart>[0]) {
  const rest = omit(props, "class", "render")
  // Sample readiness only when a label mounts. Starting the timer must not animate the first value.
  let ready = false
  onSettled(() => {
    const timer = setTimeout(() => { ready = true }, 150)
    return () => clearTimeout(timer)
  })
  return (
    <SelectValuePart {...rest} class={withClass(SelectValueClass0, props.class)}
      render={props.render ?? ((attrs, state) => (
        <span {...attrs}>
          <Show keyed when={state.placeholder ? "placeholder" : "value:" + state.label}>
            {(_label: string) => <span class={ready ? "block truncate [animation:kf-value-up_calc(460ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)] motion-reduce:animate-none!" : "block truncate"}>{attrs.children}</span>}
          </Show>
        </span>
      ))}
    />
  )
}`)
}
