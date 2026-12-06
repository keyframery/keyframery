<script lang="ts" generics="K extends 'layout' | 'skin' | 'cards' | 'width' | 'accent' | 'language'">
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { cn } from "$lib/utils"

  import Section from "./appearance-section.svelte"
  import { translate, useT, type Message } from "./i18n"
  import { type Appearance, DEFAULT_APPEARANCE, useStore } from "./store.svelte"

  let { field, title, hint, options }: {
    field: K
    title: Message
    hint: Message
    options: readonly (readonly [Appearance[K], Message | "English" | "Español" | "العربية"])[]
  } = $props()

  const store = useStore()
  const t = useT()
  /* The items share the row, and so do their copies inside the key (see segmented-control). */
  const fill = "flex w-full [&>[data-slot=segmented-control-item]]:flex-1 [&_[data-slot=segmented-control-item-copy]]:flex-1"
  const update = (value: Appearance[K]) => {
    store.actions.setAppearance(field === "language"
      ? { language: value as Appearance["language"], dir: value === "ar" ? "rtl" : "ltr" }
      : { [field]: value })
  }
  const named = (label: string) => label === "English" || label === "Español" || label === "العربية" ? label : t(label as Message)
</script>

{#snippet segments(choices: typeof options, label: string)}
  <SegmentedControl aria-label={label} value={store.state.appearance[field]} onValueChange={(value) => {
    const match = choices.find(([id]) => id === value)
    if (match) update(match[0])
  }} class={cn(fill, "[--segmented-control-item-padding:0.375rem]")}>
    {#each choices as [id, name] (id)}
      <SegmentedControlItem value={id}>
        {#if field === "accent"}<span aria-hidden="true" data-accent-swatch={id} class="size-2 shrink-0 rounded-full bg-[var(--fd-swatch)]"></span>{/if}
        {named(name)}
      </SegmentedControlItem>
    {/each}
  </SegmentedControl>
{/snippet}

<Section {title} {hint} changed={store.state.appearance[field] !== DEFAULT_APPEARANCE[field]} onReset={() => update(DEFAULT_APPEARANCE[field])}>
  {#if field === "accent"}
    {@render segments(options.slice(0, 3), translate(store.state.appearance.language, "Accent, first row"))}
    {@render segments(options.slice(3), translate(store.state.appearance.language, "Accent, second row"))}
  {:else}
    {@render segments(options, t(title))}
  {/if}
</Section>
