<script lang="ts">
  import { untrack } from "svelte"

  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"

  import type { Member } from "./data"
  import { useT } from "./i18n"
  import { Choice, LabelledField } from "./kit"
  import { roleOptions } from "./settings-team"
  import { useStore } from "./store.svelte"

  let { member, onClose }: { member: Member; onClose: () => void } = $props()
  const store = useStore()
  const t = useT()
  let options = $derived(roleOptions(store.state))
  let role = $state(untrack(() => member.role))
</script>

<Dialog open onOpenChange={(next) => { if (!next) onClose() }}>
  <DialogBackdrop />
  <DialogContent>
    <div class="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{t("Change role")}</DialogTitle>
        <DialogDescription>{t("Choose workspace access for {name}.").replace("{name}", member.name)}</DialogDescription>
      </DialogHeader>
      <LabelledField label={t("Role")}>
        <Choice label={t("Role")} value={role} {options} onChange={(value) => (role = value)} />
      </LabelledField>
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <DialogClose
          variant="primary" disabled={role === member.role || !options.some(({ value }) => value === role)}
          data-agent-confirm={`Changes ${member.name}’s role to ${options.find(({ value }) => value === role)?.label ?? role}`}
          onclick={() => store.actions.changeRole(member.id, role)}
        >{t("Save role")}</DialogClose>
      </DialogFooter>
    </div>
  </DialogContent>
</Dialog>
