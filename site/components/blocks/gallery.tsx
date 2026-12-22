"use client"

import { ArrowRight, Search } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { blockCategories, blocks } from "@site/lib/blocks"
import { BlockFrame, useBlockTheme } from "./frame"
import "../interactions/gallery.css"
import "./blocks.css"

const categories = ["All", ...blockCategories.map(c => c.name)]
const anchor = (name: string) => name.toLowerCase().replaceAll(" ", "-")

export function BlockGallery() {
  const [category, setCategory] = useState("All")
  const [search, setSearch] = useState("")
  const theme = useBlockTheme()
  const filtered = blocks.filter(b => (category === "All" || b.category === category) &&
    [b.title,b.slug,b.caption,b.category].join(" ").toLowerCase().includes(search.toLowerCase().trim()))
  return (
    <div className="kf-interaction-grid kb not-prose">
      {blockCategories.length > 1 && <div className="kb-filters">
        <div role="group" aria-label="Filter blocks">
          {categories.map(name => (
            <Button key={name} variant="ghost" size="sm" aria-pressed={category === name} onClick={() => setCategory(name)}>
              {name} <small>{name === "All" ? blocks.length : blocks.filter(b => b.category === name).length}</small>
            </Button>
          ))}
        </div>
        <label><Search size={15} /><Input type="search" aria-label="Search blocks" placeholder="Search blocks" value={search}
          onChange={event => setSearch(event.currentTarget.value)} /></label>
      </div>}
      {blockCategories.filter(({ name }) => filtered.some(b => b.category === name)).map(({ name, about }) => (
        <section key={name} className="kb-group" aria-labelledby={anchor(name)}>
          <header><h2 id={anchor(name)}>{name}</h2><p>{about}</p></header>
          <div className="ig-cards">
            {filtered.filter(b => b.category === name).map(block => (
              <Link href={"/docs/blocks/" + block.slug} key={block.slug} prefetch={false} className="ig-study kb-tile">
                <div className="ig-frame kb-poster" data-block={block.slug} inert>
                  <BlockFrame block={block} theme={theme} />
                </div>
                <div className="ig-label">
                  <small>{String(blocks.indexOf(block) + 1).padStart(2, "0")}</small>
                  <div><strong>{block.title}</strong><span>{block.caption}</span></div>
                  <ArrowRight size={16} />
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
      {!filtered.length && <div className="kb-empty" role="status">No matching blocks.
        <Button variant="default" onClick={() => { setCategory("All"); setSearch("") }}>Clear filters</Button>
      </div>}
    </div>
  )
}
