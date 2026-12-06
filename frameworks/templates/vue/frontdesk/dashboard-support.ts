import { Mail, MessageCircle, Webhook } from "@lucide/vue"
import { h } from "vue"

import { DAY, type Language, type Ticket } from "./data"
import { day } from "./format"
import type { RouteDef } from "./router"
import { inRange, range, type Period } from "./store"
import { isTicketActive, ticketSla } from "./ticket-metrics"
import SupportDashboard from "./dashboard/SupportDashboard.vue"

export const ticketsPath = "/support/tickets"

export const dashboardSupportRoutes: RouteDef[] = [
  { pattern: "/dashboards/support", title: "Support dashboard", permission: "support:read", render: () => h(SupportDashboard) },
]

export const channels = {
  email: { name: "Email", Icon: Mail },
  chat: { name: "Chat", Icon: MessageCircle },
  web: { name: "Web form", Icon: Webhook },
} as const

export function average(values: number[]) {
  return values.length ? values.reduce((total, value) => total + value, 0) / values.length : null
}

export function supportFigures(tickets: Ticket[], period: Period, now: number, language: Language) {
  const bounds = range(period)
  const records = tickets.filter((ticket) => !ticket.mergedIntoId)
  const opened = records.filter((ticket) => inRange(ticket.createdAt, bounds))
  const queue = records.filter(isTicketActive)
  const replyMinutes = (ticket: Ticket) => ticket.firstResponseAt ? [(Date.parse(ticket.firstResponseAt) - Date.parse(ticket.createdAt)) / 60_000] : []
  const rated = (ticket: Ticket) => ticket.csat !== undefined && inRange(ticket.resolvedAt, bounds) ? [ticket.csat] : []
  const replies = opened.flatMap(replyMinutes)
  const ratings = records.flatMap(rated)
  const byChannel = (Object.keys(channels) as Ticket["channel"][]).map((channel) => {
    const tickets = opened.filter((ticket) => ticket.channel === channel)
    return {
      channel, total: tickets.length, share: opened.length ? tickets.length / opened.length : 0,
      reply: average(tickets.flatMap(replyMinutes)),
      csat: average(records.filter((ticket) => ticket.channel === channel).flatMap(rated)),
    }
  })
  const sla = opened.map((ticket) => ticketSla(ticket, now))
  const met = sla.filter((status) => status === "met").length
  const assessed = met + sla.filter((status) => status === "breached").length
  const bucketDays = period === 7 ? 1 : period === 30 ? 5 : 10
  const volume = Array.from({ length: period / bucketDays }, (_, index) => {
    const from = bounds[0] + index * bucketDays * DAY
    const bucket: [number, number] = [from, from + bucketDays * DAY]
    return {
      date: day(from, language),
      opened: opened.filter((ticket) => inRange(ticket.createdAt, bucket)).length,
      resolved: records.filter((ticket) => inRange(ticket.resolvedAt, bucket)).length,
    }
  })
  const awaiting = queue.filter((ticket) => !ticket.firstResponseAt)
    .sort((a, b) => a.slaDueAt.localeCompare(b.slaDueAt))

  return { opened, queue, replies, ratings, met, assessed, volume, awaiting, byChannel }
}
