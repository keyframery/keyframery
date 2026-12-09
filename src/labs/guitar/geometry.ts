/* A real guitar's geometry in millimetres, and how it maps onto the stage in pixels.
   One source for the drawn overlay (strings, fingers, capo, pick in ui.tsx) and the
   photographed body underneath (scripts/guitar-render.py reads this through scripts/guitar-geometry.ts),
   so every string lands on the rendered nut, frets and saddle. No imports: Node runs this file as is. */

export type Body = "acoustic" | "classical" | "electric"

/** Stage size in px, px per mm, and how far left of the nut the stage starts (mm): the whole guitar, headstock to tail, with room around it. */
export const W = 1640
export const H = 670
export const K = 1.49
export const LEFT = 196
export const CY = H / 2

/** Nut to saddle: a 25.4" steel-string scale. */
export const SCALE = 645

export const FRETS: Record<Body, number> = { acoustic: 20, classical: 19, electric: 22 }

/** Distance from the nut to fret n: the rule of 18, the 12th root of 2. */
export const fretMm = (n: number) => SCALE * (1 - 2 ** (-n / 12))

/** Fretboard half width: 43 mm at the nut, widening toward the body. */
export const boardHalfMm = (x: number) => 21.5 + x * 0.0175
export const boardEndMm = (body: Body) => fretMm(FRETS[body]) + 6

/** The strings spread from 35.2 mm at the nut to 54 mm at the saddle. */
export const stringHalfMm = (x: number) => 17.6 + (x / SCALE) * 9.4

/** y (mm) of string s (1 = high E, on top like tab) at x. */
export const stringYmm = (s: number, x: number) => -stringHalfMm(x) + ((s - 1) / 5) * 2 * stringHalfMm(x)

/** Middle of fret n's space, where a finger presses (n = 0 is just past the nut). */
export const fingerMm = (n: number) => (n <= 0 ? 8 : fretMm(n) - (fretMm(n) - fretMm(n - 1)) * 0.42)

/** Tuner posts on a 3 + 3 headstock: strings 1 to 3 on the top side, the G and D posts nearest the nut. */
export const POST_X = [118, 82, 46, 46, 82, 118]
export const POST_Y = 25
export const postMm = (s: number) => ({ x: -POST_X[s - 1], y: s <= 3 ? -POST_Y : POST_Y })
/** Where each tuner's button sits, past the headstock's edge. */
export const BUTTON_Y = 56
export const HEAD_LENGTH = 168

export const SOUNDHOLE = { x: 505, r: 50 }
export const BRIDGE = { x0: 628, x1: 672, half: 76 }
/** Bridge pins (steel strings) or the tie block (nylon) sit behind the saddle. */
export const PIN_X = 658

/** Where the pick waits and strikes: over the soundhole's far edge on an acoustic, between the pickups on an electric. */
export const PICK_X: Record<Body, number> = { acoustic: 560, classical: 560, electric: 576 }

/* ---- mm to stage px ---- */
export const px = (x: number) => (x + LEFT) * K
export const py = (y: number) => CY + y * K

export const fretX = (n: number) => px(fretMm(n))
export const NUT = px(0)
export const SADDLE = px(SCALE)
export const stringY = (s: number, xPx: number) => py(stringYmm(s, xPx / K - LEFT))
export const boardHalf = (xPx: number) => boardHalfMm(xPx / K - LEFT) * K
export const between = (n: number) => px(fingerMm(n))
export const post = (s: number) => ({ x: px(postMm(s).x), y: py(postMm(s).y) })
