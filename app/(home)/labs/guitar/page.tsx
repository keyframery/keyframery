import { GuitarLabPage } from "@site/components/labs/guitar-page"
import { JsonLd, pageMetadata } from "@site/lib/seo"
import { SITE } from "@site/lib/shared"

export const metadata = pageMetadata({
  title: "Guitar: a guitar your AI can play over MCP · Labs",
  description:
    "A real-sounding guitar in your browser that Claude, Cursor or any MCP client can play, tune and hear. Run npx keyframery guitar and ask your AI for a song.",
  path: "/labs/guitar",
})

const data = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Keyframery Labs Guitar",
  url: `${SITE}/labs/guitar`,
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Any",
  description: "An MCP server and UI SDK component: a guitar that AI agents play in the browser and hear back.",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  isPartOf: { "@id": `${SITE}/#website` },
}

export default function Page() {
  return (
    <>
      <JsonLd data={data} />
      <GuitarLabPage />
    </>
  )
}
