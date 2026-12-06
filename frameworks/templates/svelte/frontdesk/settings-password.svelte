<script lang="ts">
  import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "$lib/components/keyframery/password-input"

  import { checkPassword, passwordRules } from "./auth-service"
  import type { Member } from "./data"
  import { useT } from "./i18n"
  import { LabelledField } from "./kit"
  import { FormCard } from "./settings-kit"
  import { useStore } from "./store.svelte"

  const emptyPassword = { current: "", next: "", confirm: "" }
  type Key = keyof typeof emptyPassword

  let { person }: { person: Member } = $props()
  const store = useStore()
  const t = useT()
  let draft = $state({ ...emptyPassword })
  let errors = $state<Partial<Record<Key, string>>>({})

  function save() {
    const next: typeof errors = {}
    if (!checkPassword(store.state, person.email, draft.current)) next.current = t("That is not your current password.")
    if (!passwordRules.every((rule) => rule.test(draft.next))) next.next = t("Use at least 8 characters, a number and a symbol.")
    else if (draft.next === draft.current) next.next = t("Choose a different password.")
    if (draft.next !== draft.confirm) next.confirm = t("The new passwords do not match.")
    errors = next
    if (Object.keys(next).length) return
    store.actions.setPassword(person.email, draft.next)
    draft = { ...emptyPassword }
  }
</script>

{#snippet field(key: Key, label: string, autocomplete: string)}
  <LabelledField {label} error={errors[key]}>
    <PasswordInput
      autoComplete={autocomplete}
      value={draft[key]}
      onValueChange={(value) => { draft = { ...draft, [key]: value }; errors = { ...errors, [key]: "" } }}
    >
      <PasswordInputControl aria-label={label} />
      <PasswordInputToggle aria-label={t("Show or hide password")} />
    </PasswordInput>
  </LabelledField>
{/snippet}

<FormCard
  title={t("Password")}
  description={t("Use at least 8 characters, a number and a symbol.")}
  dirty={Object.values(draft).some(Boolean)}
  confirm={`Changes the password for ${person.name}`}
  onSave={save}
  saveLabel={t("Change password")}
>
  <div class="grid gap-4 sm:grid-cols-2">
    <div class="sm:col-span-2 sm:max-w-[calc(50%-0.5rem)]">{@render field("current", t("Current password"), "current-password")}</div>
    {@render field("next", t("New password"), "new-password")}
    {@render field("confirm", t("Confirm new password"), "new-password")}
  </div>
</FormCard>
