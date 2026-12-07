import { team as seededTeam } from "./data/workspace"
import { translate, useLanguage, type Language } from "./i18n"

export { default as Fact } from "./team-fact.svelte"
export { default as Facts } from "./team-facts.svelte"
export { default as Quiet } from "./team-quiet.svelte"
export { default as Section } from "./team-section.svelte"

/** Translate sample data when the dictionary has it. */
export function useDataText() {
  const language = useLanguage()
  return (text: string) => translate(language(), text)
}

/** A member's job title in the reader's language when it is still the sample one; a title someone typed shows as written. */
export function memberTitle(member: { id: string; title: string }, language: Language) {
  return seededTeam.some((seed) => seed.id === member.id && seed.title === member.title) ? translate(language, member.title) : member.title
}
