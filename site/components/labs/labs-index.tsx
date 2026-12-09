/* /labs: every experiment, newest first. The newest is shown large; the rest sit two to a row beneath it.
   Each card is the thing itself on the same graphite stage its own page uses, so the index reads as a shelf of objects. */

import { ArrowRight } from "lucide-react"
import Link from "next/link"

import { cn } from "@/lib/utils"
import { LABS, labDate, labPath, type Lab } from "@site/lib/labs"

const STAGE = "bg-[#0d0d0e] bg-[radial-gradient(90%_140%_at_18%_0%,#2b2b2e_0%,#151517_48%,#0b0b0c_100%)]"

function LabCard({ lab, index, featured }: { lab: Lab; index: number; featured?: boolean }) {
  return (
    <Link
      href={labPath(lab)}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        STAGE,
      )}
    >
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 pt-4 text-[12.5px] leading-none font-medium tabular-nums sm:px-6 sm:pt-5">
        <span className="text-white/70">
          {String(index + 1).padStart(2, "0")}
          <span className="text-white/30"> · </span>
          {lab.name}
        </span>
        <time dateTime={lab.added} className="hidden text-white/40 sm:block">{labDate(lab)}</time>
      </div>
      {/* The render brings its own margin and its own soft shadow layer: shown edge to edge, that layer meets the card's edges and disappears. */}
      <div>
        {/* eslint-disable-next-line @next/next/no-img-element -- a transparent render shown at its own ratio */}
        <img
          src={lab.image.src}
          width={lab.image.width}
          height={lab.image.height}
          alt={lab.image.alt}
          loading={index === 0 ? "eager" : "lazy"}
          decoding="async"
          className="h-auto w-full transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] group-hover:scale-[1.012] motion-reduce:transition-none"
        />
      </div>
      <div
        className={cn(
          "mt-auto flex flex-col gap-4 border-t border-white/[0.08] px-5 py-5 sm:px-6",
          featured && "md:flex-row md:items-end md:justify-between md:gap-10",
        )}
      >
        <div className="min-w-0">
          <h2 className={cn("font-semibold tracking-tight text-white", featured ? "text-[22px] md:text-[26px]" : "text-[20px]")}>{lab.title}</h2>
          <p className="mt-2 max-w-[62ch] text-[15px] leading-relaxed text-pretty text-white/55">{lab.line}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <code className="rounded-lg bg-white/[0.06] px-3 py-2 font-mono text-[13px] whitespace-nowrap text-white/75 ring-1 ring-white/[0.08]">{lab.run}</code>
          <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-white">
            Open
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  )
}

export function LabsIndex() {
  const [newest, ...rest] = LABS
  return (
    <div className="mx-auto flex w-full max-w-[1180px] flex-col px-4 pt-14 pb-24 sm:px-6 md:pt-20">
      <header className="flex max-w-[760px] flex-col">
        <p className="text-[13px] font-medium text-muted-foreground">Labs</p>
        <h1 className="mt-4 text-[36px] leading-[1.05] font-semibold tracking-tight text-balance md:text-[54px]">
          Things your AI can pick up and use.
          <span className="text-muted-foreground"> One npx line each.</span>
        </h1>
        <p className="mt-5 max-w-[60ch] text-[17px] leading-relaxed text-pretty text-muted-foreground">
          Each lab is a UI SDK component you can try right here, and a small MCP server that hands the same controls to Claude, Cursor or
          Codex. It runs on your machine, and nothing goes through our servers.
        </p>
      </header>

      <section aria-label="Labs" className="mt-14 flex flex-col gap-6">
        {newest && <LabCard lab={newest} index={0} featured />}
        {rest.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2">
            {rest.map((lab, i) => <LabCard key={lab.slug} lab={lab} index={i + 1} />)}
          </div>
        )}
      </section>
    </div>
  )
}
