/* The route table, the navigation groups and the account links, as React's routes.tsx. */
import {
  Activity, BarChart3, Bell, Blocks, BookOpen, BriefcaseBusiness, Building2, CalendarDays,
  ChartNoAxesCombined, CircleHelp, ClipboardList, Contact, CreditCard, Download, Files,
  FolderKanban, House, KeyRound, LayoutGrid, ListChecks, Mail, MessageCircle,
  Newspaper, NotebookPen, Plug, Receipt, Settings, Shield, SlidersHorizontal, Ticket, UserRound,
  UserRoundPlus, Users, Workflow,
} from "@lucide/vue"
import { h, type Component } from "vue"

import { appRoutes } from "./app-routes"
import {
  ForgotPasswordPage, LockScreenPage, ResetPasswordPage, SignInPage, SignedOutPage,
  SignUpPage, TwoStepPage, VerifyPage,
} from "./auth"
import { Dashboard } from "./dashboard"
import { ErrorPage, errorCodes } from "./errors"
import type { Message } from "./i18n"
import { mailboxFolder } from "./mail-data"
import { NotificationsPage } from "./notifications"
import type { RouteDef } from "./router"
import { SettingsPage } from "./settings"
import { me, type State } from "./store"
import { UtilityPage } from "./utility"
import { viewerConversations, viewerMail } from "./viewer-records"

export const dashboardPages = [
  { to: "/", label: "Overview", view: "overview", icon: House },
  { to: "/dashboards/analytics", label: "Analytics", view: "analytics", icon: BarChart3 },
  { to: "/dashboards/sales", label: "CRM / Sales", view: "sales", icon: ChartNoAxesCombined },
  { to: "/dashboards/revenue", label: "Revenue", view: "revenue", icon: CreditCard },
] as const

export const settingsSections = [
  { to: "/settings/profile", label: "Profile", icon: UserRound },
  { to: "/settings/security", label: "Security", icon: Shield },
  { to: "/settings/billing", label: "Billing & plans", icon: CreditCard },
  { to: "/settings/notifications", label: "Notifications", icon: Bell },
  { to: "/settings/connections", label: "Connections", icon: Plug },
  { to: "/settings/api-keys", label: "API keys", icon: KeyRound },
  { to: "/settings/appearance", label: "Appearance", icon: SlidersHorizontal },
  { to: "/settings/team", label: "Team & members", icon: Users },
  { to: "/settings/data-export", label: "Data export", icon: Download },
] as const

const barePages = [
  ["/sign-in", "Sign in", SignInPage],
  ["/sign-up", "Sign up", SignUpPage],
  ["/two-step", "Two-step code", TwoStepPage],
  ["/verify", "Two-step code", TwoStepPage],
  ["/forgot-password", "Forgot password", ForgotPasswordPage],
  ["/reset-password", "Reset password", ResetPasswordPage],
  ["/verify-email", "Verify email", VerifyPage],
  ["/lock-screen", "Lock screen", LockScreenPage],
  ["/signed-out", "Signed out", SignedOutPage],
] as const

const utility = [
  { to: "/coming-soon", label: "Coming soon", page: "coming-soon", layout: "bare" },
  { to: "/maintenance", label: "Maintenance", page: "maintenance", layout: "bare" },
  { to: "/terms", label: "Terms", page: "terms", layout: "bare" },
  { to: "/timeline", label: "Timeline", page: "timeline", layout: "shell" },
] as const

export const routes: RouteDef[] = [
  ...dashboardPages.map(({ to, label, view }): RouteDef => ({
    pattern: to, title: label, permission: view === "revenue" ? "billing:read" : view === "sales" ? "crm:read" : "dashboard:read",
    render: () => h(Dashboard, { key: view, view }),
  })),
  ...appRoutes,
  {
    pattern: "/settings", title: "Settings", permission: "settings:read",
    render: () => h(SettingsPage, { key: "profile", section: "profile" }),
  },
  ...settingsSections.map(({ to, label }): RouteDef => {
    const section = to.slice("/settings/".length)
    return {
      pattern: to, title: label,
      permission: section === "billing" ? "billing:read" : section === "team" ? "team:read" : section === "data-export" ? "export:read" : "settings:read",
      crumbs: () => [{ label: "Settings", to: "/settings" }, { label }],
      render: () => h(SettingsPage, { key: section, section }),
    }
  }),
  ...barePages.map(([pattern, title, Page]): RouteDef => ({
    pattern, title, layout: "bare", render: () => h(Page as Component),
  })),
  ...errorCodes.map((code): RouteDef => ({
    pattern: `/errors/${code}`, title: `Error ${code}`, layout: code === "403" || code === "404" ? "shell" : "bare",
    auth: false, render: () => h(ErrorPage, { code, standalone: code !== "403" && code !== "404" }),
  })),
  ...utility.map(({ to, label, page, layout }): RouteDef => ({
    pattern: to, title: label, layout, render: () => h(UtilityPage, { key: page, page }),
  })),
  { pattern: "/notifications", title: "Notifications", render: () => h(NotificationsPage) },
]

