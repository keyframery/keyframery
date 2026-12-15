"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { destinations, letters, shortcutStage } from "./core"
import "./style.css"

const { Root, Assembly, Shift, Input, Slash, List, Result } = createParts(shortcutStage, {
  root: "div", assembly: "div", shift: "button", input: "input",
  slash: "button", list: "div", result: "button",
})

export default function ShortcutStage() {
  return (
    <Root className="kf-shortcut-stage">
      {(s) => (
        <div className="ss-stage">
          <Assembly className="ss-board">
            <div className="ss-mechanism">
              <Shift className="ss-key ss-shift">
                <span className="ss-body" aria-hidden="true">
                  <span className="ss-face">
                    <span className="ss-closed">
                      <svg className="ss-arrow" viewBox="0 0 40 40" stroke="currentColor" strokeWidth="2.8" fill="none" strokeLinejoin="round" strokeLinecap="round">
                        <path d="M20 4 3 21h9v14h16V21h9Z" />
                      </svg>
                      <span className="ss-modifier">{s.shortcut === "cmd" ? "⌘" : "⌃"}</span>
                      <span>{s.shortcut}</span>
                    </span>
                    <span className="ss-opened">esc</span>
                  </span>
                </span>
              </Shift>
              <div className="ss-bridge">
                <Input className="ss-input" />
              </div>
              <Slash className="ss-key ss-slash">
                <span className="ss-body" aria-hidden="true">
                  <span className="ss-face">
                    <span className="ss-closed">
                      <span>?</span>
                      <span>{s.shortcut === "shift" ? "/" : "K"}</span>
                    </span>
                    <span className="ss-opened">
                      <svg viewBox="0 0 26 26" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 5v10H4m6-6-6 6 6 6" />
                      </svg>
                    </span>
                  </span>
                </span>
              </Slash>
              <span className="ss-purpose" aria-hidden="true">{"Search " + s.scope}</span>
              <div className="ss-results" aria-hidden={s.open ? "false" : "true"}>
                <div className="ss-strip">
                  <span role="status">{s.count} {s.count === 1 ? "result" : "results"}</span>
                  <span className="ss-letters" aria-hidden="true">
                    {letters.map((i) => (
                      <kbd key={i} hidden={!s.keys[i]}>{s.keys[i] === " " ? "␣" : s.keys[i]}</kbd>
                    ))}
                  </span>
                </div>
                <List className="ss-list">
                  {destinations.map((item) => (
                    <Result className="ss-result" value={item.id} key={item.id}>
                      <svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                        <path d="M4 4a2 2 0 0 1 2-2h10v16H6a2 2 0 0 1-2-2Zm0 12a2 2 0 0 1 2-2h10M8 6h5" />
                      </svg>
                      {item.name}
                      <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                        <path d="M5 15 15 5M6 5h9v9" />
                      </svg>
                    </Result>
                  ))}
                </List>
                <span className="ss-empty" hidden={s.count > 0}>No matching docs</span>
              </div>
            </div>
          </Assembly>
        </div>
      )}
    </Root>
  )
}
