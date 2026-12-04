<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Combobox, ComboboxContent, ComboboxControl, ComboboxEmpty, ComboboxInput, ComboboxList, ComboboxTrigger } from "$lib/components/keyframery/combobox"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"
  import { LabelledField } from "./kit"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  let { open, onClose }: { open: boolean; onClose: () => void } = $props()
  const store = useStore()
  const { actions } = store
  const router = useRouter()
  let customerId = $state<string | null>(null)
  let subject = $state("")
  let text = $state("")
  let errors = $state.raw<Record<string, string>>({})

  $effect(() => {
    if (open) {
      customerId = null
      subject = ""
      text = ""
      errors = {}
    }
  })

  let items = $derived([...store.state.customers]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((c) => ({ value: c.id, label: c.company ? c.name + ", " + c.company : c.name })))

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!customerId) next.customer = "Choose who to write to."
    if (!subject.trim()) next.subject = "Add a subject."
    if (!text.trim()) next.text = "Write a message."
    errors = next
    if (Object.keys(next).length || !customerId) return
    const id = actions.startConversation(customerId, subject.trim(), text.trim())
    onClose()
    router.navigate("/inbox/" + id)
  }
</script>

<Dialog open={open} onOpenChange={(next) => !next && onClose()}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:520px]">
    <form onsubmit={submit} novalidate class="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>New message</DialogTitle>
        <DialogDescription>It goes by email from hello@tidelineprints.com. Their reply comes back here.</DialogDescription>
      </DialogHeader>
      <LabelledField label="To" error={errors.customer}>
        <Combobox
          items={items}
          value={customerId}
          onValueChange={(value) => {
            customerId = typeof value === "string" ? value : null
            errors = { ...errors, customer: "" }
          }}
        >
          <ComboboxControl>
            <ComboboxInput placeholder="Search customers" aria-label="To" />
            <ComboboxTrigger aria-label="Show customers" />
          </ComboboxControl>
          <ComboboxContent>
            <ComboboxEmpty>No customer has that name.</ComboboxEmpty>
            <ComboboxList />
          </ComboboxContent>
        </Combobox>
      </LabelledField>
      <LabelledField label="Subject" error={errors.subject}>
        <Input
          value={subject}
          onValueChange={(value) => {
            subject = value
            errors = { ...errors, subject: "" }
          }}
        />
      </LabelledField>
      <LabelledField label="Message" error={errors.text}>
        <Textarea
          rows={5}
          value={text}
          onValueChange={(value) => {
            text = value
            errors = { ...errors, text: "" }
          }}
        />
      </LabelledField>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <Button variant="primary" type="submit">Send</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
