#!/usr/bin/env node
/* Keyframery Labs: interactive UI an AI agent can play.
   `npx keyframery guitar` is a local MCP server (stdio). It serves the guitar page on 127.0.0.1,
   opens it in the browser, and passes each tool call to the page over a WebSocket. Nothing leaves
   this computer: no Keyframery server is involved. */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import { spawn } from "node:child_process"
import { randomBytes, randomUUID } from "node:crypto"
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs"
import { createServer } from "node:http"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { WebSocketServer } from "ws"
import { z } from "zod"

const here = path.dirname(fileURLToPath(import.meta.url))
const web = path.resolve(here, "../dist/web")
const pkg = JSON.parse(readFileSync(path.resolve(here, "../package.json"), "utf8"))
const lab = (process.argv[2] ?? "guitar").toLowerCase()
const entry = process.argv.includes("--solid") ? "solid/guitar.html" : "index.html"
const log = (...parts) => process.stderr.write(`[keyframery] ${parts.join(" ")}\n`)

if (lab === "--version" || lab === "-v") { console.log(pkg.version); process.exit(0) }
if (lab === "add") {
  const { add } = await import("./add.mjs")
  try {
    await add(process.argv.slice(3))
  } catch (error) {
    log(error.message)
    process.exitCode = 1
  }
  process.exit(process.exitCode ?? 0)
}
if (lab !== "guitar") { log(`Unknown lab "${lab}". Available: guitar`); process.exit(1) }
if (process.argv.includes("--web") && process.argv.includes("--solid")) {
  log("Choose one guitar renderer with --solid or --web.")
  process.exit(1)
}
if (!existsSync(path.join(web, entry))) { log("The guitar page is missing from this install."); process.exit(1) }

/* ---------- Local page server: 127.0.0.1 only, random port, one secret token ---------- */

const token = randomBytes(18).toString("base64url")
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".mp3": "audio/mpeg", ".woff2": "font/woff2", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp" }

const http = createServer((request, response) => {
  const url = new URL(request.url ?? "/", "http://127.0.0.1")
  let file = path.normalize(path.join(web, decodeURIComponent(url.pathname)))
  if (!file.startsWith(web)) { response.writeHead(403).end(); return }
  if (url.pathname === "/" || !existsSync(file) || statSync(file).isDirectory()) file = path.join(web, entry)
  response.writeHead(200, {
    "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream",
    "Cache-Control": file.endsWith(".mp3") ? "max-age=86400" : "no-store",
    "X-Content-Type-Options": "nosniff",
  })
  createReadStream(file).pipe(response)
})

let page = null
let lastStatus = "closed"
const pending = new Map()
const wss = new WebSocketServer({
  server: http,
  path: "/ws",
  verifyClient: ({ origin, req }) => {
    const url = new URL(req.url ?? "", "http://127.0.0.1")
    const { port } = http.address()
    const allowed = origin === `http://127.0.0.1:${port}` || origin === `http://localhost:${port}`
    return allowed && url.searchParams.get("token") === token
  },
})
const waiters = []
wss.on("connection", socket => {
  if (page && page !== socket) page.close()
  page = socket
  log("guitar page connected")
  socket.on("message", data => {
    let message
    try { message = JSON.parse(String(data)) } catch { return }
    if (message.type === "hello") { while (waiters.length) waiters.shift()() }
    if (message.type === "status") lastStatus = message.status
    if (message.type === "result" && pending.has(message.id)) {
      const { resolve, timer } = pending.get(message.id)
      clearTimeout(timer)
      pending.delete(message.id)
      resolve(message)
    }
  })
  socket.on("close", () => {
    if (page === socket) page = null
    for (const [id, { resolve, timer }] of pending) { clearTimeout(timer); resolve({ ok: false, error: "The guitar page was closed." }); pending.delete(id) }
  })
})

