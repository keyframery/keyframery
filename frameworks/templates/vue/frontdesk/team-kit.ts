import { h, type FunctionalComponent } from "vue"

import { team as seededTeam } from "./data/workspace"
import { translate, useLanguage, type Language } from "./i18n"

export { default as Section } from "./kit/TeamSection.vue"

export const Facts: FunctionalComponent = (_, { slots }) =>
  h("dl", { class: "grid gap-3 text-[13px]" }, slots.default?.())
export const Fact: FunctionalComponent<{ label: string }> = (props, { slots }) =>
  h("div", { class: "grid min-w-0 grid-cols-[minmax(6.5rem,40%)_minmax(0,1fr)] items-baseline gap-3" }, [
    h("dt", { class: "text-muted-foreground" }, props.label),
    h("dd", { class: "min-w-0 font-medium wrap-anywhere" }, slots.default?.()),
  ])
Fact.props = ["label"]

export const Quiet: FunctionalComponent = (_, { slots }) =>
  h("p", { class: "py-2 text-[13px] text-muted-foreground" }, slots.default?.())

/** Localizes sample data with a dictionary entry, such as a department or role. */
export function useDataText() {
  const language = useLanguage()
  return (value: string) => translate(language.value, value)
}

/** A member's job title in the reader's language when it is still the sample one; a title someone typed shows as written. */
export function memberTitle(member: { id: string; title: string }, language: Language) {
  return seededTeam.some((seed) => seed.id === member.id && seed.title === member.title) ? translate(language, member.title) : member.title
}
