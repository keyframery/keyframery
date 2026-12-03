<script lang="ts">
  import type { Snippet } from "svelte"
  import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "$lib/components/keyframery/password-input"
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
</script>

<LabelledField {label} {error} {hint}>
  <PasswordInput autoComplete={autocomplete} {value} onValueChange={onChange} data-page-autofocus={autoFocusOnArrival ? "" : undefined}>
    <PasswordInputControl aria-label={label} />
    <PasswordInputToggle aria-label={`Show ${label.toLowerCase()}`} />
  </PasswordInput>
</LabelledField>
