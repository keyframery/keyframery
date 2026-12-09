import { useLayoutEffect, useRef, useState } from 'react'
import { Avatar, Caret, Chart, Icon, Prompt, Stage, Window, type Act } from '../../kit'
import './kf-author.css'

// An author's hero: one command installs a component, then the component
// moves. A terminal straddles the app window's sidebar; the command is
// typed, the files are created, and the cursor crosses into the app to click
// a tab whose key stretches across and settles while its panel slides in
// from that side. The reset has its causes in view: Overview is clicked
// back, then the terminal is cleared with cmd+K.
//
// Real strings: the command, its answer and the three files it writes, the
// tab labels, and a project page a team would keep: its title, two stats and
// the activity behind the second tab. No placeholder bars.

const CMD = 'npx shadcn@latest add @keyframery/tabs'
const TABS = ['Overview', 'Activity', 'Settings']
// What `shadcn add @keyframery/tabs` writes: the part, its primitive and the motion file
const FILES = ['components/keyframery/tabs.tsx', 'components/keyframery/primitives/tabs.tsx', 'lib/keyframery.tsx']
const ACTIVITY = [
  ['Maya Chen', 'Moved Pricing page to Review', '2m'],
  ['Leo Park', 'Commented on Launch plan', '18m'],
  ['Ines Ruiz', 'Uploaded launch-video.mp4', '1h'],
  ['Sam Okafor', 'Closed 3 tasks', '3h'],
] as const

type Phase = 'idle' | 'running' | 'done'
type S = { typed: string; phase: Phase; tab: number; cleared: boolean }

const initial: S = { typed: '', phase: 'idle', tab: 0, cleared: false }
const POSTER: S = { typed: CMD, phase: 'done', tab: 1, cleared: false }

const REST = { wide: { x: 196, y: 262 }, compact: { x: 236, y: 296 } }

async function script(a: Act<S>) {
  await a.wait(700)
  a.mark('typing')
  await a.type('typed', CMD, { interval: 42 })
  await a.wait(250)
  await a.key('enter')
  await a.set({ phase: 'running' })
  await a.wait(1000)
  a.mark('created')
  await a.set({ phase: 'done' })
  await a.wait(900)

  // Into the app: the newly added tabs, clicked
  await a.move({ at: 'tab-1', x: 0.82, y: 0.7 })
  await a.wait(250)
  await a.click()
  a.mark('switch')
  await a.set({ tab: 1 })
  await a.move('rest-app', { duration: 700 })
  a.mark('payoff')
  await a.wait(2600)

  // Reset, each change with its cause: Overview clicked back, terminal cleared
  await a.move({ at: 'tab-0', x: 0.82, y: 0.7 })
  await a.wait(200)
  await a.click()
  await a.set({ tab: 0 })
  await a.wait(700)
  await a.move('rest-term', { duration: 800 })
  await a.wait(200)
  a.mark('clear')
  await a.key('cmd+k')
  await a.set({ cleared: true })
  await a.wait(220)
  await a.snap({ typed: '', phase: 'idle' })
  await a.set({ cleared: false })
  await a.wait(400)
}

