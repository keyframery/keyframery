import { Info, Lightbulb } from "lucide-react"
import type * as React from "react"

import { cn } from "@/lib/utils"

export function Note({
  title,
  tone = "recommend",
  className,
  children,
}: {
  title?: string
  tone?: "recommend" | "info"
  className?: string
  children: React.ReactNode
}) {
  const Icon = tone === "recommend" ? Lightbulb : Info
  return (
    <aside data-tone={tone} className={cn("not-prose kf-article-note", className)}>
      <Icon aria-hidden className="size-[17px]" />
      <div>{title && <strong>{title} </strong>}{children}</div>
    </aside>
  )
}
