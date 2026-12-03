/* Backroom's pages and its sidebar, as data.

   `routes` is the router's table: add a page here and its address works. `nav` is the sidebar,
   the command menu and the profile menu: an entry only shows once its page is in `routes`, so the
   admin never links to a page that isn't there. (The table lives here rather than in router.ts
   so the router doesn't import the pages that import it.) */

import { Blocks, Boxes, CircleHelp, CreditCard, Inbox, Landmark, LayoutGrid, Package, Settings, ShoppingBag, Star, TicketPercent, UserRound, Users } from "@lucide/vue"
import { h, type Component } from "vue"

import { ForgotPasswordPage, ResetPasswordPage, SignInPage, SignUpPage, VerifyPage } from "./auth"
import { Dashboard } from "./dashboard"
import { ErrorPage, type ErrorCode, errorCodes } from "./errors"
import type { RouteDef } from "./router"
import type { State } from "./store"
import { inboxUnread, reviewState, unfulfilledCount } from "./store"

/** Reviews waiting for the shop to answer, for the sidebar's badge. */
export const reviewsWaiting = (state: State) => state.reviews.filter((r) => reviewState(r) === "needs_reply").length

export const routes: RouteDef[] = [
  {
    pattern: "/",
    title: "Dashboard",
    crumbs: () => [{ label: "Dashboard" }],
    render: () => h(Dashboard),
  },
  /* Signing in, outside the shell. */
  { pattern: "/sign-in", title: "Sign in", layout: "bare", auth: false, render: () => h(SignInPage) },
  { pattern: "/verify", title: "Enter your code", layout: "bare", auth: false, render: () => h(VerifyPage) },
  { pattern: "/sign-up", title: "Create your account", layout: "bare", auth: false, render: () => h(SignUpPage) },
  { pattern: "/forgot-password", title: "Reset your password", layout: "bare", auth: false, render: () => h(ForgotPasswordPage) },
  { pattern: "/reset-password", title: "Choose a new password", layout: "bare", auth: false, render: () => h(ResetPasswordPage) },
  /* The error pages, inside the shell (/errors/404) and on their own (/404). */
  {
    pattern: "/errors/:code",
    title: ({ params }) => (errorCodes.includes(params.code as ErrorCode) ? `Error ${params.code}` : "Page not found"),
    crumbs: ({ params }) => [{ label: "Errors" }, { label: params.code }],
    render: ({ params }) => h(ErrorPage, { code: errorCodes.includes(params.code as ErrorCode) ? (params.code as ErrorCode) : "404" }),
  },
  ...errorCodes.map(
    (code): RouteDef => ({
      pattern: `/${code}`,
      title: `Error ${code}`,
      layout: "bare",
      auth: false,
      render: () => h(ErrorPage, { code: code, standalone: true }),
    }),
  ),
]

export type NavItem = {
  to: string
  label: string
  icon?: Component
  /** A count beside the label, from the store. Hidden at zero. */
  badge?: (state: State) => number
  /** Words the command menu also matches. */
  keywords?: string[]
  children?: NavItem[]
}

export type NavGroup = { label: string; items: NavItem[] }

export const nav: NavGroup[] = [
  {
    label: "Store",
    items: [
      { to: "/", label: "Dashboard", icon: LayoutGrid, keywords: ["home", "overview", "analytics"] },
      { to: "/orders", label: "Orders", icon: ShoppingBag, badge: unfulfilledCount, keywords: ["sales", "fulfil"] },
      { to: "/products", label: "Products", icon: Package, keywords: ["prints", "catalogue"] },
      { to: "/inventory", label: "Inventory", icon: Boxes, keywords: ["stock", "low stock", "sku", "adjust", "frames"] },
      { to: "/customers", label: "Customers", icon: Users, keywords: ["people", "buyers"] },
      { to: "/reviews", label: "Reviews", icon: Star, badge: reviewsWaiting, keywords: ["ratings", "stars", "feedback", "reply"] },
      { to: "/discounts", label: "Discounts", icon: TicketPercent, keywords: ["codes", "sale", "coupons", "promotions"] },
      { to: "/payouts", label: "Payouts", icon: Landmark, keywords: ["bank", "money", "stripe", "transfers", "balance"] },
    ],
  },
  {
    label: "Workspace",
    items: [
      { to: "/inbox", label: "Inbox", icon: Inbox, badge: inboxUnread, keywords: ["messages", "email", "chat", "support"] },
      { to: "/apps", label: "Apps", icon: Blocks, keywords: ["integrations", "stripe", "gmail", "connect"] },
    ],
  },
  {
    label: "Account",
    items: [
      {
        to: "/settings",
        label: "Settings",
        icon: Settings,
        children: [
          { to: "/settings", label: "Store details" },
          { to: "/settings/account", label: "Account" },
          { to: "/settings/appearance", label: "Appearance" },
          { to: "/settings/notifications", label: "Notifications" },
          { to: "/settings/team", label: "Team and roles" },
          { to: "/settings/billing", label: "Billing" },
        ],
      },
      { to: "/help", label: "Help", icon: CircleHelp, keywords: ["support", "faq", "questions", "shortcuts"] },
    ],
  },
]

/** The profile menu's account links, in order. Each shows once its page exists. */
export const accountLinks: NavItem[] = [
  { to: "/settings/account", label: "Profile", icon: UserRound },
  { to: "/settings/billing", label: "Billing", icon: CreditCard },
  { to: "/settings", label: "Settings", icon: Settings },
]
