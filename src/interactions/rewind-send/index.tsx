"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { rewindSend } from "./core"
import "./style.css"

const { Root, Field, Send, Track, Bead, Undo } = createParts(rewindSend, {
  root: "div", field: "textarea", send: "button", track: "div", bead: "button", undo: "button",
})

export default function RewindSend() {
  return (
    <Root className="kf-rewind-send">
      {(s) => (
        <div className="rw-stage">
          <div className="rw-chat">
            <div className="rw-incoming">
              <svg viewBox="0 0 56 56" width="48" height="48" aria-hidden="true">
                <circle cx="28" cy="28" r="28" fill="#ffd6a5" />
                <circle cx="38" cy="15" r="10" fill="#ffe9bf" />
                <path fill="#3b2536" d="M7 42Q2 36 10 27C15 20 12 8 28 7C41 6 44 21 39 33Q33 43 7 42Z" />
                <path fill="#ed8554" d="M23 20Q32 23 34 14Q39 16 39 21L42 26L39 27Q39 34 31 33L32 43L21 40Q26 32 22 28C15 23 20 20 23 23Z" />
                <path fill="#2c1a2e" d="M36 22a1 1.4 0 1 1-2 0 1 1.4 0 1 1 2 0M30 33Q28 32 27 30L32 33V37Z" />
                <path d="M35 29q1 1 3 0" fill="none" stroke="#512234" strokeWidth="1.2" strokeLinecap="round" />
                <circle cx="21.5" cy="28.5" r="1.8" fill="#ffeb9a" />
                <path fill="#3a55d0" d="M6 45Q11 39 21 37L33 39Q43 40 47 48A28 28 0 0 1 6 45Z" />
                <path fill="#203a9a" d="M20 37Q24 42 35 41L32 36Q27 39 20 35Z" />
              </svg>
              <div className="rw-reply">By the river at six?</div>
            </div>
            <div className="rw-source">
              <div className="rw-bubble">
                <span className="rw-fill" />
                <span className="rw-copy" dir="auto">{s.message}</span>
              </div>
              <div className="rw-editor">
                <div className="rw-entry">
                  <span className="rw-mirror" aria-hidden="true" dir="auto">{s.draft}</span>
                  <Field className="rw-field" dir="auto" />
                </div>
                <Send className="rw-send">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 20V4m-7 7 7-7 7 7" />
                  </svg>
                </Send>
              </div>
              <div className="rw-grace">
                <span className="rw-seconds">{s.remaining}s</span>
                <Track className="rw-thread">
                  <span className="rw-filament" />
                  <Bead className="rw-bead">
                    <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m10 6-4 4 4 4m5-8-4 4 4 4" />
                    </svg>
                  </Bead>
                </Track>
                <Undo className="rw-undo">Undo</Undo>
              </div>
              <div className="rw-wave" aria-hidden="true" />
            </div>
            <div className="rw-status" aria-live="polite">{s.status}</div>
          </div>
        </div>
      )}
    </Root>
  )
}
