/* Frontdesk's pages and its sidebar, as data. `routes` is the router's table; `nav` is the sidebar, the
   command menu and the account menu. (The table lives here rather than in router.svelte.ts so the router
   doesn't import the pages that import it.) */
import {
  Activity, BarChart3, Blocks, BookOpen, BriefcaseBusiness, Building2, CalendarDays,
  ChartNoAxesCombined, Bell, Download, KeyRound, Plug, SlidersHorizontal, CircleHelp, ClipboardList, Contact, CreditCard, Files,
  FolderKanban, House, LayoutGrid, ListChecks, Mail, MessageCircle,
  Newspaper, NotebookPen, Receipt, Settings, Shield, Ticket, UserRound,
  UserRoundPlus, Users, Workflow, type LucideIcon,
} from "@lucide/svelte"
import type { Component } from "svelte"

import { appRoutes } from "./app-routes"
import {
  CodePage, ForgotPasswordPage, LockScreenPage, ResetPasswordPage, SignInPage, SignedOutPage,
  SignUpPage,
} from "./auth"
import Dashboard from "./dashboard.svelte"
import { ErrorPage, errorCodes } from "./errors"
import type { Message } from "./i18n"
import { mailboxFolder } from "./mail-data"
import { NotificationsPage } from "./notifications"
import { page, type RouteDef } from "./router.svelte"
import SettingsPage from "./settings.svelte"
import { me, type State } from "./store"
import UtilityPage from "./utility.svelte"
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

/* React has TwoStepPage and VerifyPage; here both are CodePage with its `kind`. */
const barePages: readonly (readonly [string, Message, Component<any>, Record<string, unknown>?])[] = [
  ["/sign-in", "Sign in", SignInPage],
  ["/sign-up", "Sign up", SignUpPage],
  ["/two-step", "Two-step code", CodePage, { kind: "two-step" }],
  ["/verify", "Two-step code", CodePage, { kind: "two-step" }],
  ["/forgot-password", "Forgot password", ForgotPasswordPage],
  ["/reset-password", "Reset password", ResetPasswordPage],
  ["/verify-email", "Verify email", CodePage, { kind: "verify-email" }],
  ["/lock-screen", "Lock screen", LockScreenPage],
  ["/signed-out", "Signed out", SignedOutPage],
]

const utility = [
  { to: "/coming-soon", label: "Coming soon", page: "coming-soon", layout: "bare" },
  { to: "/maintenance", label: "Maintenance", page: "maintenance", layout: "bare" },
  { to: "/terms", label: "Terms", page: "terms", layout: "bare" },
  { to: "/timeline", label: "Timeline", page: "timeline", layout: "shell" },
] as const

export const routes: RouteDef[] = [
  ...dashboardPages.map(({ to, label, view }): RouteDef => ({
    pattern: to, title: label, permission: view === "revenue" ? "billing:read" : view === "sales" ? "crm:read" : "dashboard:read",
    render: page(Dashboard, () => ({ view }), () => view),
  })),
  ...appRoutes,
  {
    pattern: "/settings", title: "Settings", permission: "settings:read",
    render: page(SettingsPage, () => ({ section: "profile" }), () => "profile"),
  },
  ...settingsSections.map(({ to, label }): RouteDef => {
    const section = to.slice("/settings/".length)
    return {
      pattern: to, title: label,
      permission: section === "billing" ? "billing:read" : section === "team" ? "team:read" : section === "data-export" ? "export:read" : "settings:read",
      crumbs: () => [{ label: "Settings", to: "/settings" }, { label }],
      render: page(SettingsPage, () => ({ section }), () => section),
    }
  }),
  ...barePages.map(([pattern, title, Page, props]): RouteDef => ({
    pattern, title, layout: "bare", render: page(Page, () => props ?? {}, () => pattern),
  })),
  ...errorCodes.map((code): RouteDef => ({
    pattern: `/errors/${code}`, title: `Error ${code}`, layout: code === "403" || code === "404" ? "shell" : "bare",
    auth: false, render: page(ErrorPage, () => ({ code, standalone: code !== "403" && code !== "404" })),
  })),
  ...utility.map(({ to, label, page: name, layout }): RouteDef => ({
    pattern: to, title: label, layout, render: page(UtilityPage, () => ({ page: name }), () => name),
  })),
  { pattern: "/notifications", title: "Notifications", render: page(NotificationsPage) },
]

export type NavLink = { to: string; label: Message; icon?: LucideIcon; keywords?: string[]; badge?: (state: State) => number }
export type NavGroup = { label: Message; icon: LucideIcon; items: NavLink[] }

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
