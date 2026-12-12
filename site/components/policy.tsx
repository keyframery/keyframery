import "./blog/editorial.css"

/** The frame for the privacy and terms pages: a title, the effective date, and plain sections. */
export function Policy({ title, effective, children }: { title: string; effective: string; children: React.ReactNode }) {
  return (
    <div className="kf-ed ed-legal grid items-start gap-10 lg:grid-cols-[1fr_minmax(0,700px)] lg:gap-16">
      <header className="lg:sticky lg:top-24">
        <h1>{title}</h1>
        <p className="mt-4 text-sm text-muted-foreground">Effective {effective}</p>
      </header>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export function PolicySection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-4 [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_b]:font-medium [&_b]:text-foreground [&_li]:pl-1 [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-2 [&_ul]:pl-5">
      <h2 className="text-[23px]">{title}</h2>
      {children}
    </section>
  )
}
