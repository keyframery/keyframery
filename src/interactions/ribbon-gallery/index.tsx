"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { ribbonGallery } from "./core"
import "./style.css"

const { Root, Belt, Arrow, Compare } = createParts(ribbonGallery, {
  root: "div", belt: "canvas", arrow: "button", compare: "button",
})

export default function RibbonGallery() {
  return (
    <Root className="kf-ribbon-gallery">
      {(s) => (
        <div className="rg-stage">
          <div className="rg-reel">
            <Belt className="rg-belt" />
            <div className="rg-pinned">
              <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2h10v2l-2 1v4l2 2H9l-1 5-1-5H3l2-2V5L3 4Z" /></svg>
              {s.pair}
            </div>
          </div>
          <div className="rg-caption">
            <div className="rg-count">{s.count}</div>
            <div className="rg-title" aria-live="polite">
              <strong>{s.title}</strong><span>{s.place}</span>
            </div>
            <div className="rg-controls">
              <Compare className="rg-compare">
                <svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" aria-hidden="true">
                  <path d="M10 2v16M6.5 5H4a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 4 15h2.5M13.5 5H16a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 16 15h-2.5" />
                </svg>
                {s.label}
              </Compare>
              <Arrow value="prev">
                <svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true">
                  <path d="M16 10H4m5-5-5 5 5 5" />
                </svg>
              </Arrow>
              <Arrow value="next">
                <svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true">
                  <path d="M4 10h12m-5-5 5 5-5 5" />
                </svg>
              </Arrow>
            </div>
          </div>
        </div>
      )}
    </Root>
  )
}
