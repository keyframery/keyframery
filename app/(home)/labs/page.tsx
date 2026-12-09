import { LabsIndex } from "@site/components/labs/labs-index"
import { LABS, labPath } from "@site/lib/labs"
import { JsonLd, pageMetadata } from "@site/lib/seo"
import { SITE } from "@site/lib/shared"

export const metadata = pageMetadata({
  title: "Labs: things your AI can pick up and use",
  description:
    "Experiments built on UI SDK that you can try in the browser and hand to Claude, Cursor or any MCP client with one npx line. Starting with a guitar your AI can play and hear.",
  path: "/labs",
})

const data = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Keyframery Labs",
  url: `${SITE}/labs`,
  isPartOf: { "@id": `${SITE}/#website` },
  mainEntity: {
    "@type": "ItemList",
    itemListElement: LABS.map((lab, i) => ({ "@type": "ListItem", position: i + 1, name: lab.name, url: `${SITE}${labPath(lab)}` })),
  },
}

export default function Page() {
  return (
    <>
      <JsonLd data={data} />
      <LabsIndex />
    </>
  )
}
