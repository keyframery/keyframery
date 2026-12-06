<script setup lang="ts">
import { Ban, Check, Copy, FileText, Mail, MoreHorizontal, Trash2 } from "@lucide/vue"
import { computed, mergeProps, ref } from "vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"
import { Menu, MenuContent, MenuItem, MenuItemIcon, MenuSeparator, MenuTrigger } from "@/components/keyframery/menu"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import type { Invoice } from "../data"
import { addressLines } from "../invoice-pdf"
import { icon, InlineLink, LabelledField, pageStack, PageHeader } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, toaster, useStore } from "../store"

import { date, decimal, money } from "../format"
import { usePeopleT } from "../people-strings"
import { invoicePath, isOutstanding, listPath } from "./invoice-path"
import InvoiceStatus from "./InvoiceStatus.vue"
import InvoiceTotals from "./InvoiceTotals.vue"

const props = defineProps<{ invoice: Invoice }>()
const { state, actions } = useStore()
const router = useRouter()
const t = usePeopleT()
const to = computed(() => invoicePath(props.invoice))
const canWrite = computed(() => can(state, "billing:write"))
const editable = computed(() => canWrite.value && props.invoice.status !== "void" && props.invoice.status !== "paid")
const company = computed(() => state.companies.find((record) => record.id === props.invoice.companyId))
const contact = computed(() => state.contacts.find((record) => record.id === props.invoice.contactId))
const dialog = ref<"send" | "pay" | "void" | "delete" | null>(null)
const email = ref("")
const error = ref<string | null>(null)
function openSend() {
  email.value = props.invoice.sentTo ?? contact.value?.email ?? ""
  error.value = null
  dialog.value = "send"
}
const recordPayment = computed(() => dialog.value === "pay")
const statusAction = computed(() => recordPayment.value ? t("Mark paid") : t("Void invoice"))
const confirmation = computed(() => {
  const total = money(props.invoice.total, state.appearance.language)
  return recordPayment.value
    ? "Records a " + total + " payment for " + props.invoice.number
    : "Voids " + props.invoice.number + " for " + (company.value?.name ?? "this client") + " and removes " + total + " from collectible balances"
})

