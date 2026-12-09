// Prints the guitar's geometry (src/labs/guitar/geometry.ts) as JSON for the Blender render.
//   node scripts/guitar-geometry.ts > /tmp/guitar.json
import * as g from "../src/labs/guitar/geometry.ts"

const bodies: g.Body[] = ["acoustic", "classical", "electric"]
const out = {
  W: g.W, H: g.H, K: g.K, LEFT: g.LEFT, SCALE: g.SCALE,
  frameMm: { x0: -g.LEFT, x1: g.W / g.K - g.LEFT, y0: -g.H / 2 / g.K, y1: g.H / 2 / g.K },
  frets: Object.fromEntries(bodies.map(b => [b, Array.from({ length: g.FRETS[b] }, (_, i) => g.fretMm(i + 1))])),
  boardEnd: Object.fromEntries(bodies.map(b => [b, g.boardEndMm(b)])),
  boardHalf: { at0: g.boardHalfMm(0), slope: g.boardHalfMm(1) - g.boardHalfMm(0) },
  inlays: [3, 5, 7, 9, 15, 17, 19, 21].map(n => g.fingerMm(n)),
  inlay12: g.fingerMm(12),
  stringsAtNut: [1, 2, 3, 4, 5, 6].map(s => g.stringYmm(s, 0)),
  stringsAtSaddle: [1, 2, 3, 4, 5, 6].map(s => g.stringYmm(s, g.SCALE)),
  posts: [1, 2, 3, 4, 5, 6].map(s => g.postMm(s)),
  buttonY: g.BUTTON_Y,
  headLength: g.HEAD_LENGTH,
  soundhole: g.SOUNDHOLE,
  bridge: g.BRIDGE,
  pinX: g.PIN_X,
}
process.stdout.write(JSON.stringify(out, null, 1))