export type NavLink = { to: string; label: Message; icon?: Component; keywords?: string[]; badge?: (state: State) => number }
export type NavGroup = { label: Message; icon: Component; items: NavLink[] }

export const nav: NavGroup[] = [
  { label: "Dashboards", icon: LayoutGrid, items: [
    ...dashboardPages,
    { to: "/dashboards/projects", label: "Projects dashboard", icon: FolderKanban },
    { to: "/dashboards/support", label: "Support dashboard", icon: Ticket },
    { to: "/dashboards/files", label: "Files dashboard", icon: Files },
  ] },
  { label: "Apps", icon: Blocks, items: [
    { to: "/mail", label: "Mail", icon: Mail, badge: (s) => viewerMail(s).filter((thread) => thread.unread && mailboxFolder(thread, me(s)?.email) === "inbox").length },
    { to: "/chat", label: "Chat", icon: MessageCircle, badge: (s) => viewerConversations(s, [...s.channels, ...s.directMessages]).reduce((sum, row) => sum + row.unread, 0) },
    { to: "/calendar", label: "Calendar", icon: CalendarDays },
    { to: "/tasks", label: "Tasks", icon: ListChecks },
    { to: "/projects", label: "Projects", icon: FolderKanban },
    { to: "/files", label: "Files", icon: Files },
    { to: "/notes", label: "Notes", icon: NotebookPen },
  ] },
  { label: "CRM", icon: Contact, items: [
    { to: "/crm/contacts", label: "Contacts", icon: Contact },
    { to: "/crm/companies", label: "Companies", icon: Building2 },
    { to: "/crm/deals", label: "Deals", icon: BriefcaseBusiness },
    { to: "/crm/leads", label: "Leads", icon: UserRoundPlus },
    { to: "/crm/activities", label: "Activities", icon: Activity },
  ] },
  { label: "Billing", icon: CreditCard, items: [
    { to: "/billing/invoices", label: "Invoices", icon: Receipt },
    { to: "/billing/subscriptions", label: "Subscriptions", icon: CreditCard },
  ] },
  { label: "Support", icon: Ticket, items: [
    { to: "/support/tickets", label: "Tickets", icon: Ticket, badge: (s) => s.tickets.filter((ticket) => ticket.status === "open").length },
    { to: "/help-center", label: "Help center", icon: CircleHelp },
  ] },
  { label: "Team", icon: Users, items: [
    { to: "/team/users", label: "Users", icon: Users },
    { to: "/team/roles", label: "Roles & permissions", icon: Shield },
    { to: "/team/hiring", label: "Hiring", icon: BriefcaseBusiness },
    { to: "/team/blog", label: "Blog", icon: Newspaper },
    { to: "/team/feed", label: "Feed", icon: Activity },
  ] },
  { label: "Pages", icon: BookOpen, items: [
    { to: "/pricing", label: "Pricing", icon: CreditCard },
    { to: "/checkout", label: "Checkout", icon: Receipt },
    { to: "/faq", label: "FAQ", icon: CircleHelp },
    { to: "/wizards/deal", label: "Create deal", icon: Workflow },
    { to: "/wizards/onboarding", label: "Onboarding", icon: Workflow },
    { to: "/profiles/user", label: "User profile", icon: UserRound },
    { to: "/profiles/company", label: "Company profile", icon: Building2 },
    { to: "/profiles/team", label: "Team profile", icon: Users },
    { to: "/front", label: "Public site", icon: House },
    ...utility.map(({ to, label }) => ({ to, label, icon: ClipboardList })),
    ...errorCodes.map((code) => ({ to: `/errors/${code}`, label: `Error ${code}` as const, icon: CircleHelp })),
    ...barePages.filter(([path]) => path !== "/verify").map(([to, label]) => ({ to, label, icon: UserRound })),
  ] },
  { label: "Settings", icon: Settings, items: [...settingsSections] },
]

export const accountLinks: NavLink[] = [
  { to: "/settings/profile", label: "Profile", icon: UserRound },
  { to: "/settings/security", label: "Security", icon: Shield },
  { to: "/settings", label: "Settings", icon: Settings },
]
