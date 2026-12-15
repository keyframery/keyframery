"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { drinks, gravityBag, price, seats } from "./core"
import "./style.css"

const { Root, Offer, Packed, Bag, Art } = createParts(gravityBag, {
  root: "div", offer: "button", packed: "button", bag: "button", art: "canvas",
})

export default function GravityBag() {
  return (
    <Root className="kf-gravity-bag">
      {(s) => (
        <div className="gb-stage">
          <div className="gb-shop">
            <div className="gb-shelf" role="group" aria-label="Iced tea">
              {drinks.map((drink) => (
                <Offer className="gb-offer" key={drink.id} value={drink.id}>
                  <span className="gb-product">
                    <Art className="gb-tin" value={drink.id} />
                    <span className="gb-plus" aria-hidden="true">
                      <svg width="15" height="15" viewBox="0 0 16 16" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round">
                        <path d="M8 2v12M2 8h12" />
                      </svg>
                    </span>
                  </span>
                  <span className="gb-name">{drink.title}</span>
                  <span className="gb-price">{price(drink.cents, s.currency)}</span>
                </Offer>
              ))}
            </div>
            <div className="gb-cart">
              <div className="gb-base">
                <div className="gb-bundle">
                  <Bag className="gb-bag">
                    <Art className="gb-lining" value="lining" />
                    <Art className="gb-handles" value="handles" />
                  </Bag>
                  {seats.map((seat) => (
                    <Packed className="gb-packed" key={seat} value={seat}>
                      <Art value={seat} className="gb-inside" />
                    </Packed>
                  ))}
                  <Art className="gb-front" value="front" />
                </div>
              </div>
              <div className="gb-tally" aria-live="polite">
                <span>{s.label} <span className="gb-count">{s.count}</span></span>
                <strong>{s.total}</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </Root>
  )
}
