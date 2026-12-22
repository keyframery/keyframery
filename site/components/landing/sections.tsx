import { ArrowUpRight, Check } from "lucide-react"
import Link from "next/link"

import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/ui/accordion"
import { cn } from "@/lib/utils"
import { AgentPromptButton } from "@site/components/agent-prompt-button"
import { INSTALL_ONE, PLUGIN } from "@site/lib/agent"
import { entries, entry } from "@site/lib/catalog"
import { interactions } from "@site/lib/interactions"
import { WORKS_WITH } from "@site/lib/logos"
import { faqData, JsonLd } from "@site/lib/seo"
import { templates } from "@site/lib/templates"
import { uiFrameworks } from "@site/lib/ui-frameworks"
import product from "../../../content/product.json"

import { AskFilm } from "./ask-film"
import { FrameworkStage } from "./frameworks"
import { HeroTour } from "./hero-tour"
import { MovesExplorer } from "./moves"
import { SameClick, StylePicker, StyleScene, StyleSnippet } from "./scenes"
import { CopyLines, SkillTerminal } from "./skill-terminal"

const wrap = "mx-auto w-full max-w-[1200px] px-4 sm:px-6"
const code = "font-mono text-[0.9em] text-[var(--lp-ink)]"
const section = "lp-sec scroll-mt-20"

/* Every section opens the same way: a title, a short description under it, and at most one action beside them. */
function Heading({ id, title, children, aside, className }: { id: string; title: React.ReactNode; children?: React.ReactNode; aside?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("grid gap-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-12", className)}>
      <div className="min-w-0">
        <h2 id={id} className="lp-display lp-h2">
          {title}
        </h2>
        {children && <p className="lp-lede">{children}</p>}
      </div>
      {aside && <div className="flex flex-wrap items-center gap-x-6 gap-y-3 lg:justify-end lg:pb-1">{aside}</div>}
    </div>
  )
}

/* A link that leaves the section. */
function Out({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link prefetch={false} href={href} className={cn("lp-link inline-flex items-center gap-1 text-[14.5px] font-medium", className)}>
      {children}
      <ArrowUpRight aria-hidden="true" className="size-3.5" />
    </Link>
  )
}

