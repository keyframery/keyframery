"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { branches, bridge, cafes, lanes, river, streets, terraces, trees, walkFilter } from "./core"
import "./style.css"

const { Root, Map, Route, Home, Cafe, Range } = createParts(walkFilter, {
  root: "div", map: "div", route: "div", home: "div", cafe: "button", range: "input",
})

export default function WalkFilter() {
  return (
    <Root className="kf-walk-filter">
      {(s) => (
        <div className="wf-stage">
          <Map className="wf-map">
            <svg viewBox="0 0 800 460" preserveAspectRatio="none" className="wf-plan" fill="none" aria-hidden="true">
              <rect x="-250" y="-250" width="1440" height="1100" fill="#eee8d9" />
              {terraces.map((row) => (
                <g key={row.id} className="wf-block" transform={row.transform}>
                  <path d={row.houses} fill="currentColor" stroke="#c9bda7" strokeWidth=".7" />
                  <path d={row.eaves} fill="#b4a590" opacity=".32" />
                  <path d={row.details} fill="#fff9ef" opacity=".65" />
                </g>
              ))}
              <path fill="#bed6a7" stroke="#b1ca99" strokeWidth="2" d="M77 14Q136 8 206 2L244 156Q237 175 194 182L116 196ZM614 306L751 278L767 320L639 344Q620 340 614 306ZM390 371L489 344L479 417L423 438ZM75 470L148 448L164 539L107 556Z" />
              <path fill="#d8e5b6" d="M114 88Q133 63 167 92T212 73Q235 140 194 159T123 161ZM731 289L744 317L651 337L650 306Z" />
              <path d="M112 160Q144 119 192 143T223 76L181 3M80 52Q133 52 141 83" stroke="#f8f3d6" strokeWidth="4" />
              <path d="M138 43C139 28 178 23 189 41S164 63 153 59S125 58 138 43Z" fill="#8fc9c9" stroke="#aed0a5" strokeWidth="3" />
              <path d={river} stroke="#c4d7bd" strokeWidth="106" />
              <path d={river} stroke="#f7f2e3" strokeWidth="91" />
              <path d={river} stroke="#9cbeb7" strokeWidth="79" />
              <path d={river} stroke="#a6d3d8" strokeWidth="74" />
              <path d={river} stroke="#93c8d2" strokeWidth="52" />
              <path d="M498 19q12 11 17 29m5 6 5 8m30 48q1 19-8 48m-24 75q2 25 11 35m13 28q7 18 4 30m-17 45-7 29m3 66-5 19" stroke="#cfe6e3" strokeWidth="3" strokeLinecap="round" />
              <path d="M524 121q-10 27-8 41m60 127q7 24 4 48m-22 38-10 33M506 494l8 29" stroke="#85bcc9" strokeWidth="4" strokeLinecap="round" />
              <g fill="#fcfbef" stroke="#719da5" strokeWidth="1.2">
                <path d="M550 66l5 15-8 3-5-15q-1-3 1-8q5 2 7 5Z" />
                <path d="M531 310l2 20 9-1-2-20-6-7Z" />
                <path d="M561 372l-3 15 8 2 4-14-3-8Z" />
              </g>
              <path d="M547 68l3 9m-14 34-1 10m1 192 1 10m29 51-2 7" stroke="#7a909c" strokeWidth="3.5" />
              <path d={lanes} stroke="#fcf9ef" strokeWidth="8" />
              <path d={streets} stroke="#dbd1bf" strokeWidth="20" strokeLinejoin="round" />
              <path d={streets} stroke="#fffdf3" strokeWidth="17" strokeLinejoin="round" />
              <path d="M252 166C214 157 205 126 188 126S162 120 141 83" stroke="#f9f6df" strokeWidth="7" />
              <path d={bridge} stroke="#8f9b94" strokeWidth="28" />
              <path d={bridge} stroke="#f9f1de" strokeWidth="24" />
              <path d={bridge} stroke="#d9ccb9" strokeWidth="18" />
              <path d={bridge} stroke="#fffcf1" strokeWidth="15" />
              <path d="M468 211l2 22m126-39 3 22" stroke="#ab9e8e" strokeWidth="4" />
              <path d="M240 448l110-24M22 366l58-16m489 15 7-44" stroke="#ece1ca" strokeDasharray="5 4" strokeWidth="2" />
              <path d="M332 237l3 14m57-24 2 14m-99-118 8 15M300 244l3 15M419 157l2 14M639 183l3 13" stroke="#d8d4c5" strokeDasharray="2 2" strokeWidth="6" />
              {trees.map((tree) => (
                <g key={tree.id} className="wf-tree">
                  <circle cx={tree.x + 2} cy={tree.y + 2.5} r={tree.r} fill="#687d5b" opacity=".22" />
                  <circle cx={tree.x} cy={tree.y} r={tree.r} fill="currentColor" stroke="#7fa274" strokeWidth=".8" />
                  <circle cx={tree.x - 1.5} cy={tree.y - 2} r={tree.r * .67} fill="#d5e4ab" opacity=".48" />
                </g>
              ))}
            </svg>
            <span className="wf-park" aria-hidden="true">Alder Park</span>
            <span className="wf-river" aria-hidden="true">River Lune</span>
            {branches.map((branch) => (
              <Route key={branch.id} value={branch.id} className="wf-route" aria-hidden="true">
                <svg className="wf-plan wf-under" viewBox="0 0 800 460" preserveAspectRatio="none" fill="none">
                  <path d={branch.d} pathLength="1" />
                </svg>
                <svg className="wf-plan wf-ink" viewBox="0 0 800 460" preserveAspectRatio="none" fill="none">
                  <path d={branch.d} pathLength="1" />
                </svg>
              </Route>
            ))}
            <Home className="wf-origin" />
            {cafes.map((item) => (
              <Cafe key={item.id} value={item.id} className="wf-cafe">
                <span className="wf-pin">
                  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 7h11v4a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Zm11 1h1.7a2.4 2.4 0 1 1 0 4.8h-2M3 18h12M6 2l1 2m3-2 1 2" />
                  </svg>
                </span>
                <span className="wf-name">{item.name}<span>{item.minutes} min</span></span>
              </Cafe>
            ))}
          </Map>
          <div className="wf-control">
            <div className="wf-header">
              <strong>
                <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="14" cy="4" r="2.4" fill="currentColor" stroke="none" />
                  <path d="M6 13l1-4 5-2 3 4 4 1M12 7l-2 7 5 3 1 5M10 14l-2 5-4 2" />
                </svg>
                {s.minutes} min walk
              </strong>
              <span role="status">{s.ids.length} {s.ids.length === 1 ? "café" : "cafés"}</span>
            </div>
            <Range className="wf-range" />
          </div>
        </div>
      )}
    </Root>
  )
}