function send() {
  try {
    actions.sendInvoice(props.invoice.id, email.value)
    dialog.value = null
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : t("The invoice could not be sent.")
  }
}
function updateStatus() {
  try {
    if (recordPayment.value) actions.markInvoicePaid(props.invoice.id)
    else actions.voidInvoice(props.invoice.id)
    dialog.value = null
  } catch (cause) {
    toaster.error(cause instanceof Error ? cause.message : t("The invoice could not be updated."))
  }
}
function removeDraft() {
  try {
    actions.deleteInvoice(props.invoice.id)
    dialog.value = null
    router.navigate(listPath)
  } catch (cause) {
    toaster.error(cause instanceof Error ? cause.message : t("The invoice could not be updated."))
  }
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader :description="company?.name" :back="{ to: listPath, label: t('Back to invoices') }"><template #title>{{ t("Invoice") }} <bdi>{{ invoice.number }}</bdi></template><template #badges><InvoiceStatus :status="invoice.status" /></template><template #actions>
          <Button><template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, `${to}/preview`))"><component :is="children" /></a></template><FileText v-bind="icon" />{{ t("Preview") }}</Button>
          <Button v-if="editable"><template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, `${to}/edit`))"><component :is="children" /></a></template>{{ t("Edit invoice") }}</Button>
          <Button v-if="editable && invoice.status === 'draft'" variant="primary" @click="openSend"><Mail v-bind="icon" />{{ t("Send invoice") }}</Button>
          <Button v-if="canWrite && isOutstanding(invoice)" variant="primary" @click="dialog = 'pay'"><Check v-bind="icon" />{{ t("Mark paid") }}</Button>
          <Menu v-if="canWrite">
              <MenuTrigger><template #render="{ props, children }"><Button v-bind="mergeProps(props, { 'size': 'icon' }, { 'aria-label': t('Invoice actions') })"><component :is="children" /></Button></template><MoreHorizontal v-bind="icon" /></MenuTrigger>
              <MenuContent align="end">
                <MenuItem v-if="isOutstanding(invoice)" value="send" @click="openSend"><MenuItemIcon><Mail v-bind="icon" /></MenuItemIcon>{{ t("Send invoice") }}</MenuItem>
                <MenuItem value="duplicate" @click="() => router.navigate(invoicePath(actions.duplicateInvoice(invoice.id)))">
                  <MenuItemIcon><Copy v-bind="icon" /></MenuItemIcon>{{ t("Duplicate invoice") }}
                </MenuItem>
                <template v-if="editable">
                    <MenuSeparator />
                    <template v-if="invoice.status === 'draft'"><MenuItem destructive value="delete" @click="dialog = 'delete'">
                        <MenuItemIcon><Trash2 v-bind="icon" /></MenuItemIcon>{{ t("Delete draft") }}
                      </MenuItem></template><template v-else><MenuItem destructive value="void" @click="dialog = 'void'">
                        <MenuItemIcon><Ban v-bind="icon" /></MenuItemIcon>{{ t("Void invoice") }}
                      </MenuItem></template>
                  </template>
              </MenuContent>
            </Menu>
        </template></PageHeader>

    <div class="grid items-start gap-[var(--fd-gap)] xl:grid-cols-[minmax(0,1fr)_19rem]">
      <Card class="min-w-0 gap-3">
        <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Line items") }}</CardTitle></CardHeader>
        <CardContent class="min-w-0">
          <Table class="[--table-padding:0.5rem] sm:[--table-padding:0.75rem]">
            <TableHeader>
              <TableRow>
                <TableHead class="ps-0!">{{ t("Description") }}</TableHead>
                <TableHead class="text-end">{{ t("Qty") }}</TableHead>
                <TableHead class="text-end">{{ t("Rate") }}</TableHead>
                <TableHead class="pe-0! text-end">{{ t("Amount") }}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="line in invoice.lineItems" :key="line.id">
                  <TableCell class="py-3 ps-0! whitespace-normal wrap-anywhere">
                    <span class="block font-medium">{{ line.name }}</span>
                    <span v-if="line.description" class="text-xs text-muted-foreground">{{ line.description }}</span>
                  </TableCell>
                  <TableCell class="text-end"><bdi>{{ decimal(line.quantity, state.appearance.language) }}</bdi></TableCell>
                  <TableCell class="text-end"><bdi>{{ money(line.price, state.appearance.language) }}</bdi></TableCell>
                  <TableCell class="pe-0! text-end font-medium"><bdi>{{ money(Math.round(line.price * line.quantity), state.appearance.language) }}</bdi></TableCell>
                </TableRow>
            </TableBody>
          </Table>
          <div class="mt-4 ms-auto w-full max-w-xs border-t border-border pt-4"><InvoiceTotals :invoice="invoice" /></div>
          <section v-if="invoice.notes" class="mt-5 border-t border-border pt-4">
              <h3 class="font-semibold">{{ t("Notes") }}</h3>
              <p dir="auto" class="mt-1.5 whitespace-pre-wrap wrap-anywhere text-muted-foreground">{{ invoice.notes }}</p>
            </section>
        </CardContent>
      </Card>

      <aside :aria-label="t('Invoice details')" class="grid min-w-0 gap-[var(--fd-gap)] sm:grid-cols-2 xl:grid-cols-1">
        <Card class="min-w-0 gap-3">
          <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Bill to") }}</CardTitle></CardHeader>
          <CardContent>
            <template v-if="company"><InlineLink :to="`/crm/companies/${company.id}`">{{ company.name }}</InlineLink></template><template v-else><p>{{ t("Former client") }}</p></template>
            <p v-if="contact" class="mt-1 wrap-anywhere text-muted-foreground">{{ contact.name }}<br /><bdi>{{ contact.email }}</bdi></p>
            <address class="mt-3 leading-5 text-muted-foreground not-italic">
              <div v-for="line in addressLines(company?.address)" :key="line"><bdi>{{ line }}</bdi></div>
            </address>
          </CardContent>
        </Card>
        <Card class="min-w-0 gap-3">
          <CardHeader><CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ t("Invoice activity") }}</CardTitle></CardHeader>
          <CardContent>
            <dl class="grid gap-2.5">
              <div v-for="({ label, at }) in [
                { label: t('Issued'), at: invoice.issuedAt },
                { label: t('Due'), at: invoice.dueAt },
                { label: t('Last sent'), at: invoice.sentAt },
                { label: t('Paid'), at: invoice.paidAt },
                { label: t('Voided'), at: invoice.voidedAt },
              ].filter((entry) => entry.at)" class="flex justify-between gap-3" :key="label">
                  <dt class="text-muted-foreground">{{ label }}</dt>
                  <dd><bdi><time :datetime="at">{{ date(at!, state.appearance.language) }}</time></bdi></dd>
                </div>
              <div v-if="invoice.sentTo" class="flex justify-between gap-3">
                <dt class="shrink-0 text-muted-foreground">{{ t("Sent to") }}</dt>
                <dd class="wrap-anywhere text-end"><bdi>{{ invoice.sentTo }}</bdi></dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </aside>
    </div>
    <Dialog :open="dialog === 'send'" @open-change="(open: boolean) => { if (!open) dialog = null }">
      <DialogBackdrop />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{{ t("Send invoice") }}</DialogTitle>
          <DialogDescription>{{ t("{number} · {total} · Due {date}", { number: invoice.number, total: money(invoice.total, state.appearance.language), date: date(invoice.dueAt, state.appearance.language) }) }}</DialogDescription>
        </DialogHeader>
        <form novalidate class="mt-4" @submit.prevent="send">
          <LabelledField :label="t('Recipient email')" :error="error">
            <Input type="email" dir="ltr" :value="email" @input="email = ($event.target as HTMLInputElement).value; error = null" />
          </LabelledField>
          <DialogFooter class="mt-4">
            <DialogClose>{{ t("Cancel") }}</DialogClose>
            <Button type="submit" variant="primary" :data-agent-confirm="`Sends ${invoice.number} for ${money(invoice.total, state.appearance.language)} to ${email || 'the recipient'}`">{{ t("Send invoice") }}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    <AlertDialog :open="dialog === 'void' || dialog === 'pay'" @open-change="(open: boolean) => { if (!open) dialog = null }">
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ recordPayment ? t("Mark this invoice paid?") : t("Void this invoice?") }}</AlertDialogTitle>
          <AlertDialogDescription>
            {{ recordPayment
              ? t("Confirm that {client} paid {amount} for {number}.", { client: company?.name ?? t("the client"), amount: money(invoice.total, state.appearance.language), number: invoice.number })
              : t("{number} will remain in your records and can no longer be collected.", { number: invoice.number }) }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{{ t("Cancel") }}</AlertDialogClose>
          <Button :variant="recordPayment ? 'primary' : 'destructive'" :data-agent-confirm="confirmation" @click="updateStatus">{{ statusAction }}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    <AlertDialog :open="dialog === 'delete'" @open-change="(open: boolean) => { if (!open) dialog = null }">
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t("Delete draft {number}?", { number: invoice.number }) }}</AlertDialogTitle>
          <AlertDialogDescription>{{ t("The draft is removed. Sent, paid and void invoices stay on record.") }}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{{ t("Keep draft") }}</AlertDialogClose>
          <Button variant="destructive" :data-agent-confirm="`Deletes draft invoice ${invoice.number} for ${money(invoice.total, state.appearance.language)}`" @click="removeDraft">{{ t("Delete draft") }}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
