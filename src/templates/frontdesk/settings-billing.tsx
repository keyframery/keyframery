"use client"

import { CreditCard, Download, Plus } from "lucide-react"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Meter, MeterIndicator, MeterTrack } from "@/components/ui/meter"
import { Radio, RadioGroup } from "@/components/ui/radio"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import { NOW, type BillingReceipt, type PaymentMethod } from "./data"
import { useFileSize } from "./files-strings"
import { count, date, localeForLanguage, money } from "./format"
import { translate, useT } from "./i18n"
import { csvCell, downloadText, icon, LabelledField } from "./kit"
import { RemovalDialog } from "./settings-kit"
import { can, storageQuota, storageUsed, useStore } from "./store"

export function BillingSettings() {
  const { state, actions } = useStore()
  const t = useT()
  const language = state.appearance.language
  const size = useFileSize()
  const storage = storageUsed(state)
  const quota = storageQuota(state)
  const readable = can(state, "billing:read")
  const writable = can(state, "billing:write")
  const yearly = state.workspacePlanInterval === "yearly"
  const plan = state.plans.find(({ id }) => id === state.workspacePlanId)
  const [changing, setChanging] = React.useState(false)
  const [adding, setAdding] = React.useState(false)
  const [removing, setRemoving] = React.useState<PaymentMethod | null>(null)

  function download(invoice: BillingReceipt) {
    if (!readable) return
    const billPlan = state.plans.find(({ id }) => id === invoice.planId)
    const rows = [
      [t("Invoice"), invoice.id],
      [t("Date"), date(invoice.date, language)],
      [t("Billed to"), state.settings.legalName],
      [t("Plan"), billPlan ? translate(language, billPlan.name) : invoice.planId],
      [t("Status"), invoice.status === "paid" ? t("Paid") : t("Due")],
      [t("Amount"), (invoice.amount / 100).toFixed(2)],
      [t("Currency"), state.settings.currency],
    ]
    downloadText(`${invoice.id}.csv`, rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n")
  }

  if (!readable) return <Card><CardContent>{t("Your role cannot view workspace billing.")}</CardContent></Card>
  return (
    <>
      {plan && (
        <Card>
          <CardHeader>
            <CardTitle>{t("{name} plan").replace("{name}", translate(language, plan.name))}</CardTitle>
            <CardDescription>{t(yearly ? "{amount} per year" : "{amount} per month").replace("{amount}", money(yearly ? plan.yearlyPrice : plan.price, language))}</CardDescription>
            <CardAction>
              <Button disabled={!writable} onClick={() => setChanging(true)}>{t("Change plan")}</Button>
            </CardAction>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Meter value={Math.min(state.team.length, plan.seats)} max={plan.seats} aria-label={t("Team seats")} locale={localeForLanguage(language)} getValueLabel={() => `${count(state.team.length, language)} / ${count(plan.seats, language)}`} className="flex flex-col gap-2">
              <span className="flex w-full items-baseline justify-between gap-2">
                <span className="font-medium">{t("Team seats")}</span>
                <span className="text-xs text-muted-foreground tabular-nums" dir="ltr">{count(state.team.length, language)} / {count(plan.seats, language)}</span>
              </span>
              <MeterTrack><MeterIndicator /></MeterTrack>
            </Meter>
            <Meter value={Math.min(storage, quota)} max={quota} aria-label={t("Storage allowance")} locale={localeForLanguage(language)} getValueLabel={() => `${size(storage)} / ${size(quota)}`} className="flex flex-col gap-2">
              <span className="flex w-full items-baseline justify-between gap-2">
                <span className="font-medium">{t("Storage allowance")}</span>
                <span className="text-xs text-muted-foreground tabular-nums"><bdi>{size(storage)}</bdi> / <bdi>{size(quota)}</bdi></span>
              </span>
              <MeterTrack><MeterIndicator /></MeterTrack>
            </Meter>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle>{t("Payment methods")}</CardTitle>
          <CardDescription>{t("The default card is used for recurring billing.")}</CardDescription>
          <CardAction>
            <Button disabled={!writable} onClick={() => setAdding(true)}><Plus {...icon} />{t("Add card")}</Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          {state.paymentMethods.length === 0 && <p className="text-muted-foreground">{t("No cards on file.")}</p>}
          <ul className="divide-y divide-border">
            {state.paymentMethods.map((method) => (
              <li key={method.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><CreditCard {...icon} /></span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 font-medium">
                      <bdi>{method.brand} ···· {method.last4}</bdi>
                      {method.primary && <Badge variant="outline">{t("Default")}</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{t("Expires {date}").replace("{date}", method.expiry.replace(/[0-9]/g, (digit) => count(Number(digit), language)))}</p>
                  </div>
                </div>
                {writable && (
                  <div className="flex flex-wrap items-center gap-2">
                    {!method.primary && (
                      <Button size="sm" data-agent-confirm={`Makes the card ending ${method.last4} the default payment method`} onClick={() => actions.setPrimaryPaymentMethod(method.id)}>
                        {t("Make default")}
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" disabled={state.paymentMethods.length === 1} onClick={() => setRemoving(method)}>{t("Remove")}</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <Card className="gap-3">
        <CardHeader>
          <CardTitle>{t("Billing history")}</CardTitle>
          <CardDescription>{t("Download invoices for your records.")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Table aria-label={t("Billing history")} className="w-full [&_tr>*:first-child]:ps-0 [&_tr>*:last-child]:pe-0">
            <TableHeader>
              <TableRow>
                <TableHead className="text-start">{t("Invoice")}</TableHead>
                <TableHead className="hidden text-start sm:table-cell">{t("Date")}</TableHead>
                <TableHead className="px-1.5 text-start">{t("Status")}</TableHead>
                <TableHead className="px-1.5 text-end">{t("Amount")}</TableHead>
                <TableHead className="w-10 px-1 text-end"><span className="sr-only">{t("Download")}</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.billingHistory.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="py-2 font-medium">
                    <bdi>{invoice.id}</bdi>
                    <span className="block text-[11px] font-normal text-muted-foreground sm:hidden">{date(invoice.date, language)}</span>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">{date(invoice.date, language)}</TableCell>
                  <TableCell className="px-1.5">
                    <Badge variant={invoice.status === "paid" ? "secondary" : "outline"}>{invoice.status === "paid" ? t("Paid") : t("Due")}</Badge>
                  </TableCell>
                  <TableCell className="px-1.5 text-end tabular-nums"><bdi>{money(invoice.amount, language)}</bdi></TableCell>
                  <TableCell className="px-1 text-end">
                    <Button size="icon-sm" variant="ghost" aria-label={t("Download {invoice}").replace("{invoice}", invoice.id)} onClick={() => download(invoice)}><Download {...icon} /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {changing && writable && <PlanDialog onClose={() => setChanging(false)} />}
      {adding && writable && <CardDialog onClose={() => setAdding(false)} />}
      <RemovalDialog
        removal={removing && writable ? {
          title: t("Remove this card?"),
          description: t("The card ending in {last4} will be removed from billing.").replace("{last4}", removing.last4),
          label: t("Remove"),
          confirm: `Removes the card ending ${removing.last4} from billing`,
          run: () => actions.removePaymentMethod(removing.id),
        } : null}
        onClose={() => setRemoving(null)}
      />
    </>
  )
}

function PlanDialog({ onClose }: { onClose: () => void }) {
  const { state, actions } = useStore()
  const t = useT()
  const language = state.appearance.language
  const [selected, setSelected] = React.useState(state.workspacePlanId)
  const plan = state.plans.find(({ id }) => id === selected)
  const yearly = state.workspacePlanInterval === "yearly"
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogBackdrop />
      <DialogContent className="[--dialog-width:500px]">
        <div className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>{t("Change plan")}</DialogTitle>
            <DialogDescription>{t("Your new plan will apply on the next bill.")}</DialogDescription>
          </DialogHeader>
          <RadioGroup aria-label={t("Plan")} value={selected} onValueChange={(value) => typeof value === "string" && setSelected(value)} className="flex flex-col gap-2">
            {state.plans.map((item) => {
              const tooSmall = item.seats < state.team.length
              return (
                <label key={item.id} data-disabled={tooSmall ? "" : undefined} className="flex cursor-pointer items-start gap-3 rounded-[12px] p-3 text-[13px] shadow-[inset_0_0_0_1px_var(--border)] has-data-checked:shadow-[inset_0_0_0_1.5px_var(--foreground)] data-disabled:cursor-not-allowed data-disabled:opacity-50">
                  <Radio value={item.id} disabled={tooSmall} className="mt-0.5" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-medium">{translate(language, item.name)}</span>
                    <span className="text-xs text-muted-foreground">{tooSmall ? t("Your team needs more seats.") : item.description}</span>
                  </span>
                  <bdi className="shrink-0 font-medium tabular-nums">{money(yearly ? item.yearlyPrice : item.price, language)}</bdi>
                </label>
              )
            })}
          </RadioGroup>
          <DialogFooter>
            <DialogClose>{t("Cancel")}</DialogClose>
            <DialogClose
              variant="primary"
              disabled={!plan || plan.id === state.workspacePlanId || plan.seats < state.team.length}
              data-agent-confirm={`Changes the workspace plan to ${plan?.name ?? selected}`}
              onClick={() => plan && actions.changePlan(plan.id)}
            >
              {t("Switch plan")}
            </DialogClose>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function isValidCard(digits: string) {
  const sum = [...digits].reverse().reduce((total, char, index) => {
    const value = Number(char) * (index % 2 ? 2 : 1)
    return total + (value > 9 ? value - 9 : value)
  }, 0)
  return digits.length >= 13 && digits.length <= 19 && sum % 10 === 0 && !/^0+$/.test(digits)
}

function CardDialog({ onClose }: { onClose: () => void }) {
  const { actions } = useStore()
  const t = useT()
  const [draft, setDraft] = React.useState({ number: "", expiry: "", cvc: "" })
  const [errors, setErrors] = React.useState<Partial<Record<keyof typeof draft, string>>>({})
  function submit(event: React.FormEvent) {
    event.preventDefault()
    const digits = draft.number.replace(/\D/g, "")
    const match = /^(0[1-9]|1[0-2])\s*\/\s*(\d{2})$/.exec(draft.expiry.trim())
    const next: typeof errors = {}
    if (!/^[\d -]+$/.test(draft.number) || !isValidCard(digits)) next.number = t("Enter a valid test card number.")
    if (!match || Date.UTC(2000 + Number(match[2]), Number(match[1])) <= NOW) next.expiry = t("Enter a future date as MM/YY.")
    if (!/^\d{3,4}$/.test(draft.cvc)) next.cvc = t("Enter three or four digits.")
    setErrors(next)
    if (Object.keys(next).length || !match) return
    const brand = digits.startsWith("4") ? "Visa" : /^5[1-5]/.test(digits) ? "Mastercard" : /^3[47]/.test(digits) ? "American Express" : t("Card")
    actions.addPaymentMethod({ brand, last4: digits.slice(-4), expiry: `${match[1]}/${match[2]}` })
    onClose()
  }
  function field(key: keyof typeof draft, label: string, placeholder: string, maxLength: number, className?: string) {
    return (
      <LabelledField label={label} error={errors[key]} className={className}>
        <Input
          dir="ltr" inputMode="numeric" autoComplete="off" placeholder={placeholder} maxLength={maxLength} value={draft[key]}
          onChange={(event) => { setDraft((previous) => ({ ...previous, [key]: event.target.value })); setErrors((previous) => ({ ...previous, [key]: "" })) }}
        />
      </LabelledField>
    )
  }
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogBackdrop />
      <DialogContent>
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>{t("Add payment method")}</DialogTitle>
            <DialogDescription>{t("Use test card 4242 4242 4242 4242, a future expiry and any three digits.")}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            {field("number", t("Card number"), "4242 4242 4242 4242", 24, "col-span-2")}
            {field("expiry", t("Expiry"), t("MM/YY"), 7)}
            {field("cvc", t("Security code"), "123", 4)}
          </div>
          <DialogFooter>
            <DialogClose>{t("Cancel")}</DialogClose>
            <Button type="submit" variant="primary" data-agent-confirm={`Adds a payment method ending ${draft.number.replace(/\D/g, "").slice(-4)}`}>{t("Save card")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
