import { Suspense } from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import Script from "next/script"

import { PageViews } from "@site/components/page-views"
import { SiteProvider } from "@site/components/provider"
import { JsonLd, SITE_IMAGE, siteData } from "@site/lib/seo"
import { Consent } from "@site/components/consent"
import { isProductionDeploy } from "@site/lib/hosting"
import { SITE } from "@site/lib/shared"

import "./globals.css"

const sans = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" })
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", preload: false, display: "swap" })

// Pages set their own title, description, canonical URL and social tags (site/lib/seo.tsx); these are the site-wide defaults.
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Keyframery: the component library for UI SDK", template: "%s | Keyframery" },
  description: "Open-source components built on UI SDK, animated in plain CSS. Agent view shows what AI agents read on every component page.",
  applicationName: "Keyframery",
  authors: [{ name: "Briyan Hingrajiya" }],
  creator: "Briyan Hingrajiya",
  robots: { index: true, follow: true, "max-snippet": -1, "max-image-preview": "large", "max-video-preview": -1 },
  openGraph: { type: "website", siteName: "Keyframery", url: SITE, images: SITE_IMAGE },
  twitter: { card: "summary_large_image", creator: "@briyan_dev", images: SITE_IMAGE },
}

/** Microsoft Clarity (heatmaps and session recordings) runs on production only, with the project ID from the host. */
const clarityId = isProductionDeploy ? process.env.CLARITY_PROJECT_ID?.trim() : undefined
/* Google's consent mode: analytics cookies wait for a yes in the EEA, the UK and Switzerland (Google picks the region
   from the IP), and a stored answer from the banner (site/components/consent.tsx) applies before the first hit. */
const consentRegions = ["AT","BE","BG","HR","CY","CZ","DK","EE","FI","FR","DE","GR","HU","IE","IT","LV","LT","LU","MT","NL","PL","PT","RO","SK","SI","ES","SE","IS","LI","NO","GB","CH"]
const analyticsConsent = `gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',region:${JSON.stringify(consentRegions)}});gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});try{var kfc=JSON.parse(localStorage.getItem('kf-consent')||'null');if(kfc&&(kfc.choice==='granted'||kfc.choice==='denied'))gtag('consent','update',{analytics_storage:kfc.choice});}catch(e){}`
const clarity = clarityId && /^[a-z0-9]{1,32}$/i.test(clarityId) ? clarityId : null

/* Applied before the first paint: the motion style the visitor picked last time. */
const boot = `try{var m=localStorage.getItem("kf-motion-style");if(m&&/^(subtle|calm|springy|snappy|playful)$/.test(m))document.documentElement.setAttribute("data-motion",m)}catch(e){}`

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body className="flex min-h-screen flex-col" suppressHydrationWarning>
        <JsonLd data={siteData()} />
        <SiteProvider>{children}</SiteProvider>
        <Suspense fallback={null}>
          <PageViews />
        </Suspense>
        <Consent clarity={clarity} />
        {isProductionDeploy && (
          <>
            <Script id="google-tag-loader" src="https://www.googletagmanager.com/gtag/js?id=G-R8KDF02XF8" strategy="lazyOnload" />
            <Script id="google-analytics" strategy="lazyOnload">
              {`window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}window.gtag = gtag;${analyticsConsent}gtag('js', new Date());gtag('config', 'G-R8KDF02XF8');`}
            </Script>
          </>
        )}
      </body>
    </html>
  )
}
