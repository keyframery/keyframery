"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { signalSquare } from "./core"
import "./style.css"

const { Root, Field, Canvas, Copy, Save } = createParts(signalSquare, {
  root: "div", field: "input", canvas: "canvas", copy: "button", save: "button",
})

export default function SignalSquare() {
  return (
    <Root className="kf-signal-square">
      {(s) => (
        <div className="sq-print">
          <div className="sq-scanner">
            <Copy className="sq-copy" title="Copy QR image">
              <Canvas className="sq-art" aria-label={s.url} />
              <svg className="sq-missing" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m20 11 4-4a7 7 0 0 1 10 10l-6 6a7 7 0 0 1-10 0m2 6-4 4a7 7 0 0 1-10-10l6-6a7 7 0 0 1 10 0" />
              </svg>
            </Copy>
          </div>
          <div className="sq-tools">
            <label className="sq-link">
              <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                <path d="m8 6 2.5-2.5a4.25 4.25 0 0 1 6 6L14 12m-2 2-2.5 2.5a4.25 4.25 0 0 1-6-6L6 8m1 5 6-6" />
              </svg>
              <Field className="sq-field" />
            </label>
            <Save className="sq-save">
              <svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 2v9m-3.5-3.5L9 11l3.5-3.5M2.5 11v2Q2.5 16 5 16h8q2.5 0 2.5-3v-2" />
              </svg>
              <span>Save PNG</span>
            </Save>
            <span className="sq-note" role="status">{s.message}</span>
          </div>
        </div>
      )}
    </Root>
  )
}
