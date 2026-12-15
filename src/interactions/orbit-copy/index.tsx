"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { orbitCopy, formats } from "./core"
import "./style.css"

const { Root, Orbit, Button, Expand, Format, Wire } = createParts(orbitCopy, {
  root: "div", orbit: "div", button: "button", expand: "button", format: "button", wire: "canvas",
})

export default function OrbitCopy() {
  return (
    <Root className="kf-orbit-copy">
      {(s) => (
        <Orbit className="oc-orbit">
          <Wire className="oc-wire" aria-hidden="true" />
          <div className="oc-pill">
            <Button className="oc-main">
              <span className="oc-stack" aria-hidden="true">
                <span /><span />
                <svg viewBox="0 0 24 24" fill="none" width="24" height="24">
                  <path d="M4 12.5 9.4 18 20 6" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span>{s.label}</span>
            </Button>
            <Expand className="oc-toggle">
              <svg viewBox="0 0 20 20" fill="none" width="20" height="20" aria-hidden="true">
                <path d="m5 12 5-5 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Expand>
          </div>
          {formats.map((format) => (
            <Format value={format.id} key={format.id} className="oc-key">
              <span className="oc-cap" aria-hidden="true">
                <svg className="oc-link" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
                  <path d="M13 10.5 17 6.5A6 6 0 0 1 25.5 15L22 18.5M19 21.5l-4 4A6 6 0 0 1 6.5 17l3.5-3.5M11 21l10-10" />
                </svg>
                <svg className="oc-markdown" viewBox="0 0 36 32" fill="currentColor">
                  <path d="M2 24V8h4.2l5 7.1L16 8h4.2v16h-4.4v-9l-4.6 6.2L6.5 15v9zM26.5 8H31v9h4l-6.3 7-6.4-7h4.2z" />
                </svg>
                <svg className="oc-brackets" viewBox="0 0 36 32" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 9-7 7 7 7m18-14 7 7-7 7M21 5l-6 22" />
                </svg>
                <b>Aa</b>
              </span>
              <span className="oc-name">{format.name}</span>
            </Format>
          ))}
          <div className="oc-output"><span>{s.sample}</span></div>
          <span className="oc-live" role="status">{s.status}</span>
        </Orbit>
      )}
    </Root>
  )
}
