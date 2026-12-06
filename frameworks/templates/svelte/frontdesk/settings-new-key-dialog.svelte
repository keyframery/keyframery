<script lang="ts" module>
  import type { ApiKey } from "./data"

  export type IssuedApiKey = ApiKey & { token: string }
</script>

<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"

  import { API_SCOPES } from "./data"
  import { useT } from "./i18n"
  import { LabelledField } from "./kit"
  import { useStore } from "./store.svelte"

  let { onClose, onCreate }: { onClose: () => void; onCreate: (key: IssuedApiKey) => void } = $props()
  const store = useStore()
  const t = useT()
  let name = $state("")
  let scopes = $state<ApiKey["scopes"]>([])
  let invalid = $state(false)

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (!name.trim() || !scopes.length) {
      invalid = true
      return
    }
    onCreate(store.actions.createApiKey({ name: name.trim(), scopes }))
  }
</script>

<Dialog open onOpenChange={(next) => { if (!next) onClose() }}>
  <DialogBackdrop />
  <DialogContent>
    <form novalidate onsubmit={submit} class="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{t("Create API key")}</DialogTitle>
        <DialogDescription>{t("Choose the API operations this key can perform.")}</DialogDescription>
      </DialogHeader>
      <LabelledField label={t("Key name")} error={invalid && !name.trim() ? t("Enter a name for this key.") : null}>
        <Input value={name} maxlength={80} onValueChange={(value) => (name = value)} placeholder={t("e.g. Appointment sync")} />
      </LabelledField>
      <fieldset class="flex min-w-0 flex-col gap-2.5">
        <legend class="mb-2 text-[13px] font-medium">{t("Scopes")}</legend>
        {#each API_SCOPES as scope (scope)}
          <label class="flex items-center gap-2.5 text-[13px]">
            <Checkbox
              checked={scopes.includes(scope)}
              onCheckedChange={(checked) => (scopes = checked ? [...scopes, scope] : scopes.filter((value) => value !== scope))}
            />
            <code dir="ltr">{scope}</code>
          </label>
        {/each}
        {#if invalid && !scopes.length}<p role="alert" class="text-xs text-destructive">{t("Choose at least one scope.")}</p>{/if}
      </fieldset>
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <Button type="submit" variant="primary" data-agent-confirm={`Creates API key ${name.trim()} with scopes ${scopes.join(", ")}`}>{t("Create key")}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
