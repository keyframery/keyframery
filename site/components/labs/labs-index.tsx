/* The newest lab leads at full width. Each preview uses the render and graphite stage of the real instrument. */
import { ArrowRight, FlaskConical, Terminal } from "lucide-react"
import Link from "next/link"

import { cn } from "@/lib/utils"
import { LABS, labDate, labPath, type Lab } from "@site/lib/labs"

import "./labs.css"

function LabCard({ lab, index, featured }: { lab: Lab; index: number; featured?: boolean }) {
  return (
    <Link
      href={labPath(lab)}
      className={cn(
        "lab-card grid items-center gap-6 rounded-2xl outline-offset-4 focus-visible:outline-2 focus-visible:outline-cut",
        featured && "md:grid-cols-[minmax(0,1.8fr)_minmax(320px,1fr)] lg:gap-12",
      )}
    >
      <div className="ed-frame">
        <div className="overflow-hidden rounded-[11px] bg-[#0d0d0e] bg-[radial-gradient(90%_140%_at_18%_0%,#2b2b2e_0%,#151517_48%,#0b0b0c_100%)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- a transparent render shown at its own ratio */}
          <img
            src={lab.image.src}
            width={lab.image.width}
            height={lab.image.height}
            alt={lab.image.alt}
            loading={index === 0 ? "eager" : "lazy"}
            decoding="async"
            className="h-auto w-full"
          />
        </div>
      </div>
      <div className="min-w-0">
        <div className="ed-dateline tabular-nums">
          <span>{String(index + 1).padStart(2, "0")} · {lab.name}</span>
          <time dateTime={lab.added} className="ml-auto">{labDate(lab)}</time>
        </div>
        <h2 className="mt-4">{lab.title}</h2>
        <p className="mt-3 max-w-[56ch] text-[16px] leading-relaxed text-pretty text-muted-foreground">{lab.line}</p>
        <div className="mt-6 flex flex-wrap items-center gap-2 sm:gap-3">
          <code className="inline-flex items-center gap-2 rounded-[10px] border border-[var(--ed-line)] bg-[var(--ed-panel)] px-2 py-2.5 font-mono text-[12px] min-[370px]:px-3 min-[370px]:text-[13px]">
            <Terminal aria-hidden className="size-3.5 text-muted-foreground max-[370px]:hidden" />
            {lab.run}
          </code>
          <span className="lab-open inline-flex h-[42px] items-center gap-2 rounded-[10px] px-3 text-sm sm:px-4 font-medium text-white">
            Open
            <ArrowRight className="size-4" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  )
}

export function LabsIndex() {
  const [newest, ...rest] = LABS
  return (
    <div className="kf-ed kf-labs">
      <header className="lab-header">
        <p className="lab-crumb"><FlaskConical aria-hidden />Labs</p>
        <h1>
          Things your AI can pick up and use.
          <span className="text-muted-foreground"> One npx line each.</span>
        </h1>
        <p className="lab-lede">
          Each lab is a UI SDK component you can try right here, and a small MCP server that hands the same controls to Claude, Cursor or
          Codex. It runs on your machine, and nothing goes through our servers.
        </p>
      </header>

      <section aria-label="Labs" className="grid gap-14 border-t border-[var(--ed-line)] pt-8 md:pt-12">
        {newest && <LabCard lab={newest} index={0} featured />}
        {rest.length > 0 && (
          <div className="grid gap-x-6 gap-y-12 md:grid-cols-2">
            {rest.map((lab, i) => <LabCard key={lab.slug} lab={lab} index={i + 1} />)}
          </div>
        )}
      </section>
    </div>
  )
}
