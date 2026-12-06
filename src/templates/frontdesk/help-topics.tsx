"use client"

import { Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"

import type { HelpCategory } from "./data"
import { translate, useLanguage, useT } from "./i18n"
import { icon } from "./kit"
import { useRouter } from "./router"

export function HelpSearch({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <InputGroup className="max-w-xl bg-background [--input-group-height:2.75rem]">
      <InputGroupAddon><Search {...icon} /></InputGroupAddon>
      <InputGroupInput type="search" aria-label={label} placeholder={`${label}…`} value={value} onChange={(event) => onChange(event.target.value)} />
    </InputGroup>
  )
}

export function TopicButtons({ topics, selected }: { topics: HelpCategory[]; selected: string | null }) {
  const t = useT()
  const language = useLanguage()
  const router = useRouter()
  return (
    <div role="group" aria-label={t("Browse by topic")} className="flex flex-wrap gap-2">
      {[{ id: null, name: t("All topics") }, ...topics].map(({ id, name }) => (
        <Button
          key={id ?? "all"}
          size="sm"
          variant={selected === id ? "primary" : "default"}
          aria-pressed={selected === id}
          className="min-h-8"
          onClick={() => router.setQuery({ topic: id, question: null }, { replace: false })}
        >
          {translate(language, name)}
        </Button>
      ))}
    </div>
  )
}

export function matchesHelp(query: string, ...fields: string[]) {
  const words = query.toLocaleLowerCase().trim().split(/\s+/)
  const text = fields.join(" ").toLocaleLowerCase().replace(/<[^>]*>/g, " ")
  return words.every((word) => text.includes(word))
}
