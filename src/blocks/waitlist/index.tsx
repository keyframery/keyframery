"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { waitlistPass } from "./core"
import "./style.css"

const { Root, Stage, Ticket, Canvas, Pass, Stub, Email, Join, Done, Copy, Save, Again } = createParts(waitlistPass, {
  root: "section", stage: "div", ticket: "div", canvas: "canvas", pass: "div", stub: "form",
  email: "input", join: "button", done: "div", copy: "button", save: "button", again: "button",
})

export default function Waitlist() {
  return (
    <Root className="kf-waitlist">
      {(s) => (
        <div className="wl-body">
          <h2>{s.t.title}</h2>
          <p className="wl-intro">{s.t.intro}</p>
          <Stage className="wl-stage">
            <Ticket className="wl-ticket">
              <Canvas className="wl-canvas" />
              <Pass className="wl-pass">
                <div className="wl-top">
                  <svg viewBox="0 0 19 18" width="22" height="21" fill="currentColor" aria-hidden="true"><path d="M7 1H19L17 5H5Zm-3 6h12l-2 4H2Zm-3 6h6l-2 4H0Z" /></svg>
                  <b>{s.product}</b>
                  <span>{s.label}</span>
                </div>
                <div className="wl-number"><bdi>{s.stamp}</bdi></div>
                <dl className="wl-facts">
                  <div className="wl-private">
                    <dt>{s.t.holder}</dt>
                    <dd className="wl-holder" dir="ltr">
                      {s.letters.map((letter) => (
                        <i key={letter.id}>{letter.text}</i>
                      ))}
                    </dd>
                  </div>
                  <div>
                    <dt>{s.t.opens}</dt>
                    <dd>{s.t.date}</dd>
                  </div>
                </dl>
              </Pass>
              <Stub className="wl-stub">
                <div className="wl-top">
                  <span>{s.serial}</span>
                </div>
                <div className="wl-form">
                  <label className="wl-field">
                    <span>{s.t.email}</span>
                    <Email className="wl-email" />
                    <svg className="wl-tick" viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 5" /></svg>
                  </label>
                  <Join className="wl-join">{s.action}</Join>
                </div>
                <p className="wl-note"><span role="status">{s.note}</span><span className="wl-hint" hidden={s.note !== "" || s.action !== s.t.join}><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 2.5v11M3.5 9 8 13.5 12.5 9" /></svg>{s.t.pull}</span></p>
              </Stub>
            </Ticket>
          </Stage>
          <div className="wl-below">
            <Done className="wl-done" hidden={!s.joined}>
              <p>{s.outcome}</p>
              <div className="wl-actions">
                <Copy className="wl-primary">{s.copyLabel}</Copy>
                <Save className="wl-plain">{s.t.save}</Save>
                <Again className="wl-plain">{s.t.again}</Again>
              </div>
            </Done>
          </div>
        </div>
      )}
    </Root>
  )
}
