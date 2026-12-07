<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"

  import { NOW } from "./data"
  import { useT } from "./i18n"
  import { LabelledField } from "./kit"
  import { useStore } from "./store.svelte"

  let { onClose }: { onClose: () => void } = $props()
  const store = useStore()
  const t = useT()
  let draft = $state({ number: "", expiry: "", cvc: "" })
  type Key = keyof typeof draft
  let errors = $state<Partial<Record<Key, string>>>({})

  function isValidCard(digits: string) {
    const sum = [...digits].reverse().reduce((total, char, index) => {
      const value = Number(char) * (index % 2 ? 2 : 1)
      return total + (value > 9 ? value - 9 : value)
    }, 0)
    return digits.length >= 13 && digits.length <= 19 && sum % 10 === 0 && !/^0+$/.test(digits)
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const digits = draft.number.replace(/\D/g, "")
    const match = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/.exec(draft.expiry.trim())
    const next: typeof errors = {}
    if (!/^[\d -]+$/.test(draft.number) || !isValidCard(digits)) next.number = t("Enter a valid test card number.")
    if (!match || Date.UTC(2000 + Number(match[2]), Number(match[1])) <= NOW) next.expiry = t("Enter a future date as MM/YY.")
    if (!/^\d{3,4}$/.test(draft.cvc)) next.cvc = t("Enter three or four digits.")
    errors = next
    if (Object.keys(next).length || !match) return
    const brand = digits.startsWith("4") ? "Visa" : /^5[1-5]/.test(digits) ? "Mastercard" : /^3[47]/.test(digits) ? "American Express" : t("Card")
    store.actions.addPaymentMethod({ brand, last4: digits.slice(-4), expiry: `${match[1]}/${match[2]}` })
    onClose()
  }
</script>

{#snippet field(key: Key, label: string, placeholder: string, maxLength: number, className?: string)}
  <LabelledField {label} error={errors[key]} class={className}>
    <Input
      dir="ltr" inputmode="numeric" autocomplete="off" {placeholder} maxlength={maxLength} value={draft[key]}
      onValueChange={(value) => { draft = { ...draft, [key]: value }; errors = { ...errors, [key]: "" } }}
    />
  </LabelledField>
{/snippet}

<Dialog open onOpenChange={(next) => { if (!next) onClose() }}>
  <DialogBackdrop />
  <DialogContent>
    <form novalidate onsubmit={submit} class="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{t("Add payment method")}</DialogTitle>
        <DialogDescription>{t("Use test card 4242 4242 4242 4242, a future expiry and any three digits.")}</DialogDescription>
      </DialogHeader>
      <div class="grid grid-cols-2 gap-3">
        {@render field("number", t("Card number"), "4242 4242 4242 4242", 24, "col-span-2")}
        {@render field("expiry", t("Expiry"), t("MM/YY"), 7)}
        {@render field("cvc", t("Security code"), "123", 4)}
      </div>
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <Button type="submit" variant="primary" data-agent-confirm={`Adds a payment method ending ${draft.number.replace(/\D/g, "").slice(-4)}`}>{t("Save card")}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
