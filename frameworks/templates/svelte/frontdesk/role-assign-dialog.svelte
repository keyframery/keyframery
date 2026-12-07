<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"

  import type { Member, Role } from "./data"
  import { translate, useLanguage } from "./i18n"
  import { Choice, LabelledField } from "./kit"
  import { usePeopleT } from "./people-strings"
  import { useStore } from "./store.svelte"

  let { role, candidates, onClose }: { role: Role; candidates: Member[]; onClose: () => void } = $props()
  const store = useStore()
  const t = usePeopleT()
  const language = useLanguage()
  let memberId = $state<string | null>(null)
  let error = $state("")
  let open = $state(true)
  let member = $derived(candidates.find((candidate) => candidate.id === memberId))
  let previous = $derived(store.state.roles.find((entry) => entry.id === member?.role))
  let roleName = $derived(translate(language(), role.name))

  function assign() {
    if (!member) return
    try {
      store.actions.changeRole(member.id, role.id)
      open = false
    } catch (cause) {
      error = cause instanceof Error ? cause.message : t("The role could not be assigned.")
    }
  }
</script>

<Dialog bind:open onOpenChangeComplete={(next) => { if (!next) onClose() }}>
  <DialogBackdrop />
  <DialogContent>
    <div class="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{t("Assign {role}", { role: roleName })}</DialogTitle>
        <DialogDescription>{t("Choose a teammate. Their access changes immediately.")}</DialogDescription>
      </DialogHeader>
      <LabelledField label={t("User")} hint={member && previous ? `${member.name}: ${translate(language(), previous.name)} → ${roleName}` : undefined} {error}>
        <Choice label={t("User")} options={candidates.map((candidate) => ({ value: candidate.id, label: candidate.name }))} value={memberId}
          onChange={(value) => { memberId = value; error = "" }} placeholder={t("Choose a user")} />
      </LabelledField>
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <Button variant="primary" disabled={!member} data-agent-confirm={member ? `Changes ${member.name}’s workspace role to ${role.name}` : undefined} onclick={assign}>{t("Assign role")}</Button>
      </DialogFooter>
    </div>
  </DialogContent>
</Dialog>
