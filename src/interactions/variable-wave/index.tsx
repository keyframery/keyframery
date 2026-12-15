"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { variableWave } from "./core"
import "./style.css"

const { Root, Edit, Word, Replay, Clear, Download } = createParts(variableWave, {
  root: "div", edit: "input", word: "button", replay: "button", clear: "button", download: "button",
})

export default function VariableWave() {
  return (
    <Root className="kf-variable-wave">
      {(s) => (
        <div className="vw-studio">
          <div className="vw-head">
            <label className="vw-caption">
              <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 17l4.2-.8L17 6.4a2.4 2.4 0 0 0-3.4-3.4L3.8 12.8 3 17ZM12 5l3 3" />
              </svg>
              <Edit className="vw-edit" />
            </label>
            <Clear className="vw-clear" title="Discard recording">
              <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 4v5h5M3.3 9A6.8 6.8 0 1 1 5 14" />
              </svg>
            </Clear>
            <div className="vw-hint" role="status">{s.label}</div>
          </div>
          <Word className="vw-word">
            <span className="vw-line" aria-hidden="true">
              {s.letters.map((letter, i) => (
                <span key={i} className="vw-cell" data-glyph={letter}><i>{letter}</i></span>
              ))}
            </span>
          </Word>
          <div className="vw-tools">
            <Replay className="vw-replay">
              <svg viewBox="0 0 20 20" width="17" height="17" fill="currentColor" aria-hidden="true">
                <path d="M4 4.5Q4 2 6.4 3.3L16 8.65Q18.2 10 16 11.35L6.4 16.7Q4 18 4 15.5Z" />
              </svg>
              Replay
            </Replay>
            <span className="vw-time">{s.rhythm}</span>
            <Download className="vw-export">
              <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M10 2v10M6 8l4 4 4-4M3 12v2.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V12" />
              </svg>
              Export HTML
            </Download>
          </div>
        </div>
      )}
    </Root>
  )
}
