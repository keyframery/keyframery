"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { elasticFeedback, priorities, sentiments } from "./core"
import "./style.css"

const { Root, Fruit, Handle, Rating, Priority, Action, Stamp } = createParts(elasticFeedback, {
  root: "div",
  fruit: "canvas",
  handle: "div",
  rating: "button",
  priority: "select",
  action: "button",
  stamp: "canvas",
})

export default function ElasticFeedback() {
  return (
    <Root className="kf-elastic-feedback">
      {(s) => (
        <div className="ef-widget">
          <div className="ef-air">
            <Fruit className="ef-fruit" />
            <Handle className="ef-handle" />
          </div>
          <div className="ef-ratings">
            {sentiments.map((label) => (
              <Rating key={label} value={label} className="ef-rating">{label}</Rating>
            ))}
          </div>
          <div className="ef-actions">
            <label className="ef-importance">
              <span className="ef-signal" aria-hidden="true"><i /><i /><i /></span>
              {s.level} priority
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m3 5 4 4 4-4" /></svg>
              <Priority className="ef-priority">
                {priorities.map((level) => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </Priority>
            </label>
            <Action className="ef-action">
              <Stamp className="ef-stamp" />
              <span className="ef-send">Send feedback</span>
              <span className="ef-receipt" aria-live="polite">
                {s.saved ? s.label : ""}
                <span className="ef-signal" aria-hidden="true"><i /><i /><i /></span>
              </span>
              <svg className="ef-undo" aria-hidden="true" width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6.5 2.5 2 7l4.5 4.5M2 7h9a4.5 4.5 0 0 1 0 9H8" />
              </svg>
            </Action>
          </div>
        </div>
      )}
    </Root>
  )
}
