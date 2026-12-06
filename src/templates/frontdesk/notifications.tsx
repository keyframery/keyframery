"use client"

/* The bell in the header: a popover of what happened in the store, newest first, with the unread
   ones marked, and "Mark all read". A notification that points at a page opens it. */

import { Bell, BellOff, BriefcaseBusiness, CalendarDays, CircleDollarSign, ListChecks, Mail, Ticket, UserRoundPlus } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea, ScrollAreaContent, ScrollAreaScrollbar, ScrollAreaThumb, ScrollAreaViewport } from "@/components/ui/scroll-area"

import type { NotificationKind } from "./data"
import { ago, count } from "./format"
import { linkProps, useRouter } from "./router"
import { useStore } from "./store"
import { useLanguage, useT } from "./i18n"
import { PageHeader, pageStack } from "./kit"

const icon = { size: 16, strokeWidth: 1.75, "aria-hidden": true } as const

export const KIND_ICON: Record<NotificationKind, React.ComponentType<typeof icon>> = {
  deal: BriefcaseBusiness,
  ticket: Ticket,
  invoice: CircleDollarSign,
  team: UserRoundPlus,
  task: ListChecks,
  mail: Mail,
  calendar: CalendarDays,
}

export function Notifications() {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const [open, setOpen] = React.useState(false)
  const list = state.notifications.filter((n) => !n.to || router.canOpen(n.to)).sort((a, b) => b.at.localeCompare(a.at))
  const ids = list.filter((n) => !n.read).map((n) => n.id)
  const unread = ids.length
  const unreadLabel = t("{count} unread").replace("{count}", count(unread, language))

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={unread ? `${t("Notifications")} · ${unreadLabel}` : t("Notifications")}
        render={<Button variant="ghost" size="icon" className="relative" />}
      >
        <Bell {...icon} />
        {unread > 0 && (
          <span role="img" aria-label={t("Unread")} className="absolute top-1.5 end-1.5 size-2 rounded-full bg-[var(--chart-1)] shadow-[0_0_0_2px_var(--background)]" />
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-[min(380px,calc(100vw-16px))] flex-col p-0 [--popover-padding:0]">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
          <PopoverTitle className="text-[14px] font-semibold">
            {t("Notifications")}
            {unread > 0 && <span className="ms-2 text-[12px] font-medium text-muted-foreground tabular-nums">{count(unread, language)}</span>}
          </PopoverTitle>
          <Button size="sm" variant="ghost" disabled={!unread} onClick={() => actions.markNotificationsRead(ids)} className="-me-1.5">
            {t("Mark all read")}
          </Button>
        </div>
        {list.length === 0 ? (
          <Empty className="py-10">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BellOff {...icon} />
              </EmptyMedia>
              <EmptyTitle>{t("You're all caught up")}</EmptyTitle>
              <EmptyDescription>{t("Deal updates, tickets and team activity appear here.")}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ScrollArea className="flex min-h-0 flex-col overflow-hidden [--scroll-area-fade:8px] [--notification-rows:6] [@media(max-height:660px)]:[--notification-rows:5] [@media(max-height:530px)]:[--notification-rows:4] [@media(max-height:440px)]:[--notification-rows:3]">
            <ScrollAreaViewport className="h-auto min-h-0 flex-auto max-h-[calc(var(--notification-rows)*4rem+0.375rem)] snap-y snap-proximity scroll-pt-1.5">
              <ScrollAreaContent>
                <ul className="flex flex-col px-1.5 pt-1.5" aria-label={t("Notifications")}>
                  {list.map((n) => {
                    const Glyph = KIND_ICON[n.kind]
                    const link = n.to && router.canOpen(n.to)
                    const row = (
                      <>
                        <ItemMedia variant="icon" className="size-8 rounded-[9px]">
                          <Glyph {...icon} />
                        </ItemMedia>
                        <ItemContent className="gap-0.5">
                          <ItemTitle className="flex w-full items-baseline gap-2 text-[13px]">
                            <span className="min-w-0 flex-1 truncate">{n.title}</span>
                            <span className="shrink-0 text-[11px] font-normal text-muted-foreground tabular-nums">{ago(n.at, language)}</span>
                          </ItemTitle>
                          <ItemDescription className="line-clamp-2 text-[12px] leading-tight">{n.body}</ItemDescription>
                        </ItemContent>
                        {!n.read && <span role="img" aria-label={t("Unread")} className="mt-1.5 size-2 shrink-0 self-start rounded-full bg-[var(--chart-1)]" />}
                      </>
                    )
                    return (
                      <li key={n.id} className="h-16 snap-start [&>[data-slot=item]]:h-full [&>[data-slot=item]]:flex-nowrap [&>[data-slot=item]]:py-2!">
                        {link ? (
                          <Item
                            size="sm"
                            className="rounded-[10px] px-2.5 hover:bg-foreground/[0.04]"
                            render={
                              <a
                                {...linkProps(router, n.to!, () => {
                                  if (!n.read) actions.markNotificationsRead([n.id])
                                  setOpen(false)
                                })}
                              />
                            }
                          >
                            {row}
                          </Item>
                        ) : (
                          <Item size="sm" className="rounded-[10px] px-2.5" data-unread={n.read ? undefined : ""}>
                            {row}
                          </Item>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </ScrollAreaContent>
            </ScrollAreaViewport>
            <ScrollAreaScrollbar>
              <ScrollAreaThumb />
            </ScrollAreaScrollbar>
          </ScrollArea>
        )}
        {router.exists("/notifications") && (
          <div className="shrink-0 border-t border-border p-1.5">
            <Button variant="ghost" size="sm" className="w-full" render={<a {...linkProps(router, "/notifications", () => setOpen(false))} />}>
              {t("See all notifications")}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

export function NotificationsPage() {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const list = state.notifications.filter((n) => !n.to || router.canOpen(n.to)).sort((a, b) => b.at.localeCompare(a.at))
  const ids = list.filter((n) => !n.read).map((n) => n.id)
  return (
    <section className={pageStack}>
      <PageHeader title={t("Notifications")} description={t("Updates from your workspace.")} actions={
        <Button disabled={!ids.length} onClick={() => actions.markNotificationsRead(ids)}>{t("Mark all read")}</Button>
      } />
      <div className="divide-y divide-border overflow-hidden rounded-[14px] border border-border">
        {list.map((n) => {
          const Glyph = KIND_ICON[n.kind]
          const link = n.to ? linkProps(router, n.to, () => actions.markNotificationsRead([n.id])) : undefined
          return (
            <Item key={n.id} id={n.id} render={link ? <a {...link} /> : undefined} className="rounded-none px-4 hover:bg-muted/50">
              <ItemMedia variant="icon"><Glyph {...icon} /></ItemMedia>
              <ItemContent className="min-w-0">
                <ItemTitle className="text-[13px]">{n.title}</ItemTitle>
                <ItemDescription className="text-[12px]">{n.body}</ItemDescription>
              </ItemContent>
              <span className="text-xs text-muted-foreground">{ago(n.at, language)}</span>
              {!n.read && <span role="img" aria-label={t("Unread")} className="size-2 shrink-0 rounded-full bg-[var(--chart-1)]" />}
            </Item>
          )
        })}
        {!list.length && (
          <Empty className="py-10">
            <EmptyHeader>
              <EmptyMedia variant="icon"><BellOff {...icon} /></EmptyMedia>
              <EmptyTitle>{t("You're all caught up")}</EmptyTitle>
              <EmptyDescription>{t("Deal updates, tickets and team activity appear here.")}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </section>
  )
}
