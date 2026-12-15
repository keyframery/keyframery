import { DM_Sans, Figtree, Manrope } from "next/font/google"

import { CreatePage } from "@site/components/create/create-page"
import { JsonLd, pageMetadata } from "@site/lib/seo"
import { SITE } from "@site/lib/shared"

export const metadata = pageMetadata({
  title: "Create a theme preset for UI SDK components",
  description:
    "Preview colours, corners, fonts and motion on live Keyframery components, then install your preset in React, Vue, Svelte or Solid with one command.",
  path: "/create",
})

/* The preview can show these fonts; Inter (fontsource) and Geist (the site's font) are already loaded.
   Only fetched when a visitor picks one. */
const figtree = Figtree({ subsets: ["latin"], variable: "--font-kf-figtree", display: "swap", preload: false })
const manrope = Manrope({ subsets: ["latin"], variable: "--font-kf-manrope", display: "swap", preload: false })
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-kf-dm-sans", display: "swap", preload: false })

const data = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Keyframery Create",
  url: `${SITE}/create`,
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Any",
  description: "Build a theme for Keyframery components in React, Vue, Svelte or Solid. One preset code holds the colours, radius, font and motion.",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  isPartOf: { "@id": `${SITE}/#website` },
}

export default function Page() {
  return (
    <div className={`${figtree.variable} ${manrope.variable} ${dmSans.variable} flex flex-1 flex-col`}>
      <JsonLd data={data} />
      <CreatePage />
    </div>
  )
}
