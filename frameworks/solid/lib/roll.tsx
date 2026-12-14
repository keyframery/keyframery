import { For, Show } from "solid-js"
import { cn } from "./utils"

const digits = Array.from({ length: 10 }, (_, d) => d)

/* Key places from the right so crossing a power of ten keeps existing digit columns. */
export function Roll(props: { text: string; centered?: boolean; pagination?: boolean; class?: string }) {
  const places = () => Array.from({ length: props.text.length }, (_, index) => props.text.length - index)
  return <>
    <span class="sr-only">{props.text}</span>
    <span data-slot={props.centered || props.pagination ? undefined : "roll"} aria-hidden="true" class={cn(
      "inline-flex h-[1lh] overflow-hidden whitespace-pre", !props.centered && "tabular-nums", props.class,
    )}>
      <For each={places()}>{(place) => {
        const char = () => props.text.at(-place)!
        const column = () => <span
          style={{ "--d": Number(char()) }}
          class={cn(
            "flex flex-col transition-[translate] duration-[calc(500ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring [translate:0_calc(var(--d)*-1lh)] motion-reduce:transition-none!",
            props.centered && "absolute inset-x-0 top-0",
          )}
        >
          {digits.map((d) => <span class={props.centered ? "h-[1lh] text-center" : "h-[1lh]"}>{d}</span>)}
        </span>
        return <Show when={/\d/.test(char())} fallback={<span>{char()}</span>}>{props.centered
          ? <span class="relative inline-block"><span class="invisible">0</span>{column()}</span>
          : column()}</Show>
      }}</For>
    </span>
  </>
}
