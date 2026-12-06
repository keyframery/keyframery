"use client"

import type * as React from "react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { CheckoutPage } from "./checkout"
import { fill } from "./format"
import { FrontLandingPage } from "./front-landing"
import { HelpArticlePage, HelpCenterPage } from "./help-center"
import { useLanguage, useT } from "./i18n"
import { WorkspaceMark } from "./kit"
import { PricingPage } from "./pricing"
import { linkProps, useRouter, type RouteDef } from "./router"

const frontNav = [
  { label: "Features", to: "/front", hash: "features" },
  { label: "Pricing", to: "/front/pricing" },
  { label: "Help center", to: "/front/help-center" },
] as const

const footerGroups = [
  { label: "Product", links: [
    { label: "Features", to: "/front", hash: "features" },
    { label: "Pricing", to: "/front/pricing" },
    { label: "Open the demo workspace", to: "/" },
  ] },
  { label: "Resources", links: [
    { label: "Help center", to: "/front/help-center" },
    { label: "Set up your first clinic", to: "/front/help-center/set-up-your-clinic", lang: "en" },
    { label: "Connect an external calendar", to: "/front/help-center/connect-a-calendar", lang: "en" },
  ] },
  { label: "Account", links: [
    { label: "Sign in", to: "/sign-in" },
    { label: "Create an account", to: "/sign-up" },
    { label: "Terms", to: "/terms" },
  ] },
] as const

const languageLinks = [
  ["en", "English"],
  ["es", "Español"],
  ["ar", "العربية"],
] as const

const width = "mx-auto w-full max-w-[74rem] px-5 sm:px-8"
const textLink = "rounded-[4px] outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"

/** A link inside the public site. A section link (`hash`) jumps within the landing page. */
function FrontLink({ to, hash, className, children, ...rest }: { to: string; hash?: string; className?: string; children: ReactNode } & React.ComponentProps<"a">) {
  const router = useRouter()
  if (hash) return <a href={`${router.href(to)}#${hash}`} className={className} {...rest}>{children}</a>
  return <a {...linkProps(router, to)} className={className} {...rest}>{children}</a>
}

function FrontFrame({ children }: { children: ReactNode }) {
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const active = (to: string) => to !== "/front" && (router.path === to || router.path.startsWith(`${to}/`))
  return (
    <div data-frontdesk-public="" className="flex min-h-svh flex-col [--fd-section:1.75rem]">
      <div className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:start-4 focus-within:top-4 focus-within:z-50">
        <Button variant="primary" render={<a href="#fd-front-main" />}>{t("Skip to content")}</Button>
      </div>
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
        <div className={cn(width, "flex h-14 items-center gap-4 sm:h-16 sm:gap-8")}>
          <a {...linkProps(router, "/front")} className="-ms-1 flex shrink-0 items-center gap-2.5 rounded-[10px] px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <WorkspaceMark />
            <span className="text-[16px] font-semibold tracking-tight">Larkspur</span>
          </a>
          <nav aria-label={t("Public site navigation")} className="hidden items-center gap-1 md:flex">
            {frontNav.map((item) => (
              <FrontLink key={item.label} to={item.to} hash={"hash" in item ? item.hash : undefined} aria-current={active(item.to) ? "page" : undefined}
                className={cn("rounded-[8px] px-3 py-1.5 text-[14px] font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:text-foreground")}>
                {t(item.label)}
              </FrontLink>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
            <Button variant="ghost" className="bg-none! shadow-none!" render={<a {...linkProps(router, "/sign-in")} />}>{t("Sign in")}</Button>
            <Button variant="primary" render={<a {...linkProps(router, "/sign-up")} />}>{t("Get started")}</Button>
          </div>
        </div>
        <nav aria-label={t("Public site sections")} className={cn(width, "-mt-1 flex gap-1 overflow-x-auto pb-2 md:hidden")}>
          {frontNav.map((item) => (
            <FrontLink key={item.label} to={item.to} hash={"hash" in item ? item.hash : undefined} aria-current={active(item.to) ? "page" : undefined}
              className="shrink-0 rounded-[8px] px-2.5 py-1.5 text-[13px] font-medium text-muted-foreground outline-none first:-ms-2.5 focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-muted aria-[current=page]:text-foreground">
              {t(item.label)}
            </FrontLink>
          ))}
        </nav>
      </header>
      <main id="fd-front-main" tabIndex={-1} className={cn(width, "flex-1 pt-10 pb-20 outline-none sm:pt-16 sm:pb-28")}>
        {children}
      </main>
      <footer className="border-t border-border bg-muted/30">
        <div className={cn(width, "grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:grid-cols-3 lg:grid-cols-[1.4fr_repeat(3,1fr)]")}>
          <div className="col-span-2 flex flex-col items-start gap-3 sm:col-span-3 lg:col-span-1">
            <a {...linkProps(router, "/front")} className="-ms-1 flex items-center gap-2.5 rounded-[10px] px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <WorkspaceMark size="sm" />
              <span className="text-[15px] font-semibold tracking-tight">Larkspur</span>
            </a>
            <p className="max-w-[18rem] text-[13px] leading-relaxed text-muted-foreground">{t("Scheduling software for clinic front desks and the care networks they belong to.")}</p>
          </div>
          {footerGroups.map((group) => (
            <nav key={group.label} aria-label={t(group.label)} className="flex flex-col gap-3">
              <h2 className="text-[13px] font-semibold">{t(group.label)}</h2>
              <ul className="flex flex-col gap-2.5 text-[13px] text-muted-foreground">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <FrontLink to={link.to} hash={"hash" in link ? link.hash : undefined} lang={"lang" in link && language !== "en" ? link.lang : undefined} className={textLink}>
                      {"lang" in link ? link.label : t(link.label)}
                    </FrontLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className={width}><div className="flex flex-col-reverse gap-4 border-t border-border py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-muted-foreground"><bdi dir="ltr">{fill(t("© 2026 {company}"), { company: "Larkspur" })}</bdi> · {t("A sample company for the Frontdesk template.")}</p>
          <nav aria-label={t("Choose a language")} className="-ms-2 flex flex-wrap gap-1">
            {languageLinks.map(([locale, name]) => {
              const query = new URLSearchParams(router.query)
              query.set("lang", locale)
              return (
                <a key={locale} {...linkProps(router, `${router.path}?${query}`)} hrefLang={locale} lang={locale}
                  aria-current={language === locale ? "true" : undefined}
                  className="rounded-[8px] px-2 py-1 text-[13px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=true]:bg-muted aria-[current=true]:font-medium aria-[current=true]:text-foreground">
                  {name}
                </a>
              )
            })}
          </nav>
        </div></div>
      </footer>
    </div>
  )
}

export const frontPagesRoutes: RouteDef[] = [
  { pattern: "/front", title: "Larkspur", layout: "bare", render: () => <FrontFrame><FrontLandingPage /></FrontFrame> },
  { pattern: "/front/pricing", title: "Pricing", layout: "bare", render: () => <FrontFrame><PricingPage publicPage /></FrontFrame> },
  { pattern: "/front/help-center", title: "Help center", layout: "bare", render: () => <FrontFrame><HelpCenterPage publicPage /></FrontFrame> },
  { pattern: "/front/help-center/:id", title: "Article", layout: "bare", render: ({ params }) => <FrontFrame><HelpArticlePage key={params.id} id={params.id} publicPage /></FrontFrame> },
  { pattern: "/front/checkout", title: "Checkout", layout: "bare", render: () => <FrontFrame><CheckoutPage publicPage /></FrontFrame> },
]
