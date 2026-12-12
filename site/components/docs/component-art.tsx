import { Check, ChevronDown, MapPin, MousePointer2, Search } from "lucide-react"
import Image from "next/image"

// These non-interactive product scenes live inside links. Keep the demos and
// their focusable controls on the detail page, where visitors can use them.
export function ComponentArt({ slug }: { slug: string }) {
  return (
    <span aria-hidden className="kf-specimen" data-art={slug}>
      {slug === "button" && (
        <>
          <Image src="/demo/coast-3.jpg" alt="" loading="eager" fill sizes="(max-width: 768px) 100vw, 420px" className="object-cover" />
          <span className="kf-specimen-key">
            Explore the coast
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="size-4">
              <path d="M6 4L10 8" /><path d="M10 8L6 12" />
            </svg>
          </span>
        </>
      )}
      {slug === "data-table" && (
        <span className="kf-specimen-list">
          <span className="flex items-center justify-between border-b px-3 py-2.5">Team access <ChevronDown className="size-3.5" /></span>
          {["Sofia Liu", "Ken Flores", "Amara Cole"].map((name, i) => (
            <span key={name} className="flex items-center gap-2 border-b px-3 py-2 last:border-0">
              <Image src={`/demo/face-${i + 1}.jpg`} alt="" width={22} height={22} className="size-[22px] rounded-full object-cover" />
              {name}
              <span className="ms-auto text-[11px] text-muted-foreground">{i === 0 ? "Admin" : "Editor"}</span>
            </span>
          ))}
        </span>
      )}
      {slug === "chart" && (
        <span className="kf-specimen-report">
          <span className="flex items-baseline gap-2"><span className="text-2xl font-semibold tracking-tight">$28,450</span><span className="text-emerald-300">+12.6%</span></span>
          <span className="mt-6 flex h-[96px] items-end justify-between gap-1 border-b border-white/20 pb-px">
            {[31, 48, 39, 64, 50, 80, 68, 75, 55, 72, 98, 85].map((height, i) => (
              <span key={i} className="kf-specimen-bar" style={{ height: height + "%", transitionDelay: i * 10 + "ms" }} />
            ))}
          </span>
        </span>
      )}
      {slug === "event-calendar" && (
        <span className="kf-specimen-schedule">
          <span>Design review</span><span>Planning</span><span>Sync</span>
        </span>
      )}
      {slug === "agent-pointer" && (
        <span className="kf-specimen-target">
          <span className="flex items-center gap-2"><Check className="size-4" /> Apply changes</span>
          <span className="kf-specimen-pointer">
            <MousePointer2 className="absolute -top-4 -left-4 size-6 fill-current stroke-white" />Agent
          </span>
        </span>
      )}
      {slug === "autocomplete" && (
        <>
          <Image src="/demo/lake.jpg" alt="" fill sizes="(max-width: 768px) 100vw, 420px" className="object-cover" />
          <span className="kf-specimen-list">
            <span className="flex items-center gap-2 border-b p-2.5"><Search className="size-3.5" />San</span>
            <span className="block p-1">
              {["San Francisco", "San Diego", "San Jose"].map(name => (
                <span key={name} className="flex items-center gap-2 rounded-md px-2 py-1.5"><MapPin className="size-3.5 opacity-50" />{name}</span>
              ))}
            </span>
          </span>
        </>
      )}
    </span>
  )
}
