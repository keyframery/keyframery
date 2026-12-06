import { translate, useLanguage } from "./i18n"

export { default as Fact } from "./team-fact.svelte"
export { default as Facts } from "./team-facts.svelte"
export { default as Quiet } from "./team-quiet.svelte"
export { default as Section } from "./team-section.svelte"

/** Translate sample data when the dictionary has it. */
export function useDataText() {
  const language = useLanguage()
  return (text: string) => translate(language(), text)
}
