<script lang="ts">
import { defineComponent, h, provide, type PropType } from "vue"
import { usePart, usePrimitive, type PartSlots } from "@ui-sdk/vue/primitive"

import { kanban, type KanbanOptions, type KanbanValue } from "@/components/keyframery/core/kanban-core"
import { Speed, type ElementProps, type SpeedProps } from "@/lib/keyframery"
import KanbanInstructions from "./KanbanInstructions.vue"
import { classes, kanbanHandleKey, partAttrs } from "./parts"

export type KanbanProps = Omit<ElementProps<"section">, keyof KanbanOptions> & KanbanOptions & SpeedProps & {
  "onUpdate:value"?: (value: KanbanValue) => void
  "onUpdate:selected"?: (ids: string[]) => void
  "onUpdate:collapsed"?: (ids: string[]) => void
}

export default defineComponent({
  name: "Kanban",
  inheritAttrs: false,
  props: {
    value: Object as PropType<KanbanValue>,
    defaultValue: Object as PropType<KanbanValue>,
    onValueChange: Function as PropType<KanbanOptions["onValueChange"]>,
    selected: Array as PropType<string[]>,
    defaultSelected: Array as PropType<string[]>,
    onSelectedChange: Function as PropType<KanbanOptions["onSelectedChange"]>,
    collapsed: Array as PropType<string[]>,
    defaultCollapsed: Array as PropType<string[]>,
    onCollapsedChange: Function as PropType<KanbanOptions["onCollapsedChange"]>,
    label: String,
    instructions: String,
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    allowCardDrag: { type: Boolean, default: undefined },
    allowColumnDrag: { type: Boolean, default: undefined },
    selectable: { type: Boolean, default: undefined },
    wipMode: String as PropType<KanbanOptions["wipMode"]>,
    density: String as PropType<KanbanOptions["density"]>,
    windowing: { type: [Boolean, Object] as PropType<KanbanOptions["windowing"]>, default: undefined },
    visibleCardIds: Array as PropType<string[]>,
    saveState: Object as PropType<KanbanOptions["saveState"]>,
    revision: [String, Number],
    canApply: Function as PropType<KanbanOptions["canApply"]>,
    getId: Function as PropType<KanbanOptions["getId"]>,
    onBlocked: Function as PropType<KanbanOptions["onBlocked"]>,
    speed: [String, Number] as PropType<SpeedProps["speed"]>,
  },
  emits: {
    "update:value": (_value: KanbanValue) => true,
    "update:selected": (_ids: string[]) => true,
    "update:collapsed": (_ids: string[]) => true,
  },
  slots: Object as PartSlots<typeof kanban, "root">,
  setup(props, { attrs, emit, slots }) {
    const handle = usePrimitive(kanban, () => {
      const { speed: _speed, ...options } = props
      return {
        ...options,
        onValueChange(value, details) {
          options.onValueChange?.(value, details)
          if (!details.canceled) emit("update:value", value)
        },
        onSelectedChange(ids, details) {
          options.onSelectedChange?.(ids, details)
          if (!details.canceled) emit("update:selected", ids)
        },
        onCollapsedChange(ids, details) {
          options.onCollapsedChange?.(ids, details)
          if (!details.canceled) emit("update:collapsed", ids)
        },
      }
    })
    provide(kanbanHandleKey, handle)
    const root = usePart(handle, "root", undefined, () => partAttrs(classes.Root, attrs), {
      tag: "section",
      children: state => [h(KanbanInstructions, { class: "sr-only" }), slots.default?.({ state })],
    })
    return () => h(Speed, { speed: props.speed }, { default: root })
  },
})
</script>

<style>
[data-slot=kanban-column] {
  transition: flex-basis calc(240ms * var(--kf-speed,1)) var(--ease-house);
}
[data-slot=kanban-column][data-collapsed] {
  transition-duration: calc(180ms * var(--kf-speed,1));
}
[data-slot=kanban-card], [data-slot=kanban-column-count] {
  transition: opacity calc(140ms * var(--kf-speed,1)) var(--ease-house),
    background-color calc(140ms * var(--kf-speed,1)) var(--ease-house),
    color calc(140ms * var(--kf-speed,1)) var(--ease-house);
}
[data-slot=kanban-editor] {
  animation: kf-kanban-editor calc(320ms * var(--kf-speed,1)) var(--ease-house) both;
}
@keyframes kf-kanban-editor {
  from { opacity: 0; translate: 0 -4px; }
}
[data-drag-preview][data-kanban-preview][data-kanban-settling] {
  translate: var(--kanban-settle-x,0px) var(--kanban-settle-y,0px);
  opacity: 0;
  transition: translate calc((200ms + 60ms * var(--kf-flourish,0)) * var(--kf-speed,1)) var(--kanban-settle-ease,var(--ease-house)),
    opacity calc(200ms * var(--kf-speed,1)) var(--ease-house);
}
[data-drag-preview][data-kanban-preview][data-kanban-settling=fade] {
  transition-duration: calc(140ms * var(--kf-speed,1));
}
@media (prefers-reduced-motion: reduce) {
  [data-slot^=kanban], [data-drag-preview][data-kanban-preview] {
    transition: none !important;
    animation: none !important;
  }
}