/* ---------------------------------------------------------------- Hero: a short promise, then the work itself */

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative -mt-14 overflow-hidden bg-[var(--lp-bg)]">
      <div className={cn(wrap, "flex flex-col items-center pt-[84px] text-center sm:pt-[90px]")}>
        <h1 id="hero-title" className="lp-display text-[34px] leading-[1.04] text-balance text-white min-[380px]:text-[38px] sm:text-[54px] lg:text-[64px]">
          The component library for UI&nbsp;SDK.
        </h1>
        <p className="mt-4 max-w-[58ch] text-[16px] leading-[1.55] text-pretty text-white/70 sm:text-[17px]">
          {entries.length} free components with motion built in. Works with React, Vue, Svelte and Solid, and AI agents can use every one.
        </p>
        <div className="mt-5 flex w-full flex-col items-center justify-center gap-2.5 sm:w-auto sm:flex-row">
          <AgentPromptButton label="Copy prompt for your agent" className="lp-btn lp-btn-primary w-full border-0 sm:w-auto" />
          <Link prefetch={false} href="/docs/components" className="lp-btn lp-btn-quiet w-full sm:w-auto">
            Browse components
          </Link>
        </div>
      </div>

      <div className="lp-rise mt-6 sm:mt-7">
        {/* Keeps the outline in order: the pieces on the board carry their own names. */}
        <h2 className="sr-only">A tour of the library: the Waitlist ticket, {interactions.length - 3} interactions, Agent Pointer and Approval, live</h2>
        <HeroTour />
      </div>

      <div className={cn(wrap, "mt-10 flex flex-col items-center gap-5 pb-8")}>
        <p className="text-[13px] lp-muted">Works with the stack you already have</p>
        <ul aria-label="Works with" className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-[15px] font-medium text-white/70">
          {WORKS_WITH.map((tool) => (
            <li key={tool.name} className="inline-flex items-center gap-2">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 fill-current">
                <path d={tool.path} />
              </svg>
              {tool.name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- Agents: a request, carried out while you watch */

const AGENT_FACTS = [
  {
    t: "You can see where it is",
    b: "Agent Pointer draws the agent's cursor on the page and says what it is working on, so nothing happens out of sight. Take over whenever you like.",
    href: "/docs/components/agent-pointer",
    link: "Agent Pointer",
  },
  {
    t: "It asks before it changes anything",
    b: "Approval puts a refund, a deletion or a stock change in front of a person first. Approve it, decline it, or ask why.",
    href: "/docs/components/approval",
    link: "Approval",
  },
  {
    t: "One press puts it back",
    b: "The template keeps a checkpoint for every task, so a finished job can be undone as a whole.",
    href: "/docs/templates/backroom",
    link: "How Ask is built",
  },
]

export function Agents() {
  return (
    <section id="agents" aria-labelledby="agents-title" className={cn(wrap, section)}>
      <Heading
        id="agents-title"
        title="Ask in plain words. Watch it get done."
        aside={
          <>
            <Link prefetch={false} href="/templates/backroom?ask=1" className="lp-btn lp-btn-primary">
              Try it live
            </Link>
            <Out href="/docs/templates/backroom">Backroom docs</Out>
          </>
        }
      >
        An AI agent can read and operate every Keyframery component through UI SDK. Here a request typed on a phone is carried out in
        Backroom, the store admin template: the agent opens Inventory, finds the print, fills in the form, and waits for an OK before
        anything is saved.
      </Heading>
      <div className="mt-10 md:mt-12">
        <AskFilm>
          Recorded in the Backroom template. There, Ask opens as a panel beside the page. It is drawn as a phone here so both fit in one picture.
        </AskFilm>
      </div>
      <ul className="mt-12 grid gap-x-10 gap-y-9 md:grid-cols-3">
        {AGENT_FACTS.map((fact) => (
          <li key={fact.t} className="lp-rule">
            <h3 className="text-[17px] font-semibold tracking-tight">{fact.t}</h3>
            <p className="mt-2 text-[14.5px] leading-relaxed lp-muted">{fact.b}</p>
            <Out href={fact.href} className="mt-4">
              {fact.link}
            </Out>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ---------------------------------------------------------------- What it is, in one look */

export function WhatItIs() {
  return (
    <section id="see" aria-labelledby="see-title" className={cn(wrap, section)}>
      <Heading id="see-title" title="UI SDK does the behaviour. Keyframery does the rest.">
        UI SDK is a library of behaviours: keyboard, focus, selection and a bridge that lets AI agents read and use your UI. Keyframery is
        the component library on top. Explore the{" "}
        <Link prefetch={false} href="/docs/ui-sdk" className="lp-link">
          UI SDK component examples
        </Link>{" "}
        or compare the same click below. New to UI SDK?{" "}
        <Link prefetch={false} href="/blog/what-is-vercel-ui-sdk" className="lp-link">
          Read what Vercel&apos;s UI SDK is and how to animate it
        </Link>
        .
      </Heading>
      <div className="mt-10 md:mt-12">
        <SameClick />
      </div>
      <div className="mt-12 grid gap-7 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-center lg:gap-14">
        <div>
          <h3 className="lp-display text-[24px] leading-[1.15] md:text-[28px]">Already on UI SDK? Change one line.</h3>
          <p className="mt-3 text-[15.5px] leading-relaxed text-pretty lp-muted">
            Each component ships a primitive with the same parts and props as its UI SDK original. Your markup, props and class names stay.
          </p>
          <Out href="/docs/swap-the-import" className="mt-4">
            Swap the import
          </Out>
        </div>
        <pre tabIndex={0} aria-label="The import line, before and after" className="lp-diff">
          <span data-line="out">
            <span aria-hidden="true">-</span> import {"{ Tabs }"} from &quot;@ui-sdk/react/tabs&quot;
          </span>
          <span data-line="in">
            <span aria-hidden="true">+</span> import {"{ Tabs }"} from &quot;@/components/keyframery/primitives/tabs&quot;
          </span>
        </pre>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- Four frameworks, one of them running */

const frameworks = uiFrameworks.filter((item) => item.supported)

export function Frameworks() {
  return (
    <section id="frameworks" aria-labelledby="frameworks-title" className={cn(wrap, section)}>
      <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-16">
        <div className="min-w-0">
          <h2 id="frameworks-title" className="lp-display lp-h2">
            React, Vue, Svelte and Solid. Each in its own code.
          </h2>
          <p className="lp-lede">
            The components and interactions ship four times, as real source for each framework, and each framework&apos;s CLI copies it into
            your project. Pick one: the demo reloads as that build and the command changes with it.
          </p>
          <dl className="mt-8">
            {frameworks.map((item) => (
              <div key={item.name} className="flex items-baseline gap-4 border-t border-[var(--lp-line)] py-3 last:border-b">
                <dt className="flex w-[6.5rem] shrink-0 items-center gap-2.5 text-[15px] font-medium">
                  <svg viewBox={item.viewBox} aria-hidden="true" className="size-4 fill-current">
                    {item.paths.map((d) => (
                      <path key={d.slice(0, 24)} d={d} />
                    ))}
                  </svg>
                  {item.name}
                </dt>
                <dd className="min-w-0 text-[14px] lp-muted">{product.frameworks.find((f) => f.name === item.name)?.targets?.join(", ")}</dd>
              </div>
            ))}
          </dl>
          <Out href="/docs/installation" className="mt-6">
            Installation guides
          </Out>
        </div>
        <FrameworkStage />
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- The nine moves, one at a time */

const MOVES = [
  { slug: "segmented-control", move: "Stretch", title: "Markers stretch to where they're going", body: "The leading edge leaves first and the trailing edge follows, on tabs, switches and segmented controls. The row of names above this is doing it." },
  { slug: "radio", move: "Glide", title: "One highlight glides between options", body: "A single ring or highlight travels, in menus, lists, radios and calendars, so your eye can follow it." },
  { slug: "tooltip", move: "Unfold", title: "Popups unfold from their button", body: "Tooltips, menus, popovers and dialogs grow out of what opened them, from a blur into focus." },
  { slug: "timeline", move: "Cascade", title: "Rows arrive one after another", body: "Menu items, dialog sections and timeline events land a few milliseconds apart." },
  { slug: "number-input", move: "Roll", title: "Numbers roll to the new value", body: "Counts, totals, percentages and prices change in place, so you see what changed." },
  { slug: "checkbox", move: "Draw", title: "Checks draw themselves", body: "Ticks, dashes and lines are drawn stroke by stroke, just after the box pops." },
  { slug: "button", move: "Press", title: "Everything you press springs back", body: "Buttons, toggles and keys sink a little and release with a small pop." },
  { slug: "carousel", move: "Direction", title: "Content comes from where you went", body: "Panels, months and slides enter from the side you moved toward." },
  { slug: "accordion", move: "Height", title: "Panels open to their real height", body: "Accordions, trees and error messages take exactly the room they need." },
].map((item) => ({ ...item, component: entry(item.slug)?.name ?? item.slug }))

export function Moves() {
  return (
    <section id="moves" aria-labelledby="moves-title" className={cn(wrap, section)}>
      <Heading
        id="moves-title"
        title="Nine moves. One language."
        aside={
          <>
            <Out href="/docs/moves">The nine moves, explained</Out>
            <Out href="/docs/components">All {entries.length} components</Out>
          </>
        }
      >
        Each component uses the few moves that fit it, which is why {entries.length} components feel like one product. Choose a move: the stage
        shows a real component playing it.
      </Heading>
      <div className="mt-10 md:mt-12">
        <MovesExplorer moves={MOVES} />
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- Motion styles */

export function Styles() {
  return (
    <section id="styles" aria-labelledby="styles-title" className={cn(wrap, section)}>
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="min-w-0">
          <h2 id="styles-title" className="lp-display lp-h2">
            Quiet by default. Lively when you want it.
          </h2>
          <p className="lp-lede">
            Subtle moves about as much as shadcn/ui. Four more styles add springs, stretches and pops. Every component, popups included,
            follows one attribute on <code className={code}>{"<html>"}</code>. Choose one: both components play again in that style, and this
            whole page changes with you.
          </p>
          <div className="mt-8">
            <StylePicker />
          </div>
          <StyleSnippet className="mt-4" />
        </div>
        <div className="grid min-w-0 content-start gap-4 lg:sticky lg:top-24 lg:self-start">
          <StyleScene slug="slider" />
          <StyleScene slug="switch" />
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- Templates: whole products built from the same parts */

const TEMPLATE_NOTES: Record<string, { line: string; runs: string }> = {
  backroom: {
    line: "Orders, products, customers, discounts and an inbox, across 35 pages. It is the admin in the film above, with Ask built in.",
    runs: "React, Vue, Svelte and Solid",
  },
  frontdesk: {
    line: "A sales pipeline, subscriptions, support and team settings for a made-up scheduling service. Ask is built in here too.",
    runs: "React, Vue, Svelte and Solid",
  },
  round: {
    line: "A landing page people can operate: drag the ring to split a bill, and one switch re-prices every figure on the page.",
    runs: "React and Solid",
  },
}
const TEMPLATE_ORDER = ["backroom", "frontdesk", "round"]

export function Templates() {
  const shown = TEMPLATE_ORDER.map((slug) => templates.find((item) => item.slug === slug)).filter((item) => item !== undefined)
  return (
    <section id="templates" aria-labelledby="templates-title" className={cn(wrap, section)}>
      <Heading id="templates-title" title="Three templates, built from the same parts." aside={<Out href="/docs/templates">All templates</Out>}>
        A store admin, a SaaS admin and an app landing page. Each one is free, works from phone to desktop, and installs with one command.
      </Heading>
      <div className="mt-10 grid gap-x-6 gap-y-12 md:mt-12 md:grid-cols-2">
        {shown.map((item, index) => (
          <article key={item.slug} className={cn("min-w-0", index === 0 && "md:col-span-2")}>
            {/* The picture is a shortcut for pointers. The named link below is the one that is read out and tabbed to. */}
            <Link prefetch={false} href={`/templates/${item.slug}`} tabIndex={-1} aria-hidden="true" className="lp-shot">
              <img
                src={`/templates/${item.slug}.jpg`}
                alt=""
                width={1440}
                height={900}
                loading="lazy"
                decoding="async"
                className={cn("block w-full object-cover object-top", index === 0 ? "aspect-[16/10] md:aspect-[2/1]" : "aspect-[16/10]")}
              />
            </Link>
            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <h3 className="text-[18px] font-semibold tracking-tight">
                {item.name} <span className="ml-1.5 font-normal lp-muted">{item.kind}</span>
              </h3>
              <p className="flex gap-5">
                <Out href={`/templates/${item.slug}`}>
                  Live preview<span className="sr-only"> of {item.name}</span>
                </Out>
                <Out href={`/docs/templates/${item.slug}`}>
                  Docs<span className="sr-only"> for {item.name}</span>
                </Out>
              </p>
            </div>
            <p className="mt-2 max-w-[64ch] text-[14.5px] leading-relaxed text-pretty lp-muted">
              {TEMPLATE_NOTES[item.slug]?.line} For {TEMPLATE_NOTES[item.slug]?.runs}.
            </p>
          </article>
        ))}
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- The skill */

export function Skill() {
  return (
    <section id="skill" aria-labelledby="skill-title" className={cn(wrap, section)}>
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
        <div className="min-w-0">
          <h2 id="skill-title" className="lp-display lp-h2">
            Install the skill. Ask for motion. Review the diff.
          </h2>
          <p className="lp-lede">
            The Keyframery skill teaches Claude Code how Keyframery works. Say &ldquo;animate my UI SDK components&rdquo; and it checks your
            project, installs what you use, and swaps the imports.
          </p>
          <ul className="mt-7 grid gap-3 text-[15px]">
            {["Installs only the components you use", "Keeps your markup, props and class names", "Tells you what it changed and where"].map((t) => (
              <li key={t} className="flex items-start gap-3">
                <Check aria-hidden="true" className="mt-[3px] size-4 shrink-0 text-white/55" />
                {t}
              </li>
            ))}
          </ul>
          <p className="mt-9 text-[13.5px] font-medium">Run these two commands in Claude Code</p>
          <CopyLines lines={PLUGIN} label="the plugin install commands" className="mt-3" />
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <AgentPromptButton className="lp-btn lp-btn-quiet h-11 border-0" />
            <p className="text-[13.5px] lp-muted">Using Codex or Cursor? Copy a prompt that does the same.</p>
          </div>
        </div>
        <div className="min-w-0">
          <SkillTerminal />
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- By hand */

const STEPS = [
  { title: "Install", body: "For React, the shadcn CLI copies the component and its primitive into your project and installs UI SDK.", code: INSTALL_ONE },
  { title: "Import it", body: "Use the finished component, or the primitive if you already have your own styling.", code: '"@/components/keyframery/tabs"' },
  { title: "Set the feel", body: "It's quiet by default. One attribute turns the motion up for the whole app.", code: '<html data-motion="springy">' },
]

export function ByHand() {
  return (
    <section id="install" aria-labelledby="hand-title" className={cn(wrap, section)}>
      <Heading
        id="hand-title"
        title="Rather do it yourself? It's one command."
        aside={
          <p className="flex items-end gap-4">
            <span className="lp-display text-[64px] leading-[0.85] md:text-[84px]">0 KB</span>
            <span className="max-w-[18ch] text-[14px] leading-snug lp-muted">of animation library. The motion is plain CSS.</span>
          </p>
        }
      />
      <ol className="mt-12 grid gap-x-10 gap-y-9 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="lp-rule flex min-w-0 flex-col">
            <h3 className="flex items-baseline gap-3 text-[19px] font-semibold tracking-tight">
              <span aria-hidden="true" className="text-[14px] font-normal tabular-nums lp-muted">
                {index + 1}
              </span>
              {step.title}
            </h3>
            <p className="mt-2 text-[14.5px] leading-relaxed lp-muted">{step.body}</p>
            <p className="lp-chip mt-5">{step.code}</p>
          </li>
        ))}
      </ol>
      <p className="mt-9 text-[14.5px] lp-muted">
        Already using shadcn/ui?{" "}
        <Link prefetch={false} href="/blog/ui-sdk-with-shadcn" className="lp-link">
          See how UI SDK fits your project
        </Link>{" "}
        or{" "}
        <Link prefetch={false} href="/docs/installation" className="lp-link">
          read the installation guide
        </Link>
        .
      </p>
    </section>
  )
}

/* ---------------------------------------------------------------- FAQ */

const QUESTIONS = [
  {
    q: "What is Keyframery, in one sentence?",
    a: `The component library for UI SDK: ${entries.length} free components for React, Vue, Svelte and Solid, with CSS motion and Agent view on every component page.`,
  },
  {
    q: "Is it a replacement for UI SDK?",
    a: "No. UI SDK is the behaviour underneath, and every Keyframery component renders it. Keyframery adds the finished look and the motion on top.",
  },
  {
    q: "Can an AI agent really use these components?",
    a: "Yes. UI SDK gives an agent a list of what is on the page and the actions each part accepts, and every Keyframery component keeps that working. Agent Pointer shows people where the agent is, and Approval asks a person before anything is changed.",
  },
  {
    q: "Which frameworks does it support?",
    a: "React, Vue, Svelte and Solid. Each one has its own source and its own install command: shadcn for React and Solid, shadcn-vue for Vue and shadcn-svelte for Svelte.",
  },
  {
    q: "What is Agent view?",
    a: "A switch above each component's live preview. Turn it on to see the snapshot UI SDK gives an AI agent: each component's label, state and the actions it accepts. You can run those actions and watch the real component respond.",
  },
  {
    q: "Does Agent view need an AI model or an API key?",
    a: "No. It reads UI SDK's agent bridge in your browser, the same data an agent would get. Nothing is sent anywhere. Agents that work from screenshots see pixels instead, so their view is different.",
  },
  {
    q: "What does \"swap the import\" mean?",
    a: "Each component ships a primitive with the same parts and props as its UI SDK component. Change the import line from @ui-sdk/react/tabs to @/components/keyframery/primitives/tabs and your tabs animate. Your markup and styles stay.",
  },
  { q: "Do I need Motion or Framer Motion?", a: "No. Springs are written as CSS easings, so there is no animation library to install, and the motion works in server-rendered pages." },
  {
    q: "Does it work with shadcn/ui?",
    a: "Yes. It installs with the shadcn CLI into components/keyframery, next to your components/ui, and the finished components use the shadcn/ui colour tokens, so they take your theme.",
  },
  {
    q: "What does the skill do that the docs don't?",
    a: "It saves you the reading. The skill tells Claude Code how Keyframery is installed and used, so you can say \"animate my UI SDK components\" and review a diff instead of wiring it yourself.",
  },
  { q: "What about people who turn animations off?", a: "When the system asks for reduced motion, nothing moves. State changes happen at once or with a short fade. Loading spinners keep turning." },
  { q: "Is it free?", a: "Yes. MIT licensed, and the CLI copies the code into your project, so it is yours to change." },
]

export function Faq() {
  return (
    <section aria-labelledby="faq-title" className={cn(wrap, section, "grid gap-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-16")}>
      <JsonLd data={faqData(QUESTIONS.map((x) => ({ q: x.q, text: x.a })))} />
      <div>
        <h2 id="faq-title" className="lp-display lp-h2">
          Before you install
        </h2>
        <p className="lp-lede max-w-[34ch]">This list is Keyframery&apos;s own Accordion. Open one and watch it take its real height.</p>
      </div>
      <Accordion className="border-t border-[var(--lp-line)]">
        {QUESTIONS.map(({ q, a }) => (
          <AccordionItem key={q} value={q} className="border-[var(--lp-line)]">
            <AccordionHeader>
              <AccordionTrigger className="py-5 text-[16px] font-medium">{q}</AccordionTrigger>
            </AccordionHeader>
            <AccordionPanel>
              <p className="max-w-[62ch] pb-5 text-[15px] leading-relaxed lp-muted">{a}</p>
            </AccordionPanel>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  )
}

/* ---------------------------------------------------------------- Closing: one line and the two ways in */

export function Closing() {
  return (
    <section aria-labelledby="close-title">
      <div className={cn(wrap, "py-28 text-center md:py-44")}>
        <h2 id="close-title" className="lp-display mx-auto max-w-[17ch] text-[40px] leading-[1.03] text-balance text-white md:text-[64px]">
          Components people enjoy. Agents understand.
        </h2>
        <p className="mx-auto mt-5 max-w-[46ch] text-[17px] leading-relaxed text-white/70">
          The component library for UI SDK. Install the skill and ask for it, or add your first component yourself.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
          <AgentPromptButton label="Copy prompt for your agent" className="lp-btn lp-btn-primary w-full border-0 sm:w-auto" />
          <Link prefetch={false} href="/docs/installation" className="lp-btn lp-btn-quiet w-full sm:w-auto">
            Read the docs
          </Link>
        </div>
      </div>
    </section>
  )
}
