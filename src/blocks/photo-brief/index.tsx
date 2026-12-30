"use client"

import { createParts } from "@ui-sdk/react/primitive"
import { photoBrief } from "./core"
import "./style.css"

const { Root, Series, Print, Review, Earlier, Later, Remove, Back, Note, Copy } = createParts(photoBrief, {
  root: "section", series: "button", print: "button", review: "button", earlier: "button",
  later: "button", remove: "button", back: "button", note: "textarea", copy: "button",
})

export default function PhotoBrief() {
  return (
    <Root className="kf-photo-brief">
      {(s) => (
        <div className="pb-body">
          <header className="pb-heading">
            <h2>{s.heading}</h2>
            <p>{s.hint}</p>
          </header>
          <div className="pb-groups" role="group" aria-label={s.t.groups} hidden={s.review}>
            {s.groups.map((group) => (
              <Series key={group.id} value={group.id} className="pb-series">
                <span className="pb-stack">
                  <img src={group.first} alt="" draggable="false" />
                  <img src={group.cover} alt="" draggable="false" />
                </span>
                {group.name}
              </Series>
            ))}
          </div>
          <div className="pb-stage"><span hidden={!s.empty}>{s.t.empty}</span></div>
          <div className="pb-prints">
            {s.prints.map((p) => (
              <Print key={p.id} value={p.id} className="pb-print">
                <span className="pb-missing">{p.tag}</span>
                <img src={p.src} alt="" draggable="false" />
                <span className="pb-badge" aria-hidden="true">
                  <svg viewBox="0 0 20 20"><path d="M3 10h14" /><path className="pb-plus" d="M10 3v14" /></svg>
                </span>
                <span className="pb-caption" hidden={!s.review}>{p.position}</span>
              </Print>
            ))}
          </div>
          <div className="pb-bar" hidden={s.review}>
            <div className="pb-label">{s.t.picks} <span dir="ltr">{s.count}</span></div>
            <div className="pb-tray" aria-hidden="true"><i /><i /><i /><i /><i /></div>
            <Review className="pb-primary" hidden={!s.hasPicks}>{s.t.review}<svg viewBox="0 0 20 20"><path d="M3 10h14m-6-6 6 6-6 6" /></svg></Review>
            <div className="pb-prompt" hidden={s.hasPicks}>
              <svg viewBox="0 0 22 22"><path d="m7 7 12 5.5-5.3 1.4-2.4 5.2L7 7ZM3 3l1.7 1.7M9 1v2.2M1 9h2.2m-1.1-3.6 1.6.5M5.4 2l.7 1.5" /></svg>
              {s.t.pick}
            </div>
          </div>
          <div className="pb-sheet" hidden={!s.review}>
            <div className="pb-tools">
              <Earlier className="pb-key"><svg viewBox="0 0 20 20"><path d="m12 4-6 6 6 6" /></svg></Earlier>
              <span role="status">{s.selection}</span>
              <Later className="pb-key"><svg viewBox="0 0 20 20"><path d="m8 4 6 6-6 6" /></svg></Later>
              <Remove className="pb-plain">{s.t.remove}</Remove>
            </div>
            <label className="pb-notes">{s.t.notes} <span>{s.t.optional}</span>
              <Note className="pb-field" />
            </label>
            <div className="pb-actions">
              <Back className="pb-plain pb-back"><svg viewBox="0 0 20 20"><path d="M17 10H3m6-6-6 6 6 6" /></svg>{s.t.edit}</Back>
              <Copy className="pb-plain">{s.copyLabel}</Copy>
              <a className="pb-primary" href={s.mail}>{s.t.mail}<svg viewBox="0 0 20 20"><path d="M5 15 15 5M5 5h10v10" /></svg></a>
            </div>
            <p className="pb-address" dir="ltr">{s.email}</p>
            <textarea className="pb-field pb-fallback" aria-label={s.t.manual} hidden={!s.manual} readOnly rows={5} />
          </div>
          <span className="pb-status" role="status">{s.notice}</span>
        </div>
      )}
    </Root>
  )
}
