import { createSignal } from "solid-js"
/* The second half of the page: table talk, pricing with the questions, and the last call with the footer. */


import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/keyframery/accordion"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"

import { faqs, person, plans, quotes, stats } from "./data"
import { Face, Magnetic, Money, Roll, useSeen } from "./parts"

const i = (index: number) => ({ "--i": index })

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  )
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  )
}

/* ---------------------------------------------------------------- table talk */

function Stat({ from, to, unit, label, index }: (typeof stats)[number] & { index: number }) {
  const [ref, seen] = useSeen<HTMLDivElement>(0.6)
  return (
    <div ref={ref} class="rnd-stat" data-reveal="" style={i(index)}>
      <span class="rnd-stat-figure">
        <Roll value={seen() ? to : from} />
        {unit && <small>{unit}</small>}
      </span>
      {label}
    </div>
  )
}

export function Talk() {
  return (
    <section class="rnd-sheet" data-tone="pink">
      <div class="rnd-sheet-in">
        <div class="rnd-wrap rnd-talk">
          <div class="rnd-stats">
            {stats.map((stat, index) => (
              <Stat {...stat} index={index} />
            ))}
          </div>
          <div class="rnd-quotes">
            {quotes.map((quote) => (
              <figure class="rnd-quote" data-reveal="">
                <blockquote class="rnd-quote-text">{quote.text}</blockquote>
                <figcaption class="rnd-quote-by">
                  <Face who={person(quote.by)} />
                  <span>
                    <b>{quote.name}</b>
                    {quote.role}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- pricing and questions */

export function Pricing() {
  const [billing, setBilling] = createSignal<"monthly" | "yearly">("yearly")
  return (
    <section class="rnd-sheet" data-tone="paper">
      <div class="rnd-sheet-in">
        <div class="rnd-wrap">
          <div class="rnd-pricing">
            <div class="rnd-pricing-head">
              <h2 class="rnd-h2" data-reveal="lines">
                <span class="rnd-line">
                  <span>Free for the table.</span>
                </span>
                <span class="rnd-line rnd-soft" style={i(1)}>
                  <span>A little for the organiser.</span>
                </span>
              </h2>
              <SegmentedControl class="rnd-billing" aria-label="Billing" value={billing()} onValueChange={(next) => next && setBilling(next as "monthly" | "yearly")} data-reveal="">
                <SegmentedControlItem value="monthly">Monthly</SegmentedControlItem>
                <SegmentedControlItem value="yearly">Yearly, a quarter off</SegmentedControlItem>
              </SegmentedControl>
            </div>

            <div class="rnd-plans">
              {plans.map((plan, index) => {
                const paid = plan.monthly > 0
                return (
                  <div class="rnd-plan" data-tone={paid ? "ink" : "paper"} data-reveal="" style={i(index)}>
                    <p class="rnd-plan-name">
                      <b>{plan.name}</b>
                      {plan.line}
                    </p>
                    <div>
                      <p class="rnd-plan-price">
                        <Money usd={billing() === "yearly" ? plan.yearly / 12 : plan.monthly} whole />
                        <small>{paid ? "a month" : "always"}</small>
                      </p>
                      <p class="rnd-plan-note">
                        {paid && billing() === "yearly" && (
                          <>
                            <Money usd={plan.yearly} whole /> once a year
                          </>
                        )}
                        {paid && billing() === "monthly" && "Cancel whenever the trip is over"}
                        {!paid && "No card, no trial, no catch"}
                      </p>
                    </div>
                    <ul class="rnd-plan-list">
                      {plan.features.map((feature) => (
                        <li>
                          <Check />
                          {feature}
                        </li>
                      ))}
                    </ul>
                    <Magnetic>
                      <a class="rnd-btn" data-kind={paid ? "hot" : undefined} href="#get">
                        {plan.cta}
                        <Arrow />
                      </a>
                    </Magnetic>
                  </div>
                )
              })}
            </div>
          </div>

          <span id="faq" class="rnd-anchor" />
          <div class="rnd-faq">
            <h2 class="rnd-claim-title" data-reveal="lines">
              <span class="rnd-line">
                <span>Fair questions.</span>
              </span>
              <span class="rnd-line rnd-soft" style={i(1)}>
                <span>Straight answers.</span>
              </span>
            </h2>
            <Accordion defaultValue={[faqs[0].q]} data-reveal="">
              {faqs.map((faq) => (
                <AccordionItem value={faq.q}>
                  <AccordionHeader>
                    <AccordionTrigger>{faq.q}</AccordionTrigger>
                  </AccordionHeader>
                  <AccordionPanel>{faq.a}</AccordionPanel>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- last call and footer */

const footer = [
  { title: "Product", links: ["How it splits", "Round Plus", "Pay links", "What changed"] },
  { title: "Company", links: ["About", "Careers", "Press"] },
  { title: "Help", links: ["Questions", "Contact", "Privacy", "Terms"] },
]

export function Last() {
  return (
    <section class="rnd-sheet" data-tone="hot">
      <div class="rnd-sheet-in">
        <div class="rnd-wrap">
          <div class="rnd-last">
            <h2 class="rnd-display" data-reveal="lines">
              <span class="rnd-line">
                <span>Next round is</span>
              </span>
              <span class="rnd-line rnd-soft" style={i(1)}>
                <span>on everyone.</span>
              </span>
            </h2>
            <p class="rnd-lede" data-reveal="">
              Put Round on one phone at the table. It takes it from there.
            </p>
            <div class="rnd-hero-actions" data-reveal="">
              <Magnetic>
                <a class="rnd-btn" href="#top">
                  Get the app
                  <Arrow />
                </a>
              </Magnetic>
              <a class="rnd-btn" data-kind="line" href="#top">
                Send it to your table
              </a>
            </div>
          </div>

          <footer>
            <div class="rnd-foot">
              <div class="rnd-foot-brand">
                <span class="rnd-wordmark">round</span>
                Bills split the way the table ate.
              </div>
              {footer.map((column) => (
                <nav aria-label={column.title}>
                  <h3>{column.title}</h3>
                  <ul>
                    {column.links.map((link) => (
                      <li>
                        <a href="#top">{link}</a>
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
            <div class="rnd-legal">
              <span>© 2026 Round. A made-up company on a real template.</span>
              <span>
                Template by <a href="https://keyframery.com">Keyframery</a>
              </span>
            </div>
          </footer>
        </div>
      </div>
    </section>
  )
}

export { Arrow }
