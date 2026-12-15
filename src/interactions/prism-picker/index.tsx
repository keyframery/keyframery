"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { prismPicker } from "./core"
import "./style.css"

const { Root, Art, Pipette, Lens, Veil, Swap, Copy, Choose, Upload, Reset } = createParts(prismPicker, {
  root: "div", art: "canvas", pipette: "div", lens: "canvas", swap: "button",
  copy: "button", choose: "button", upload: "input", reset: "button", veil: "span",
})

export default function PrismPicker() {
  return (
    <Root className="kf-prism-picker">
      {(s) => (
        <div className="pr-bench">
          <div className="pr-mat">
            <div className="pr-surface">
              <Art className="pr-art" aria-label="Image to sample" />
              <Pipette value="ink" className="pr-loupe">
                <Lens value="ink" aria-hidden="true" />
                <span aria-hidden="true">Text</span>
              </Pipette>
              <Pipette value="paper" className="pr-loupe">
                <Lens value="paper" aria-hidden="true" />
                <span aria-hidden="true">Fill</span>
              </Pipette>
            </div>
          </div>
          <div className="pr-tools">
            <div className="pr-type">Aa<Veil aria-hidden="true">Aa</Veil></div>
            <div className="pr-values">
              <span>{s.fg}</span>
              <span>{s.bg}</span>
            </div>
            <Swap className="pr-swap" title="Swap text and background">
              <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6.5 16V4M3 7.5 6.5 4l3.4 3.5M13.5 4v12M10 12.5l3.5 3.5 3.5-3.5" />
              </svg>
            </Swap>
            <div className="pr-ratio" aria-label="Contrast for normal text">
              <span>{s.score}</span>
              <strong data-grade={s.grade}>{s.grade}</strong>
            </div>
            <div className="pr-import">
              <Choose className="pr-choose" title="Choose a local image">
                <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M10 3v9M6 7l4-4 4 4M3 12v2.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V12" />
                </svg>
              </Choose>
              <Upload className="pr-upload" />
              <Reset className="pr-reset" title="Restore artwork">
                <svg viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 4v5h5M4.3 9A6.3 6.3 0 1 1 5 14" />
                </svg>
              </Reset>
            </div>
            <Copy className="pr-copy">{s.copyLabel}</Copy>
          </div>
          <span className="pr-note" role="status">{s.notice}</span>
        </div>
      )}
    </Root>
  )
}
