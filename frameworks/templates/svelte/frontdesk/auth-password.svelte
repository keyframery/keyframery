<script lang="ts">
  import type { Snippet } from "svelte"

  import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "$lib/components/keyframery/password-input"

  import { useT } from "./i18n"
  import { LabelledField } from "./kit"

  let { label, value, onChange, autocomplete, error, hint, autoFocusOnArrival }: {
    label: string
    value: string
    onChange: (value: string) => void
    autocomplete: string
    error?: string
    hint?: string | Snippet
    autoFocusOnArrival?: boolean
  } = $props()
  const t = useT()
</script>

<LabelledField {label} {error} {hint}>
  <PasswordInput autoComplete={autocomplete} dir="ltr" {value} onValueChange={onChange} data-page-autofocus={autoFocusOnArrival ? "" : undefined}>
    <PasswordInputControl aria-label={label} />
    <PasswordInputToggle aria-label={t("Show or hide password")} />
  </PasswordInput>
</LabelledField>
