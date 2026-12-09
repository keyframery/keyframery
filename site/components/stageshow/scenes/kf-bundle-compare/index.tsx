import { Check, Meter, Roll, Segmented, Stage, Window, type Act } from '../../kit'
import './bundle-compare.css'

// Best animated shadcn libraries, the cover of the post. The measured table
// from the post: the gzipped JavaScript each library's tabs add, and whether
// its parts answer the keyboard. The pointer switches the view to tabs,
// dialog and tooltip together; every figure rolls to its new value and the
// bars follow, so the lightest library changes from Keyframery to Aceternity
// UI, the one without keyboard support. The pointer switches back to Tabs as
// the reset.
//
// Built from kf-skills-test (the results table) with the switch of
// kf-uisdk-shadcn. Every figure comes from
// content/blog/best-animated-shadcn-libraries.mdx: tabs 34.4 / 64.2 / 79.0 KB,
// together 82.5 / 69.7 / 106.7 KB, the keyboard column from its source table,
// and the method line.
//
// Theme: tokens only. Light by default; `.dark` on any ancestor switches.

type S = { view: 0 | 1 }

const ROWS = [
  { name: 'Keyframery', on: 'UI SDK', kb: [34.4, 82.5], keys: true },
  { name: 'Aceternity UI', on: '', kb: [64.2, 69.7], keys: false },
  { name: 'Animate UI', on: 'Radix', kb: [79.0, 106.7], keys: true },
] as const
const MAX = 106.7

const REST = { wide: { x: 452, y: 128 }, compact: { x: 250, y: 120 } }

const initial: S = { view: 0 }
const poster: S = { view: 1 }

async function script(a: Act<S>) {
  await a.wait(1800)
  a.mark('switch')
  await a.move({ at: 'all', x: 0.55, y: 0.6 })
  await a.wait(220)
  await a.click({ at: 'all', x: 0.55, y: 0.6 })
  a.put({ view: 1 })
  await a.wait(500)
  await a.move(REST[a.layout], { duration: 700 })
  a.mark('payoff')
  await a.wait(3600)
  // Back to tabs alone, from its own button
  a.mark('reset')
  await a.move({ at: 'tabs', x: 0.5, y: 0.6 })
  await a.wait(200)
  await a.click({ at: 'tabs', x: 0.5, y: 0.6 })
  a.put({ view: 0 })
  await a.wait(400)
  await a.move(REST[a.layout], { duration: 700 })
  await a.wait(600)
}

export default function BundleCompare() {
  return (
    <Stage<S>
      width={720}
      height={380}
      compact={{ below: 600, width: 358, height: 360 }}
      initial={initial}
      poster={poster}
      script={script}
      cursor={{ at: REST }}
      className="kfg"
    >
      {(s, _rect, layout) => {
        const wide = layout === 'wide'
        const best = ROWS.reduce((b, r, i) => (r.kb[s.view] < ROWS[b]!.kb[s.view] ? i : b), 0)
        return (
          <Window className="kfg-win" body={{ className: 'kfg-body' }}>
            <div className="kfg-head">
              <div className="kfg-title">{wide ? 'JavaScript added, gzipped' : 'JS added, gzipped'}</div>
              <Segmented
                className="kfg-seg"
                items={['Tabs', wide ? 'Tabs + dialog + tooltip' : 'All three']}
                value={s.view}
                targets={['tabs', 'all']}
              />
            </div>
            <div className="kfg-row kfg-row--cols">
              <span>Library</span>
              {wide ? <span /> : null}
              <span className="kfg-end">Size</span>
              <span className="kfg-end">Keyboard</span>
            </div>
            {ROWS.map((r, i) => {
              const meter = <Meter className="kfg-meter" value={r.kb[s.view] / MAX} />
              return (
                <div key={r.name} className="kfg-row" data-best={i === best || undefined}>
                  <span className="kfg-lib">
                    {r.name}
                    {r.on && <span className="kfg-on">on {r.on}</span>}
                  </span>
                  {wide && meter}
                  <span className="kfg-num">
                    <Roll>{`${r.kb[s.view].toFixed(1)} KB`}</Roll>
                  </span>
                  <span className="kfg-end">{r.keys ? <Check on size={16} /> : <span className="kfg-none">None</span>}</span>
                  {!wide && meter}
                </div>
              )
            })}
            <div className="kfg-foot">
              {wide ? 'esbuild 0.25, minified, React left out · measured 10 Dec 2026' : 'esbuild, minified, React left out · 10 Dec 2026'}
            </div>
          </Window>
        )
      }}
    </Stage>
  )
}
