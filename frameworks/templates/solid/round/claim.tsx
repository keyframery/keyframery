import { createSignal } from "solid-js"
/* Chapter two. A statement that inks in as it is scrolled through, then a bill where tapping a face
   moves an item on or off that person. Four bills to try it on. */


import { Toggle } from "@/components/keyframery/toggle"

import { bills, person, type PersonId } from "./data"
import { Face, Money, useScrollProgress } from "./parts"

/* The statement, in pieces. A string is plain words; a person is a chip with their face. */
const statement: (string | PersonId)[] = [
  "maya",
  "had the branzino.",
  "jo",
  "and",
  "sam",
  "had the negronis. You had one fork of tiramisu. Splitting it four ways is quick. It is also how tables fall out.",
]

function Statement() {
  let ref!: HTMLParagraphElement
  // From the moment the first line clears the bottom of the screen until the last one reaches the middle.
  const scrolled = useScrollProgress(() => {
    const box = ref?.getBoundingClientRect()
    if (!box) return 1
    return (window.innerHeight * 0.92 - box.top) / (box.height + window.innerHeight * 0.4)
  })


  const pieces = statement.flatMap((piece) => (piece in peopleById ? [piece as PersonId] : (piece as string).split(" ")))
  return (
    <p ref={el => { ref = el }} class="rnd-say" style={{ "--p": String(scrolled()) }}>
      {pieces.map((piece, index) => {
        const at = { "--w": ((index / pieces.length) * 0.88).toFixed(3) }
        const who = peopleById[piece]
        return (
          <>
            {who ? (
              <span data-w="" style={at}>
                <span class="rnd-say-chip" style={{ "--chip": who.chip, "--chip-ink": who.chipInk }}>
                  <Face who={who} />
                  {who.name}
                </span>
              </span>
            ) : (
              <span data-w="" style={at}>
                {piece}
              </span>
            )}{" "}
          </>
        )
      })}
    </p>
  )
}

const peopleById: Record<string, ReturnType<typeof person>> = Object.fromEntries((["maya", "jo", "sam"] as PersonId[]).map((id) => [id, person(id)]))

export function Claim() {
  const [billId, setBillId] = createSignal(bills[0].id)
  /* Who shares each item, per bill, so a bill keeps its changes while you look at another. */
  const [claims, setClaims] = createSignal(() => Object.fromEntries(bills.map((bill) => [bill.id, bill.items.map((item) => item.who)])))
  const bill = () => bills.find((candidate) => candidate.id === billId())!
  const shared = () => claims()[bill().id]
  const total = () => bill().items.reduce((sum, item) => sum + item.price, 0)
  const owes = () => bill().table.map((id) => ({
    who: person(id),
    amount: bill().items.reduce((sum, item, index) => (shared()[index].includes(id) ? sum + item.price / shared()[index].length : sum), 0),
  }))

  const tap = (index: number, id: PersonId) =>
    setClaims((now) => {
      const sharers = now[bill().id][index]
      // Somebody has to pay for it.
      const next = sharers.includes(id) ? (sharers.length > 1 ? sharers.filter((other) => other !== id) : sharers) : bill().table.filter((other) => other === id || sharers.includes(other))
      return { ...now, [bill().id]: now[bill().id].map((entry, at) => (at === index ? next : entry)) }
    })

  return (
    <section class="rnd-sheet" data-tone="paper">
      <div class="rnd-sheet-in">
        <div class="rnd-wrap">
          <div class="rnd-claim-top">
            <p class="rnd-kicker" data-reveal="">
              <b>02</b> Claim
            </p>
            <Statement />
          </div>

          <div class="rnd-claim">
            <div class="rnd-claim-side">
              <h2 class="rnd-claim-title" data-reveal="lines">
                <span class="rnd-line">
                  <span>Tap who had what.</span>
                </span>
                <span class="rnd-line rnd-soft" style={{ "--i": 1 }}>
                  <span>The maths follows.</span>
                </span>
              </h2>
              <div class="rnd-tabs" role="group" aria-label="Pick a bill" data-reveal="">
                {bills.map((candidate) => (
                  <Toggle class="rnd-tab" pressed={candidate.id === bill().id} onPressedChange={() => setBillId(candidate.id)}>
                    <img src={candidate.thumb} alt="" loading="lazy" decoding="async" />
                    <span class="rnd-tab-name">{candidate.tab}</span>
                    <Money usd={candidate.items.reduce((sum, item) => sum + item.price, 0)} whole class="rnd-tab-total" />
                  </Toggle>
                ))}
              </div>
              <p class="rnd-claim-tip" data-reveal="">
                Tap a face on any line to add or drop that person. Everyone&apos;s share updates as you go.
              </p>
            </div>

            <div data-reveal="">
              <div class="rnd-bill">
                  <div class="rnd-bill-head">
                    <div>
                      <div class="rnd-bill-title">{bill().title}</div>
                      <div class="rnd-bill-when">{bill().when}</div>
                    </div>
                    <Money usd={total()} class="rnd-bill-total" />
                  </div>
                  {bill().items.map((item, index) => (
                    <div class="rnd-item" style={{ "--i": index }}>
                      <span class="rnd-item-name">{item.name}</span>
                      <span class="rnd-item-who" role="group" aria-label={`Who shared ${item.name}`}>
                        {bill().table.map((id) => {
                          const who = person(id)
                          return (
                            <Toggle
                              class="rnd-chip"
                              style={{ "--who": who.chip }}
                              pressed={shared()[index].includes(id)}
                              aria-label={who.name}
                              title={who.name}
                              onPressedChange={() => tap(index, id)}
                            >
                              <Face who={who} />
                            </Toggle>
                          )
                        })}
                      </span>
                      <Money usd={item.price} class="rnd-item-price" />
                    </div>
                  ))}
                  <div class="rnd-bill-foot">
                    <div class="rnd-bar" aria-hidden="true">
                      {owes().map(({ who, amount }) => (
                        <span style={{ "flex-grow": amount, "--who": who.chip }} />
                      ))}
                    </div>
                    <div class="rnd-owes">
                      {owes().map(({ who, amount }) => (
                        <div class="rnd-owe">
                          <Face who={who} />
                          <span>{who.id === "you" ? "You pay" : `${who.name} pays`}</span>
                          <b>
                            <Money usd={amount} />
                          </b>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