await new Promise(resolve => http.listen(0, "127.0.0.1", resolve))
const query = new URLSearchParams({ token })
if (process.argv.includes("--web")) query.set("renderer", "web")
const pageUrl = `http://127.0.0.1:${http.address().port}/${entry === "index.html" ? "" : entry}?${query}`
log(`guitar page: ${pageUrl}`)

function openBrowser(url) {
  const command = process.platform === "darwin" ? ["open", [url]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]]
  try { spawn(command[0], command[1], { stdio: "ignore", detached: true }).unref() } catch { /* the tool result carries the link */ }
}

let opened = false
async function ensurePage() {
  if (page?.readyState === 1) return true
  if (!opened) { if (!process.env.KEYFRAMERY_NO_OPEN) openBrowser(pageUrl); opened = true }
  return await new Promise(resolve => {
    const timer = setTimeout(() => resolve(false), 25000)
    waiters.push(() => { clearTimeout(timer); resolve(true) })
  })
}

/** Runs one guitar method on the page. Long playing gives back control after `limit` ms. */
async function call(method, args = [], limit = 50000) {
  if (!(await ensurePage())) return { ok: false, error: `The guitar page did not open. Ask the person to open ${pageUrl}` }
  const id = randomUUID()
  return await new Promise(resolve => {
    const timer = setTimeout(() => {
      pending.delete(id)
      resolve({ ok: true, result: { stillPlaying: true, note: "Still playing. Call last_heard when it has finished to get the report." } })
    }, limit)
    pending.set(id, { resolve, timer })
    page.send(JSON.stringify({ type: "call", id, method, args }))
  })
}

const text = value => ({ content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 1) }] })
async function run(method, args, limit) {
  const reply = await call(method, args, limit)
  if (!reply.ok) return { ...text(reply.error), isError: true }
  const result = reply.result
  if (result && typeof result === "object" && result.ok === false) return { ...text(result.error ?? result), isError: true }
  return text(result ?? { ok: true })
}

/* ---------- MCP tools ---------- */

const server = new McpServer(
  { name: "keyframery-guitar", version: pkg.version },
  {
    instructions: [
      "A real-sounding guitar in the person's browser. Every tool plays or changes it, and playing tools return what the guitar's ears heard (pitch accuracy, timing, level), so check and improve your playing.",
      "Start with open_guitar. Browsers need one click before sound: if a tool says sound is off, ask the person to click \"Turn on sound\" on the page.",
      "Strings are numbered like guitarists do: 1 is the high E, 6 the low E. With a capo on, chords, frets and tabs count from the capo, exactly as chord sheets and tabs write them (capo 2 + \"G\" = the G shape, sounding A).",
      "To play a known song: look up its chords or tab (key, capo, strumming), then use play_song with sections, or play_tab for a riff. Never claim a song is accurate if you only approximated it.",
    ].join("\n"),
  },
)

const technique = z.enum(["pick", "hammer", "pull", "slide", "bend", "release", "vibrato", "palm-mute", "harmonic", "dead", "tap", "let-ring"])
const note = z.object({
  beat: z.number().describe("Beats from the start of the bar (in play_song) or of the phrase (in play_notes)"),
  string: z.number().int().min(1).max(6).describe("1 = high E ... 6 = low E"),
  fret: z.number().int().min(0).max(24).describe("Counted from the capo"),
  beats: z.number().optional().describe("Length in beats"),
  technique: technique.optional(),
  bend: z.number().optional().describe("Semitones for bend/release, 1 = half, 2 = whole"),
  to: z.number().int().optional().describe("Fret a slide ends on"),
  velocity: z.number().min(0).max(1).optional(),
})
const bar = z.object({
  chords: z.array(z.union([z.string(), z.object({ chord: z.string(), beats: z.number().optional(), frets: z.string().optional() })])).optional().describe("Chord names in this bar, spread evenly, or {chord, beats, frets}"),
  pattern: z.string().optional().describe("Strum over eighth notes: D down, U up, d/u soft, X muted chuck, P palm-muted, - rest. Default D-DU-UDU"),
  fingerpick: z.string().optional().describe("Picking over eighth notes instead of strumming: string numbers or p/i/m/a, like \"p 3 2 1 2 3 2 3\""),
  notes: z.array(note).optional(),
  tab: z.string().optional().describe("Six-line ASCII tab for this bar, high e on top"),
})

