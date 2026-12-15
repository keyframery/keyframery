"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { soundField } from "./core"
import "./style.css"

const { Root, Field, Source, Play } = createParts(soundField, {
  root: "div", field: "div", source: "button", play: "button",
})

export default function SoundField() {
  return (
    <Root className="kf-sound-field">
      {(s) => (
        <div className="sf-instrument">
          <Field className="sf-field">
            <canvas className="sf-art" aria-hidden="true"></canvas>
            <span className="sf-position" aria-hidden="true">
              <span className="sf-orb">
                <span className="sf-glint" />
              </span>
            </span>
          </Field>
          <Source className="sf-source" value="rain">
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 14H6a4 4 0 1 1 .7-7.94A6 6 0 0 1 18 8a3 3 0 0 1 0 6h-1M10 13l-2 5m6-5-3.2 8M16 17l-1 2.5" />
            </svg>
            Rain
            <span>{s.rain}</span>
          </Source>
          <Source className="sf-source" value="waves">
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2 8q2 2 5 0t5 0 5 0 5 0M2 13q2 2 5 0t5 0 5 0 5 0M2 18q2 2 5 0t5 0 5 0 5 0" />
            </svg>
            Waves
            <span>{s.waves}</span>
          </Source>
          <Source className="sf-source" value="embers">
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M13 2c1.2 4.6-4 5-3.8 10.1C7 11.1 6.7 9.6 6.6 8 3.5 12.4 3 16.7 7 20a8.4 8.4 0 0 0 12.4-3.5C21 12 18 7 13 2Z" />
              <path d="M10.4 21c-2.2-2.9.7-5.6 2.6-7.5.1 2.3 4 3.9 1.1 7.5" />
            </svg>
            Embers
            <span>{s.embers}</span>
          </Source>
          <Play className="sf-play">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path className="sf-start" d="M6 4.9a2 2 0 0 1 3-1.7l12 7a2.1 2.1 0 0 1 0 3.6l-12 7a2 2 0 0 1-3-1.7Z" />
              <path className="sf-stop" d="M5 5.5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 10 5.5v13A1.5 1.5 0 0 1 8.5 20h-2A1.5 1.5 0 0 1 5 18.5Zm9 0A1.5 1.5 0 0 1 15.5 4h2A1.5 1.5 0 0 1 19 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-2a1.5 1.5 0 0 1-1.5-1.5Z" />
            </svg>
          </Play>
          <span role="status" className="sf-status">{s.message}</span>
        </div>
      )}
    </Root>
  )
}
