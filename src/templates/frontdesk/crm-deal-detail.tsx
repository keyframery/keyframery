"use client"

import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Stepper } from "@/components/ui/stepper"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import { CrmActivityTimeline } from "./crm-activities"
import { DealStageBadge, useDealStageMove } from "./crm-deal-stage"
import { dealLineName, fill } from "./crm-strings"
import type { Deal, DealStage } from "./data"
import { ErrorPage } from "./errors"
import { count, date, money } from "./format"
import { translate, useLanguage, useT } from "./i18n"
import { Choice, icon, InlineLink, linkLook, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter } from "./router"
import { StepperList } from "./stepper-list"
import { can, useStore } from "./store"

export function DealDetail({ id }: { id: string }) {
  const { state } = useStore()
  const deal = state.deals.find((row) => row.id === id)
  return deal ? <DealRecord deal={deal} /> : <ErrorPage code="404" />
}

function DealRecord({ deal }: { deal: Deal }) {
  const readerLanguage = useLanguage()
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const { move, dialog } = useDealStageMove()
  const company = state.companies.find((row) => row.id === deal.companyId)
  const contact = state.contacts.find((row) => row.id === deal.contactId)
  const owner = state.team.find((row) => row.id === deal.ownerId)
  const stage = state.dealStages.find((row) => row.id === deal.stageId)
  const won = state.dealStages.find((row) => row.kind === "won")
  const lost = state.dealStages.find((row) => row.kind === "lost")
  const openStages = state.dealStages.filter((row) => row.kind === "open")
  const terminal = stage?.kind === "open" ? won ?? lost : stage
  const stageOption = (row: DealStage) => ({ value: row.id, label: translate(readerLanguage, row.name) })
  const steps = (terminal ? [...openStages, terminal] : openStages).map(stageOption)
  const currentIndex = steps.findIndex((step) => step.value === deal.stageId)
  const activityLink = `/crm/activities?log=1&deal=${encodeURIComponent(deal.id)}`
  const editable = can(state, "crm:write")
  const reason = stage?.kind === "lost" ? deal.lossReason : deal.winReason
  const dealsPath = router.query.get("view") === "table" ? "/crm/deals?view=table" : "/crm/deals"

  return (
    <div className={pageStack}>
      <PageHeader
        title={deal.name}
        back={{ to: dealsPath, label: t("Deals") }}
        badges={<DealStageBadge stage={stage} />}
        description={company?.name}
        actions={editable && stage?.kind === "open" && (
          <>
            {lost && <Button onClick={() => move(deal, lost)}>{t("Mark lost")}</Button>}
            {won && <Button variant="primary" onClick={() => move(deal, won)}>{t("Mark won")}</Button>}
          </>
        )}
      />

      {!!steps.length && (
        <Card className="py-4">
          <CardContent className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold tracking-tight">{t("Deal stage")}</h2>
              {editable && !!openStages.length && (
                <Choice
                  label={t("Change stage")} placeholder={t("Choose an open stage")} value={stage?.id ?? null}
                  className="w-44"
                  options={
                    stage && stage.kind !== "open"
                      ? [{ ...stageOption(stage), disabled: true }, ...openStages.map(stageOption)]
                      : openStages.map(stageOption)
                  }
                  onChange={(id) => {
                    const target = openStages.find((row) => row.id === id)
                    if (target) move(deal, target)
                  }}
                />
              )}
            </div>
            <Stepper
              aria-label={t("Deal stage")}
              interactive={false}
              value={deal.stageId}
              steps={steps}
              completed={steps.slice(0, Math.max(0, currentIndex)).map((step) => step.value)}
              className="rtl:[&_[data-slot=stepper-step]]:text-start rtl:[&_[data-slot=stepper-connector]]:right-[calc(var(--stepper-size,1.75rem)+10px)] rtl:[&_[data-slot=stepper-connector]]:left-[10px] rtl:[&_[data-slot=stepper-connector]]:after:origin-right"
            >
              <StepperList />
            </Stepper>
            {deal.closedAt && (
              <div className="border-t border-border pt-3">
                <div className="text-xs tabular-nums text-muted-foreground">{fill(t("Closed {date}"), { date: date(deal.closedAt, readerLanguage) })}</div>
                {reason && <p className="mt-1 whitespace-pre-wrap wrap-anywhere">{reason}</p>}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid min-w-0 gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,19rem)]">
        <div className="flex min-w-0 flex-col gap-[var(--fd-gap)]">
          <DealProducts deal={deal} />
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle render={<h2 />}>{t("Activities")}</CardTitle>
              {editable && router.canOpen(activityLink) && (
                <Button size="sm" render={<a {...linkProps(router, activityLink)} />}>
                  <Plus {...icon} />{t("Log activity")}
                </Button>
              )}
            </CardHeader>
            <CardContent>
              <CrmActivityTimeline rows={state.activities.filter((row) => row.dealId === deal.id)} />
            </CardContent>
          </Card>
        </div>

        <aside aria-label={t("Deal facts")} className="row-start-1 flex min-w-0 flex-col gap-[var(--fd-gap)] lg:col-start-2">
          <Card>
            <CardHeader><CardTitle render={<h2 />}>{t("Deal value")}</CardTitle></CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold tracking-tight tabular-nums">{money(deal.value, readerLanguage)}</div>
              <dl className="mt-3 space-y-2 border-t border-border pt-3">
                <div className="flex flex-wrap justify-between gap-x-3">
                  <dt className="text-muted-foreground">{t("Probability")}</dt><dd className="tabular-nums">{fill(t("{number}%"), { number: count(deal.probability, readerLanguage) })}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-x-3">
                  <dt className="text-muted-foreground">{t("Expected close")}</dt><dd className="tabular-nums">{date(deal.expectedCloseAt, readerLanguage)}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-x-3">
                  <dt className="text-muted-foreground">{t("Created")}</dt><dd className="tabular-nums">{date(deal.createdAt, readerLanguage)}</dd>
                </div>
              </dl>
              {deal.notes && <p className="mt-3 border-t border-border pt-3 text-muted-foreground whitespace-pre-wrap wrap-anywhere">{deal.notes}</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle render={<h2 />}>{t("People and company")}</CardTitle></CardHeader>
            <CardContent>
              <dl className="flex flex-col gap-3">
                <div>
                  <dt className="text-xs text-muted-foreground">{t("Company")}</dt>
                  <dd>{company
                    ? <InlineLink to={`/crm/companies/${encodeURIComponent(company.id)}`} className="text-start whitespace-normal">{company.name}</InlineLink>
                    : t("No company")}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{t("Contact")}</dt>
                  <dd className="mt-1">
                    {contact ? (
                      <span className="flex min-w-0 items-center gap-2">
                        <PersonAvatar person={contact} />
                        <span className="min-w-0">
                          <InlineLink to={`/crm/contacts/${encodeURIComponent(contact.id)}`}>{contact.name}</InlineLink>
                          <Button size="sm" variant="ghost" className={`${linkLook} block text-start text-xs font-normal whitespace-normal wrap-anywhere text-muted-foreground`} render={<a href={`mailto:${contact.email}`} />}>
                            <bdi>{contact.email}</bdi>
                          </Button>
                        </span>
                      </span>
                    ) : t("No contact")}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{t("Deal owner")}</dt>
                  <dd className="mt-1 flex items-center gap-2"><PersonAvatar person={owner} />{owner?.name ?? t("Unassigned")}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </aside>
      </div>
      {dialog}
    </div>
  )
}

function DealProducts({ deal }: { deal: Deal }) {
  const readerLanguage = useLanguage()
  const { state } = useStore()
  const t = useT()
  const productsTotal = deal.lineItems.reduce((total, item) => total + item.price * item.quantity, 0)

  return (
    <Card>
      <CardHeader><CardTitle render={<h2 />}>{t("Products")}</CardTitle></CardHeader>
      <CardContent>
        {deal.lineItems.length ? (
          <Table aria-label={t("Deal products")} className="w-full">
            <TableHeader>
              <TableRow>
                <TableHead className="ps-0">{t("Product")}</TableHead>
                <TableHead className="text-end">{t("Qty")}</TableHead>
                <TableHead className="hidden text-end sm:table-cell">{t("Unit price")}</TableHead>
                <TableHead className="pe-0 text-end">{t("Amount")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deal.lineItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="ps-0 whitespace-normal">
                    <div className="font-medium wrap-anywhere">{dealLineName(item, state.plans.find((plan) => plan.id === item.planId)?.name, t)}</div>
                    {item.planId && <div className="text-xs text-muted-foreground">{state.plans.find((plan) => plan.id === item.planId)?.name}</div>}
                  </TableCell>
                  <TableCell className="text-end tabular-nums">{count(item.quantity, readerLanguage)}</TableCell>
                  <TableCell className="hidden text-end tabular-nums text-muted-foreground sm:table-cell">{money(item.price, readerLanguage)}</TableCell>
                  <TableCell className="pe-0 text-end tabular-nums">{money(item.price * item.quantity, readerLanguage)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow className="bg-transparent">
                <TableCell className="ps-0 font-medium">{t("Products total")}</TableCell>
                <TableCell />
                <TableCell className="hidden sm:table-cell" />
                <TableCell className="pe-0 text-end font-semibold tabular-nums">{money(productsTotal, readerLanguage)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        ) : (
          <Empty className="min-h-28">
            <EmptyHeader><EmptyTitle>{t("No products on this deal")}</EmptyTitle></EmptyHeader>
          </Empty>
        )}
      </CardContent>
    </Card>
  )
}