const tools = [
  ["open_guitar", "Opens the guitar in the person's browser (or finds it if open) and says whether sound is on.", {}, async () => {
    if (!(await ensurePage())) return { ...text(`Could not open the page. Ask the person to open ${pageUrl}`), isError: true }
    const settings = await call("settings")
    return text({ url: pageUrl, soundOn: lastStatus !== "silent", ...(settings.result ?? {}), next: lastStatus === "silent" ? "Ask the person to click \"Turn on sound\" once." : "Ready to play." })
  }],
  ["guitar_settings", "Everything about the guitar now: instrument, tuning, capo, tempo, tone, effects and feel.", {}, () => run("settings", [])],
  ["set_instrument", "Changes the guitar.", { instrument: z.enum(["acoustic-steel", "acoustic-nylon", "electric-clean", "electric-jazz", "electric-crunch", "electric-lead"]) }, a => run("setInstrument", [a.instrument])],
  ["set_tuning", "Retunes all six strings: a named tuning or six notes low to high.", { tuning: z.string().describe("standard, drop-d, half-step-down, full-step-down, drop-c, open-g, open-d, open-e, open-c, dadgad, or six notes like \"D2 A2 D3 G3 B3 E4\"") }, a => run("setTuning", [a.tuning])],
  ["tune_string", "Tunes one string to a note (\"D2\") or nudges it by cents (+/-).", { string: z.number().int().min(1).max(6), target: z.union([z.string(), z.number()]).describe("A note like \"D2\", or cents like -12") }, a => run("tuneString", [a.string, a.target])],
  ["tune_up", "Brings every string back to perfect pitch.", {}, () => run("tuneUp", [])],
  ["knock_out_of_tune", "Detunes strings randomly, like a guitar that drifted, for practising tuning by ear with check_tuning.", { cents: z.number().min(0).max(100).optional() }, a => run("drift", [a.cents ?? 25])],
  ["set_capo", "Clamps a capo on a fret, 0 removes it. Chords and frets then count from the capo.", { fret: z.number().int().min(0).max(12) }, a => run("setCapo", [a.fret])],
  ["set_tempo", "Beats per minute for the next things played.", { bpm: z.number().min(20).max(320) }, a => run("setTempo", [a.bpm])],
  ["set_swing", "0 straight, up to 0.4 for a heavy shuffle feel.", { amount: z.number().min(0).max(0.4) }, a => run("setSwing", [a.amount])],
  ["set_volume", "Master volume, 0 to 1.", { volume: z.number().min(0).max(1) }, a => run("setVolume", [a.volume])],
  ["set_tone", "EQ: bass, mid and treble, each -1 to 1.", { bass: z.number().min(-1).max(1).optional(), mid: z.number().min(-1).max(1).optional(), treble: z.number().min(-1).max(1).optional() }, a => run("setTone", [a])],
  ["set_effects", "Effects, each 0 to 1: drive (distortion), chorus, delay, reverb; delayTime in seconds.", { drive: z.number().min(0).max(1).optional(), chorus: z.number().min(0).max(1).optional(), delay: z.number().min(0).max(1).optional(), delayTime: z.number().min(0.05).max(1.5).optional(), reverb: z.number().min(0).max(1).optional() }, a => run("setEffects", [a])],
  ["set_feel", "How the hand plays: strumSpeed (ms between strings), humanize (0 robotic to 1 loose), noise (pick and fret noise).", { strumSpeed: z.number().min(4).max(60).optional(), humanize: z.number().min(0).max(1).optional(), noise: z.number().min(0).max(1).optional() }, a => run("setFeel", [a])],
  ["chord_shape", "How a chord is fingered in the current tuning (frets low E first, from the capo) and the notes it sounds. Plays nothing.", { chord: z.string() }, a => run("chordShape", [a.chord])],
  ["pluck", "Plays one note and reports what was heard.", { string: z.number().int().min(1).max(6), fret: z.number().int().min(0).max(24), technique: technique.optional(), bend: z.number().optional(), to: z.number().int().optional(), beats: z.number().optional(), velocity: z.number().min(0).max(1).optional() }, a => run("pluck", [a.string, a.fret, a.technique ?? "pick", { bend: a.bend, to: a.to, beats: a.beats, velocity: a.velocity }])],
  ["strum", "Strums a chord once and lets it ring: a name (Am, F#m7, D/F#) or frets low to high (x32010).", { chord: z.string(), direction: z.enum(["down", "up"]).optional(), velocity: z.number().min(0).max(1).optional(), palmMute: z.boolean().optional() }, a => run("strum", [a.chord, a.direction ?? "down", { velocity: a.velocity, palmMute: a.palmMute }])],
  ["play_chords", "Plays chords one per bar with a strum pattern; reports what was heard.", { chords: z.array(z.string()), pattern: z.string().optional(), tempo: z.number().optional(), repeat: z.number().int().min(1).max(16).optional() }, a => run("playChords", [a.chords, a.pattern ?? "D-DU-UDU", { tempo: a.tempo, repeat: a.repeat }])],
  ["play_tab", "Plays six-line ASCII tab (high e on top) with h, p, /, \\, b, ~, x and <12> marks. Each dash column is one step.", { tab: z.string(), tempo: z.number().optional(), stepsPerBeat: z.number().int().min(1).max(16).optional().describe("Columns per beat, default 4"), title: z.string().optional() }, a => run("playTab", [a.tab, { tempo: a.tempo, stepsPerBeat: a.stepsPerBeat, title: a.title }])],
  ["play_notes", "Plays single notes timed in beats (a melody, a riff, a solo).", { notes: z.array(note), tempo: z.number().optional(), title: z.string().optional() }, a => run("playNotes", [a.notes, { tempo: a.tempo, title: a.title }])],
  ["play_song", "Plays a whole song from sections of bars (chords + strum pattern, fingerpicking, notes or tab per bar), in an optional form order. Returns what was heard; very long songs return early, then use last_heard.", {
    title: z.string().optional(), tempo: z.number().optional(), beatsPerBar: z.number().int().min(1).max(12).optional(), swing: z.number().min(0).max(0.4).optional(),
    sections: z.array(z.object({ name: z.string().optional(), repeat: z.number().int().min(1).max(16).optional(), bars: z.array(bar) })).optional(),
    bars: z.array(bar).optional(),
    form: z.array(z.string()).optional().describe("Section names in play order, like [\"intro\",\"verse\",\"chorus\",\"verse\",\"chorus\"]"),
  }, a => run("playSong", [a], 55000)],
  ["stop", "Stops playing at once.", {}, () => run("stop", [])],
  ["check_tuning", "Plays each open string alone, listens, and says how many cents each is off.", {}, () => run("checkTuning", [], 30000)],
  ["last_heard", "What the guitar heard the last time it played.", {}, () => run("lastHeard", [])],
  ["page_snapshot", "Every control on the guitar page as UI SDK reports it to agents (refs, labels, values, actions).", {}, () => run("__snapshot", [])],
  ["page_act", "Runs UI SDK agent steps on the page's controls directly, like [{ref: \"Capo\", action: \"setValue\", args: [3]}].", { steps: z.array(z.object({ ref: z.string(), action: z.string(), args: z.array(z.any()).optional() })) }, a => run("__act", [{ steps: a.steps }])],
]

for (const [name, description, shape, handler] of tools) server.registerTool(name, { description, inputSchema: shape }, handler)

await server.connect(new StdioServerTransport())
log(`ready (${tools.length} tools). The guitar opens on the first tool call.`)

const shutdown = () => { for (const client of wss.clients) client.close(); http.close(); process.exit(0) }
process.stdin.on("end", shutdown)
process.on("SIGINT", shutdown)
process.on("SIGTERM", shutdown)