export default function KfAuthor() {
  return (
    <div className="kfe-scene">
      <Stage
        width={720}
        height={340}
        compact={{ below: 600, width: 358, height: 336 }}
        initial={initial}
        poster={POSTER}
        script={script}
        cursor={{ at: REST }}
        className="kfe-stage"
      >
        {(s, _rect, layout) => {
          const wide = layout === 'wide'
          return (
            <>
              <Window
                className="kfe-app"
                sidebar={wide ? <SidebarFiller /> : undefined}
                sidebarWidth={194}
              >
                <div className="kfe-page">
                  {wide && (
                    <div className="kfe-head">
                      <span className="kfe-title">Launch plan</span>
                      <span className="kfe-sub">Public beta on 18 December</span>
                    </div>
                  )}
                  <KfeTabs value={s.tab} />
                  <div className="kfe-panels" data-crop>
                    <section className="kfe-panel" data-pos={Math.sign(0 - s.tab)} aria-hidden={s.tab !== 0}>
                      <OverviewPanel wide={wide} />
                    </section>
                    <section className="kfe-panel" data-pos={Math.sign(1 - s.tab)} aria-hidden={s.tab !== 1}>
                      <ActivityPanel />
                    </section>
                  </div>
                </div>
              </Window>

              <Window chrome="terminal" lights="grey" className="kfe-term" body={{ className: 'kfe-term__body' }}>
                <div className="kfe-term__screen" data-target="term" data-cursor="ibeam" data-cleared={s.cleared || undefined}>
                  <Prompt path="~" data-typing>
                    {s.typed}
                    {s.phase === 'idle' && <Caret still={s.typed.length > 0} />}
                  </Prompt>
                  <div className="kfe-term__line kfe-term__result" data-phase={s.phase}>
                    <span className="kfe-term__mark">
                      <span className="kfe-term__spin" aria-hidden />
                      <span className="kfe-term__tick">✔</span>
                    </span>
                    <span className="kfe-term__done">Created 3 files</span>
                  </div>
                  {wide &&
                    FILES.map((f, i) => (
                      <div key={f} className="kfe-term__line kfe-term__file" data-show={s.phase === 'done' || undefined} style={{ ['--i' as string]: i }}>
                        - {f}
                      </div>
                    ))}
                  <Prompt path="~" className="kfe-term__next" data-show={s.phase === 'done' || undefined}>
                    <Caret />
                  </Prompt>
                </div>
              </Window>
              <span data-target="rest-app" className="kfe-rest" />
              <span data-target="rest-term" className="kfe-rest" style={{ left: REST[layout].x, top: REST[layout].y }} />
            </>
          )
        }}
      </Stage>
    </div>
  )
}

// Two places, the second open; the terminal sits over the rest of the sidebar
function SidebarFiller() {
  return (
    <div className="kfe-side">
      <div className="kfe-side__item">
        <Icon name="home" size={14} />
        Home
      </div>
      <div className="kfe-side__item" data-on>
        <Icon name="file" size={14} />
        Projects
      </div>
    </div>
  )
}

// The product's tabs: a key that stretches toward the tab it's going to (its
// leading edge first) and settles as the trailing edge catches up.
function KfeTabs({ value }: { value: number }) {
  const row = useRef<HTMLDivElement>(null)
  const last = useRef(value)
  const [key, setKey] = useState({ l: 0, r: 0, dir: 0, ready: false })
  useLayoutEffect(() => {
    const node = row.current
    if (!node) return
    const measure = (dir: number) => {
      const el = node.querySelectorAll<HTMLElement>('.kfe-tab')[value]
      if (!el) return
      const l = el.offsetLeft
      const r = node.clientWidth - l - el.offsetWidth
      setKey((k) => (k.l === l && k.r === r ? k : { l, r, dir, ready: true }))
    }
    const dir = Math.sign(value - last.current)
    last.current = value
    measure(dir)
    const observer = new ResizeObserver(() => measure(0))
    observer.observe(node)
    return () => observer.disconnect()
  }, [value])
  return (
    <div ref={row} className="kfe-tabs" role="tablist">
      <span className="kfe-tabs__key" data-dir={key.dir} data-ready={key.ready || undefined} style={{ left: key.l, right: key.r }} />
      {TABS.map((t, i) => (
        <span key={t} role="tab" aria-selected={i === value} className="kfe-tab" data-on={i === value || undefined} data-target={`tab-${i}`}>
          {t}
        </span>
      ))}
    </div>
  )
}

function OverviewPanel({ wide }: { wide: boolean }) {
  return (
    <div className="kfe-overview">
      <div className="kfe-card">
        <span className="kfe-label">Signups this week</span>
        <span className="kfe-stat">1,284</span>
        <Chart className="kfe-chart" data={[6, 9, 7, 12, 10, 15, 13, 18]} width={wide ? 300 : 254} height={wide ? 84 : 64} dot={false} />
      </div>
      <div className="kfe-card kfe-card--row">
        <span className="kfe-label">Open tasks</span>
        <span className="kfe-value">12 of 40</span>
      </div>
    </div>
  )
}

function ActivityPanel() {
  return (
    <div className="kfe-activity">
      {ACTIVITY.map(([who, what, when], i) => (
        <div key={who} className="kfe-act" style={{ ['--i' as string]: i }}>
          <Avatar name={who} size={24} className="kfe-act__av" />
          <div className="kfe-act__text">
            <span className="kfe-act__who">{who}</span> <span className="kfe-act__what">{what.charAt(0).toLowerCase() + what.slice(1)}</span>
          </div>
          <span className="kfe-act__meta">{when}</span>
        </div>
      ))}
    </div>
  )
}
