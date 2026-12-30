import { Inter } from "next/font/google"

import { ForceDark } from "@site/components/landing/scenes"
import { Agents, ByHand, Closing, Faq, Frameworks, Hero, Moves, Skill, Styles, Templates, WhatItIs } from "@site/components/landing/sections"
import { entries } from "@site/lib/catalog"
import product from "../../content/product.json"
import { JsonLd, pageMetadata, projectData } from "@site/lib/seo"

// Inter with optical sizing: the Display cut at headline sizes. Only the landing uses it.
const display = Inter({ subsets: ["latin"], axes: ["opsz"], variable: "--font-lp-display", display: "swap" })

/* Both come from content/product.json, the one description of Keyframery that the README, package.json
   and funding.json are stamped from too. */
const description = `${product.name} is ${product.tagline.replace(/^The /, "the ").replace(/\.$/, "")}: ${entries.length} components. ${product.summary}`

/** The search snippet: Google cuts descriptions at about 155 characters, and product.json keeps it within 160. No counts. */
// The search snippet leads with what people search for ("shadcn components", Ubersuggest 9 Dec 2026); the page itself keeps product.description.
const metaDescription = "Free animated shadcn components for React, Vue, Svelte, Solid and Web Components. Built on Vercel’s UI SDK with CSS motion, Agent view and free admin templates."

export const metadata = pageMetadata({ absolute: "Keyframery: Free Animated Shadcn Components for UI SDK", description: metaDescription, path: "/" })

export default function Page() {
  return (
    <div className={`lp dark ${display.variable} flex flex-1 flex-col`}>
      {/* Runs while the HTML is still being read, so the navbar and popups are dark from the first paint. ForceDark covers arriving by a link. */}
      <script dangerouslySetInnerHTML={{ __html: 'document.body.classList.add("dark")' }} />
      <ForceDark />
      <JsonLd data={projectData(description)} />
      <Hero />
      <Agents />
      <WhatItIs />
      <Frameworks />
      <Moves />
      <Styles />
      <Templates />
      <Skill />
      <ByHand />
      <Faq />
      <Closing />
    </div>
  )
}
