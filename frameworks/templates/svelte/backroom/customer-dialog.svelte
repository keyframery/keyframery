<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input, type InputProps } from "$lib/components/keyframery/input"

  import { type Customer, iso } from "./data"
  import { LabelledField } from "./kit"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  type Form = { name: string; email: string; phone: string; company: string; line1: string; city: string; postcode: string; country: string }

  let { open, onClose, customer }: { open: boolean; onClose: () => void; customer?: Customer } = $props()
  const store = useStore()
  const { actions } = store
  const router = useRouter()
  const empty: Form = { name: "", email: "", phone: "", company: "", line1: "", city: "", postcode: "", country: "Ireland" }
  let form = $state<Form>({ ...empty })
  let errors = $state<Partial<Record<keyof Form, string>>>({})

  $effect.pre(() => {
    if (!open) return
    errors = {}
    form = customer ? { name: customer.name, email: customer.email, phone: customer.phone ?? "", company: customer.company ?? "", ...customer.address } : { ...empty }
  })

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const email = form.email.trim().toLowerCase()
    const next: typeof errors = {}
    if (!form.name.trim()) next.name = "Enter their name."
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) next.email = "Enter an email address like name@example.com."
    else if (store.state.customers.some((c) => c.email === email && c.id !== customer?.id)) next.email = "A customer with this email already exists."
    if (!form.city.trim()) next.city = "Enter the town or city."
    if (!form.country.trim()) next.country = "Enter the country."
    errors = next
    if (Object.keys(next).length) return
    const fields = {
      name: form.name.trim(),
      email,
      phone: form.phone.trim() || undefined,
      company: form.company.trim() || undefined,
      address: { line1: form.line1.trim(), city: form.city.trim(), postcode: form.postcode.trim(), country: form.country.trim() },
    }
    if (customer) actions.updateCustomer(customer.id, fields)
    else {
      const id = `c${Date.now().toString(36)}`
      actions.createCustomer({ id, ...fields, createdAt: iso(Date.now()), tags: fields.company ? ["Wholesale"] : [], note: "", marketing: false })
      router.navigate(`/customers/${id}`)
    }
    onClose()
  }
</script>

{#snippet field(key: keyof Form, label: string, props: InputProps = {}, className?: string)}
  <LabelledField {label} error={errors[key]} class={className}>
    <Input value={form[key]} onValueChange={(value) => { form[key] = value; delete errors[key] }} {...props} />
  </LabelledField>
{/snippet}

<Dialog {open} onOpenChange={(next) => { if (!next) onClose() }}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:520px]">
    <form onsubmit={submit} class="flex flex-col gap-5" novalidate>
      <DialogHeader>
        <DialogTitle>{customer ? `Edit ${customer.name}` : "Add customer"}</DialogTitle>
        <DialogDescription>{customer ? "Changes show on their orders and invoices from now on." : "Add someone who ordered by phone, by email or in person."}</DialogDescription>
      </DialogHeader>
      <div class="grid gap-3 sm:grid-cols-2">
        {@render field("name", "Name", { "data-autofocus": "", autocomplete: "off" }, "sm:col-span-2")}
        {@render field("email", "Email", { type: "email", autocomplete: "off" })}
        {@render field("phone", "Phone", { type: "tel", autocomplete: "off" })}
        {@render field("company", "Shop or gallery (wholesale)", {}, "sm:col-span-2")}
        {@render field("line1", "Street address", {}, "sm:col-span-2")}
        {@render field("city", "Town or city")}
        {@render field("postcode", "Postcode")}
        {@render field("country", "Country", {}, "sm:col-span-2")}
      </div>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <Button variant="primary" type="submit">{customer ? "Save" : "Add customer"}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
