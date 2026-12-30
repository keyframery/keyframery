"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { inCommon } from "./core"
import "./style.css"

const { Root, List, Paint, Detail, All } = createParts(inCommon, {
  root: "section", list: "div", paint: "canvas", detail: "button", all: "button",
})

export default function InCommon() {
  return (
    <Root className="kf-in-common">
      {(s) => (
        <div className="ic-page">
          <div className="ic-bar" hidden={s.noBar}>
            <b>{s.brand}</b>
            <nav aria-label={s.t.menu}>
              {s.links.map((link) => (
                <a key={link.id} href={link.href}>{link.text}</a>
              ))}
            </nav>
          </div>
          <h1 className="ic-title">
            <span>{s.t.title}</span> <span className="ic-endings">
              <span className="ic-ending">{s.ending}</span>
              {s.endings.map((text) => (
                <i key={text} data-text={text} aria-hidden="true" />
              ))}
            </span>
          </h1>
          <div className="ic-lede">
            <p>{s.t.intro}</p>
            <div className="ic-actions">
              <a className="ic-plain" href={s.second}>{s.t.second}</a>
              <a className="ic-primary" href={s.first}>{s.t.first}</a>
            </div>
          </div>
          <List className="ic-list">
            <Paint className="ic-paint" />
            {s.heads.map((head) => (
              <div key={head.id} className="ic-line ic-head" aria-hidden="true">
                <b>{head.name}</b>
                <span>{head.count}</span>
              </div>
            ))}
            {s.rows.map((row) => (
              <div key={row.id} className={row.look} data-group={row.group}>
                <div className="ic-lead">
                  <svg viewBox="0 0 20 20" color={row.color} aria-hidden="true"><circle cx="10" cy="10" r="8" /><circle className="ic-pie" cx="10" cy="10" r="4" pathLength="25.2" strokeDasharray={row.pie} /></svg>
                  <span className="ic-sr">{row.group}</span>
                  <span className="ic-id" dir="ltr">{row.id}</span>
                  <span className="ic-name">{row.title}</span>
                </div>
                <div className="ic-tail">
                  {row.details.map((detail) => (
                    <Detail key={detail.id} value={detail.id} className={detail.look}>
                      <svg viewBox="0 0 32 32" color={detail.color} aria-hidden="true"><circle cx="16" cy="16" r="16" fill="currentColor" /></svg>
                      <span>{detail.text}</span>
                    </Detail>
                  ))}
                  <span className="ic-date">{row.date}</span>
                </div>
              </div>
            ))}
          </List>
          <div className="ic-foot">
            <p><span role="status">{s.status}</span> <span className="ic-hint">{s.hint}</span></p>
            <All className="ic-all">{s.showAll}</All>
          </div>
        </div>
      )}
    </Root>
  )
}
