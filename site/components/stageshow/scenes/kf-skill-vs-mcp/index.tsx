import { Badge, Bar, Caret, Count, Meter, Prompt, Roll, Stage, Window, type Act } from '../../kit'
import './skill-vs-mcp.css'

// shadcn skill vs MCP server, the cover of the post. A system story, no
// cursor. A coding agent's idle-context panel measures what each one adds:
// the skill's row resolves to 166 tokens, the MCP server's to 132 a beat
// later. The skill row is marked "Install first" (the post's advice), the
// install command is typed in the terminal in front, it runs, and the badge
// turns to Installed on itself. The payoff holds, then the run undoes in a
// quick reverse stagger back to the measuring skeleton.
//
// Built from the gold `loading` (a skeleton at the content's own geometry,
// rows resolving in place) with the terminal satellite of `hero-demo` and the
// rolling figure of `table-edit`.
//
// Real strings (every number from content/blog/shadcn-skill-vs-mcp.mdx):
// the panel title, "shadcn skill", "shadcn MCP server", 166 and 132 tokens,
// "Install first" / "Installed", both together at 292, the 17,969-token
// baseline, and the command `npx skills add shadcn/ui`. No filler rows: the
// third row is the post's own "Both" measurement.
//
// Theme: tokens only, from the page. Light by default; `.dark` on any
// ancestor switches every token in skill-vs-mcp.css. No JS theme prop.

type Ready = [boolean, boolean, boolean]
type S = {
  ready: Ready // a row's words shown over its skeleton
  val: [number, number, number] // the figures; snapped to 0 only while hidden
  badge: 'off' | 'first' | 'done'
  label: 'first' | 'done'
  cmd: string
  ran: boolean
  clear: boolean // the terminal's lines fading out for the reset
}

const COMMAND = 'npx skills add shadcn/ui'
const ROWS = [
  { name: 'shadcn skill', tokens: 166 },
  { name: 'shadcn MCP server', tokens: 132 },
  { name: 'Both', tokens: 292 },
] as const
const MAX = 292

const initial: S = { ready: [false, false, false], val: [0, 0, 0], badge: 'off', label: 'first', cmd: '', ran: false, clear: false }
const poster: S = { ready: [true, true, true], val: [166, 132, 292], badge: 'done', label: 'done', cmd: COMMAND, ran: true, clear: false }

async function script(a: Act<S>) {
  await a.wait(220)
  a.mark('resolve')
  await a.set({ ready: [true, false, false], val: [166, 0, 0] })
  await a.wait(180)
  await a.set({ ready: [true, true, false], val: [166, 132, 0] })
  await a.wait(180)
  await a.set({ ready: [true, true, true], val: [166, 132, 292] })
  await a.wait(1500)
  a.mark('advice')
  await a.set({ badge: 'first' })
  await a.wait(1100)
  a.mark('type')
  await a.type('cmd', COMMAND, { interval: 42 })
  await a.wait(380)
  a.mark('run')
  await a.set({ ran: true })
  await a.wait(520)
  a.mark('payoff')
  await a.set({ badge: 'done', label: 'done' })
  await a.wait(3400)
  // Undo in place, the last change first
  a.mark('reset')
  await a.set({ badge: 'off' })
  await a.wait(70)
  await a.set({ clear: true })
  await a.wait(70)
  await a.set({ ready: [false, true, true] })
  await a.wait(70)
  await a.set({ ready: [false, false, true] })
  await a.wait(70)
  await a.set({ ready: [false, false, false] })
  // The skeletons' fades finish (the last row's starts 180ms late) before the snap
  await a.wait(380)
  await a.snap({ val: [0, 0, 0], cmd: '', ran: false, label: 'first' })
  await a.set({ clear: false })
}

export default function SkillVsMcp() {
  return (
    <Stage<S>
      width={720}
      height={380}
      compact={{ below: 600, width: 358, height: 360 }}
      initial={initial}
      poster={poster}
      script={script}
      className="kfc"
    >
      {(s, _rect, layout) => {
        return (
          <>
            <Window className="kfc-win" body={{ className: 'kfc-body' }}>
              <div className="kfc-title">Idle cost in Claude Code 2.1.322</div>
              <div className="kfc-sub">{layout === 'wide' ? 'Tokens added to a 17,969-token session, Claude Opus 5.5' : 'Added to a 17,969-token session'}</div>
              <div className="kfc-list">
                {ROWS.map((r, i) => (
                  <div key={r.name} className={i === 2 ? 'kfc-row kfc-row--sum' : 'kfc-row'} data-ready={s.ready[i] || undefined} style={{ ['--kfc-i' as string]: i }}>
                    <span className="kfc-name">
                      <span className="kfc-slot">
                        <Bar w={[78, 118, 34][i]!} h={7} r={3.5} tone={2} className="kfc-sk" />
                        <span className="kfc-real kfc-label">{r.name}</span>
                      </span>
                      {i === 0 && (
                        <span className="kfc-badge" data-show={s.badge !== 'off' || undefined}>
                          <Badge tone={s.badge === 'done' ? 'success' : 'accent'}>
                            <Roll variant="fade">{s.label === 'done' ? 'Installed' : 'Install first'}</Roll>
                          </Badge>
                        </span>
                      )}
                    </span>
                    <span className="kfc-slot kfc-meter-slot">
                      <Bar w="100%" h={6} r={3} tone={2} className="kfc-sk" />
                      <Meter className="kfc-real kfc-meter" value={s.val[i]! / MAX} />
                    </span>
                    <span className="kfc-slot kfc-fig">
                      <Bar w={58} h={7} r={3.5} tone={2} className="kfc-sk" />
                      <span className="kfc-real kfc-figure">
                        <Count value={s.val[i]!} duration={700} format={(n) => `${n} tokens`} />
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </Window>
            <Window chrome="terminal" lights="grey" className="kfc-term">
              <div className="ss-term kfc-term-body" data-clear={s.clear || undefined}>
                <Prompt path="~/app">
                  <span data-typing>{s.cmd}</span>
                  {!s.ran && (
                    // Steps one cell per typed key, as a terminal's does
                    <span data-snap>
                      <Caret still={s.cmd.length > 0 && s.cmd.length < COMMAND.length} />
                    </span>
                  )}
                </Prompt>
                <Prompt path="~/app" className="kfc-next" data-show={s.ran || undefined}>
                  <Caret />
                </Prompt>
              </div>
            </Window>
          </>
        )
      }}
    </Stage>
  )
}
