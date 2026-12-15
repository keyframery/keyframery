"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { daylightDial, durations } from "./core"
import "./style.css"

const { Root, Sky, Ribbon, Dial, Picker, Panel, Query, Dismiss, Results, Choice, Date, Save } = createParts(daylightDial, {
  root: "div",
  sky: "canvas",
  ribbon: "canvas",
  dial: "div",
  picker: "select",
  panel: "div",
  query: "input",
  dismiss: "button",
  results: "div",
  choice: "div",
  date: "input",
  save: "button",
})

export default function DaylightDial() {
  return (
    <Root className="kf-daylight-dial">
      {(s) => (
        <div className="dd-meeting">
          <div className="dd-view">
            <div className="dd-horizon">
              <Sky className="dd-sky" />
              <div className="dd-clock dd-first">
                <label className="dd-zone">
                  <span>{s.cityA}</span>
                  <svg aria-hidden="true" width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m3 5 4 4 4-4" /></svg>
                  <Picker value="left" />
                </label>
                <div className="dd-time">{s.timeA}<span>{s.amA}</span></div>
              </div>
              <div className="dd-clock dd-second">
                <label className="dd-zone">
                  <span>{s.cityB}</span>
                  <svg aria-hidden="true" width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m3 5 4 4 4-4" /></svg>
                  <Picker value="right" />
                </label>
                <div className="dd-time">{s.timeB}<span>{s.amB}</span></div>
                <span className="dd-roll">{s.rollover}</span>
              </div>
            </div>
            <div className="dd-controls">
              <div className="dd-city-codes" aria-hidden="true"><span>{s.codeA}</span><span>{s.codeB}</span></div>
              <Dial className="dd-dial">
                <Ribbon className="dd-ribbon" />
                <div className="dd-thumb" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                    <g className="dd-solar">
                      <circle cx="12" cy="12" r="5.2" />
                      <path d="M12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5M4.5 4.5l1.8 1.8m11.4 11.4 1.8 1.8m0-15-1.8 1.8M6.3 17.7l-1.8 1.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </g>
                    <path className="dd-lunar" d="M21.5 14.6A10 10 0 1 1 9.4 2.5a9 9 0 0 0 12.1 12.1" />
                  </svg>
                </div>
              </Dial>
            </div>
            <Panel className="dd-panel">
              <div className="dd-filter">
                <svg aria-hidden="true" width="19" height="19" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none">
                  <circle cx="8.5" cy="8.5" r="5.8" /><path d="m13 13 4.6 4.6" />
                </svg>
                <Query className="dd-search" />
                <Dismiss className="dd-close">
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                    <path d="m3 3 10 10M13 3 3 13" />
                  </svg>
                </Dismiss>
              </div>
              <Results className="dd-results">
                {s.regions.map((region) => (
                  <div key={region.label} role="group" aria-label={region.label}>
                    <div className="dd-continent" aria-hidden="true">{region.label}</div>
                    {region.items.map((city) => (
                      <Choice key={city.value} value={city.value} className="dd-choice">
                        <span>{city.label}<small>{city.country}</small></span>
                        <span>{city.clock}<small>{city.offset}</small></span>
                      </Choice>
                    ))}
                  </div>
                ))}
              </Results>
              <span role="status" className="dd-empty">{s.regions.length === 0 ? "No matching cities" : ""}</span>
            </Panel>
          </div>
          <div className="dd-tools">
            <label className="dd-date">
              <svg aria-hidden="true" width="17" height="17" viewBox="0 0 18 18" stroke="currentColor" fill="none" strokeWidth="1.55" strokeLinecap="round"><rect x="2" y="3.75" width="14" height="12.5" rx="3" /><path d="M2 7.6h14M5.5 1.8v3.3M12.5 1.8v3.3" /></svg>
              {s.date}
              <Date />
            </label>
            <label className="dd-duration">
              {s.duration}
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m3 5 4 4 4-4" /></svg>
              <Picker value="duration">
                {durations.map((duration) => (
                  <option key={duration} value={duration}>{duration} min</option>
                ))}
              </Picker>
            </label>
            <Save className="dd-save">
              <svg aria-hidden="true" width="17" height="17" viewBox="0 0 18 18" stroke="currentColor" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path className="dd-plus" d="M9 3v12M3 9h12" />
                <path className="dd-check" d="m2.5 9.2 4.3 4.3 8.7-9" />
              </svg>
              {s.action}
            </Save>
          </div>
        </div>
      )}
    </Root>
  )
}