[data-slot=kanban] {
  container: kf-kanban / inline-size;
  --kanban-card-radius: calc(var(--kanban-radius,.75rem) * .75);
}
.dark [data-slot=kanban], .dark [data-drag-preview][data-kanban-preview] {
  --kanban-card-default: color-mix(in srgb,var(--card) 93%,var(--foreground));
}
[data-slot=kanban-card] {
  background: var(--kanban-card-face,var(--kanban-card-default,var(--card)));
}
[data-slot=kanban-viewport] {
  --kanban-single-column: 0;
  scrollbar-width: thin;
}
[data-slot=kanban-column] {
  flex: 0 0 min(var(--kanban-column-width,18rem), 100%);
  order: var(--kanban-column-order,0);
}
[data-slot=kanban-column][data-collapsed] { flex-basis: 4rem; }
[data-slot=kanban-column][data-collapsed] [data-slot=kanban-column-header] { flex-direction: column; }
[data-slot=kanban-column][data-collapsed] [data-slot=kanban-column-title] { writing-mode: vertical-rl; }
[data-slot=kanban-column][data-collapsed] [data-slot=kanban-actions] { margin: 0; flex-direction: column; }
[data-slot=kanban-column][data-collapsed] [data-slot=kanban-column-count] { max-width: 100%; }
[data-slot=kanban-column][data-drop-state=blocked] { outline: 1px solid var(--kanban-limit-ink,var(--destructive)); outline-offset: -2px; }
[data-slot=kanban-column][data-drop-state=valid][data-collapsed] { outline: 2px solid var(--kanban-drop-accent,var(--ring)); outline-offset: -2px; }
[data-slot=kanban-list][data-windowed] {
  block-size: var(--kanban-list-size);
  display: block;
}
[data-slot=kanban-list][data-windowed] > [data-slot=kanban-card] {
  position: absolute;
  inset-inline: 0;
  inset-block-start: var(--kanban-card-offset);
}
[data-slot=kanban-card][data-drop-before]::before, [data-slot=kanban-drop-indicator][data-drop-end]::before {
  content: "";
  display: block;
  position: absolute;
  inset-inline: 0;
  inset-block-start: -4px;
  block-size: 2px;
  background: var(--kanban-drop-accent,var(--ring));
  border-radius: 99px;
  pointer-events: none;
}
[data-slot=kanban-drop-indicator][data-drop-end]::before { inset: auto .5rem .5rem; }
[data-slot=kanban][data-density=compact] [data-slot=kanban-list] { gap: .35rem; }
[data-slot=kanban][data-density=compact] [data-slot=kanban-card] { padding: .45rem .55rem; }
[data-slot=kanban][data-density=compact] [data-slot=kanban-column] {
  background: color-mix(in srgb, var(--kanban-column-face,var(--muted)) 36%, transparent);
}
[data-slot=kanban-card][data-selected] {
  background: color-mix(in srgb,var(--kanban-drop-accent,var(--ring)) 13%,var(--kanban-card-face,var(--kanban-card-default,var(--card))));
  outline: 1px solid color-mix(in srgb,var(--kanban-drop-accent,var(--ring)) 45%,transparent);
}
[data-slot=kanban-card][data-dragging] { opacity: .35; }
[data-drag-preview][data-kanban-preview] {
  overflow: hidden;
  padding: .75rem;
  max-inline-size: min(18rem,calc(100vw - 2rem));
  max-block-size: 5.5rem;
  background: var(--kanban-card-face,var(--kanban-card-default,var(--card)));
  color: var(--kanban-card-ink,var(--card-foreground));
  border-radius: calc(var(--kanban-radius,.75rem) * .75);
  box-shadow: 0 0 0 1px rgb(0 0 0 / 12%), 0 14px 30px -10px rgb(0 0 0 / 35%);
  font-size: .875rem;
  font-weight: 550;
}
@container kf-kanban (width <= 580px) {
  [data-slot=kanban-viewport] { --kanban-single-column: 1; }
  [data-slot=kanban-column-picker] { display: flex; }
  [data-slot=kanban-column]:not([data-mobile-active]) { display: none; }
  [data-slot=kanban-column][data-mobile-active] { flex-basis: 100%; }
  [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-column-header] { flex-direction: row; }
  [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-column-title] { writing-mode: horizontal-tb; }
  [data-slot=kanban-column][data-collapsed][data-mobile-active] [data-slot=kanban-actions] { margin-inline-start: auto; flex-direction: row; }
}
</style>
