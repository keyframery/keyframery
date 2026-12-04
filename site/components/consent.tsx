"use client"

/* Analytics consent for visitors in the EEA, the UK and Switzerland.

   - Google Analytics: the layout's inline script sets consent "denied" by default for those regions (Google decides
     the region from the IP) and re-applies a stored choice before `config`. This component only sends updates.
   - Microsoft Clarity: loaded from here, after the visitor's region is known. Elsewhere it loads with cookies, as
     before. In the region it loads cookieless until the visitor accepts, so nothing is stored before a choice.
   - Region: Cloudflare's /cdn-cgi/trace (`loc=`), which every proxied site answers without reaching the origin; the
     time zone is the fallback when that fails (local development, a blocked request).

   Everyone else never sees the banner. "Cookie settings" on /privacy reopens it for anyone. */

import Link from "next/link"
import * as React from "react"

import { Button } from "@/components/ui/button"

const REGION = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL",
  "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH",
])
const KEY = "kf-consent"
export const OPEN_CONSENT = "keyframery:consent-open"

type Choice = "granted" | "denied"

declare global {
  interface Window {
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] }
    gtag?: (...args: unknown[]) => void
  }
}

function stored(): Choice | null {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "null")
    return value?.choice === "granted" || value?.choice === "denied" ? value.choice : null
  } catch {
    return null
  }
}

async function inRegion(): Promise<boolean> {
  const forced = new URLSearchParams(window.location.search).get("consent-region")
  if (forced) return REGION.has(forced.toUpperCase())
  try {
    const response = await fetch("/cdn-cgi/trace", { cache: "no-store" })
    const loc = /^loc=([A-Z]{2})$/m.exec(await response.text())?.[1]
    if (loc) return REGION.has(loc)
  } catch { /* fall through to the time zone */ }
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""
  return zone.startsWith("Europe/") || zone === "Atlantic/Reykjavik" || zone === "Atlantic/Canary" || zone === "Atlantic/Madeira"
}

function clarityConsent(choice: Choice) {
  window.clarity?.("consentv2", { ad_Storage: "denied", analytics_Storage: choice })
}

function loadClarity(id: string) {
  if (document.getElementById("microsoft-clarity")) return
  const c = window as Window & { clarity?: Window["clarity"] }
  c.clarity = c.clarity || Object.assign((...args: unknown[]) => { (c.clarity!.q = c.clarity!.q || []).push(args) }, { q: [] as unknown[] })
  const script = document.createElement("script")
  script.id = "microsoft-clarity"
  script.async = true
  script.src = `https://www.clarity.ms/tag/${id}`
  document.head.appendChild(script)
}

export function Consent({ clarity }: { clarity: string | null }) {
  const [open, setOpen] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    const choice = stored()
    void inRegion().then((regional) => {
      if (cancelled) return
      if (clarity) {
        loadClarity(clarity)
        // Outside the region Clarity keeps its project default (cookies on). Inside, no cookies without a yes.
        if (regional) clarityConsent(choice ?? "denied")
      }
      if (regional && !choice) setOpen(true)
    })
    const reopen = () => setOpen(true)
    window.addEventListener(OPEN_CONSENT, reopen)
    return () => {
      cancelled = true
      window.removeEventListener(OPEN_CONSENT, reopen)
    }
  }, [clarity])

  const decide = (choice: Choice) => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ choice, at: new Date().toISOString().slice(0, 10) }))
    } catch { /* The choice still applies to this visit. */ }
    window.gtag?.("consent", "update", { analytics_storage: choice })
    clarityConsent(choice)
    setOpen(false)
  }

  if (!open) return null
  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="kf-consent-title"
      data-agent-hidden
      className="kf-consent fixed bottom-4 left-4 z-[60] w-[min(360px,calc(100vw-2rem))] rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg"
    >
      <p id="kf-consent-title" className="text-[13px] font-medium">Analytics cookies</p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
        May we use Google Analytics and Microsoft Clarity cookies to see which pages help and where the docs confuse people? Nothing is sold or
        used for ads. <Link href="/privacy" className="text-foreground underline underline-offset-4">Privacy</Link>
      </p>
      <div className="mt-3.5 grid grid-cols-2 gap-2">
        <Button size="sm" onClick={() => decide("denied")}>Decline</Button>
        <Button size="sm" onClick={() => decide("granted")}>Accept</Button>
      </div>
    </section>
  )
}

/** For /privacy: reopens the banner so anyone can change their answer. */
export function ConsentSettingsButton() {
  return (
    <Button size="sm" onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT))}>
      Cookie settings
    </Button>
  )
}
