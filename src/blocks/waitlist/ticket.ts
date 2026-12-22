/* Draws the ticket: card stock, a perforated stub, a foil number and the tear.
   Plain WebGL2, no library. Text and the form stay in the DOM above the canvas, and are printed on the
   paper only while it moves.

   Everything is laid out in ticket space, in CSS pixels: `u` runs from the pass to the stub and `v`
   runs along the perforation, starting where the tear starts. One shader then covers a stub on the
   right (left to right), on the left (right to left) and underneath (phones). */

export type Layout = {
  width: number
  height: number
  /** Where the perforation sits, measured from the pass side. */
  cut: number
  /** The stub is under the pass instead of beside it. */
  upright: boolean
  mirror: boolean
  /** Room around the card for its shadow and for the falling stub: top, right, bottom, left. */
  pad: readonly [number, number, number, number]
}

export type Pose = {
  /** Torn length of the perforation, 0 to 1. */
  torn: number
  /** How far the stub has turned away, in radians. */
  angle: number
  /** How far the pass has given the other way, in radians. */
  give: number
  /** Height of the lifted corner, in pixels. */
  lift: number
  /** The stub once it is free: offset x and y, turn in radians, tumble in radians, opacity. */
  stub: readonly [number, number, number, number, number]
  /** Card tilt in radians, around x and around y. */
  tilt: readonly [number, number]
  /** Moves the studio lights across the foil. */
  sweep: number
  /** Pointer in card pixels and its strength. */
  light: readonly [number, number, number]
  /** Sideways move of the pass, in pixels. */
  shift: number
}

export type Look = {
  paper: Colour
  edge: Colour
  foil: Colour
  shade: number
  /** Corner radius in pixels and strength of the paper's grain, 1 being the scanned sheet as it is. */
  corner: number
  grain: number
}
type Colour = readonly [number, number, number]

const EYE = 1500

const deform = `
uniform vec4 uTicket;   // length, cross size, cut, softness of the bend at the tear tip
uniform vec4 uTear;     // torn length px, turn of the stub, lift px, turn of the pass
uniform float uPiece;   // 0 pass, 1 stub
// Tearing swings each half around the tip of the tear. What is still joined stays put, so the paper
// bends along a diagonal that runs from the tip to the far corner.
vec3 bend(vec2 p){
  float a = uPiece > .5 ? uTear.y : -uTear.w;
  vec2 q = vec2(p.x - uTicket.z, p.y - uTear.x);
  float side = abs(q.x), w = smoothstep(0., 1., (side * 1.1 - q.y) / (uTicket.w + side * 1.6));
  vec2 r = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  float free = max((uTear.x - clamp(p.y, 0., uTicket.y)) / uTicket.y, 0.);   // the shadow reaches past the card, the lift does not
  float far = uPiece > .5 ? clamp(side / (uTicket.x - uTicket.z), 0., 1.) : 0.;
  float z = uTear.z * free * free * mix(.25, 1., far) * mix(.18, 1., uPiece);
  return vec3(mix(q, r, w) + vec2(uTicket.z, uTear.x), z);
}`

const VERT = `#version 300 es
precision highp float;
in vec2 aGrid;
uniform vec4 uRect, uFrame;      // piece bounds in ticket space; canvas size and card origin
uniform vec2 uCard, uTilt;       // card width and height on screen; tilt around x and y
uniform vec2 uFlip;              // upright, mirror
uniform vec4 uStub; uniform vec2 uMid; uniform vec3 uDrop; uniform float uShift;
out vec2 vP, vQ, vXY; out vec3 vN; out float vZ;
${deform}
vec2 screen(vec2 q){ return uFlip.x > .5 ? vec2(uFlip.y > .5 ? q.y : uCard.x - q.y, q.x) : vec2(uFlip.y > .5 ? uCard.x - q.x : q.x, q.y); }
vec3 place(vec2 p){
  vec3 q = bend(p);
  if (uPiece > .5) {
    vec3 r = q - vec3(uMid, 0.);
    float ct = cos(uStub.w), st = sin(uStub.w);
    r = vec3(r.x, r.y * ct - r.z * st, r.y * st + r.z * ct);
    float c = cos(uStub.z), s = sin(uStub.z);
    r.xy = vec2(r.x * c - r.y * s, r.x * s + r.y * c);
    q = r + vec3(uMid + uStub.xy, 0.);
  }
  return vec3(screen(q.xy) + vec2(uPiece > .5 ? 0. : uShift, 0.), q.z);
}
void main(){
  vec2 p = mix(uRect.xy, uRect.zw, aGrid);
  vec3 a = place(p), b = place(p + vec2(2., 0.)) - a, c = place(p + vec2(0., 2.)) - a;
  vec3 n = normalize(cross(b, c)); if (n.z < 0.) n = -n;
  // The same turn CSS gives the text: rotateX(x) rotateY(y), around the middle of the card
  vec2 mid = uCard * .5, co = cos(uTilt), si = sin(uTilt);
  vec3 v = vec3(a.xy - mid, a.z);
  v = vec3(v.x * co.y + v.z * si.y, v.y, v.z * co.y - v.x * si.y);
  v = vec3(v.x, v.y * co.x - v.z * si.x, v.y * si.x + v.z * co.x);
  vP = p; vQ = screen(p); vN = n; vZ = v.z; vXY = a.xy;
  vec2 s = mid + (uDrop.z > 0. ? v.xy + uDrop.xy * (1. + max(v.z, 0.) * uDrop.z) : v.xy * (${EYE}. / (${EYE}. - v.z)) + uDrop.xy);
  vec2 clip = (s + uFrame.zw) / uFrame.xy * 2. - 1.;
  gl_Position = vec4(clip.x, -clip.y, 0., 1.);
}`

const shape = `
uniform sampler2D uGrain;
uniform vec4 uTicket, uTear; uniform float uPiece, uTexel, uRadius, uNotch;
float grain(vec2 p){ return texture(uGrain, p * uTexel).r; }
float box(vec2 p, vec2 size, float r){ vec2 q = abs(p - size * .5) - size * .5 + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
// Distance to the card's edge. Torn rows end in short fibres, joined rows run on under the stub.
float card(vec2 p, float holes){
  if (holes < .5 && uTear.x >= uTicket.y)                                  // a loose half casts its own shadow
    return uPiece > .5 ? box(p - vec2(uTicket.z, 0.), uTicket.xy - vec2(uTicket.z, 0.), uRadius) : box(p, uTicket.zy, uRadius);
  float d = box(p, uTicket.xy, uRadius);
  if (holes > .5) d = max(d, uNotch - min(length(p - vec2(uTicket.z, 0.)), length(p - vec2(uTicket.z, uTicket.y))));
  float run = p.y - uNotch - 5.;
  if (holes > .5 && run > 0. && p.y < uTicket.y - uNotch - 5.)
    d = max(d, 1.55 - length(vec2(p.x - uTicket.z, mod(run, 7.5) - 3.75)));
  float torn = p.y < uTear.x || uTear.x >= uTicket.y ? 1. : 0.;
  float fibre = (grain(vec2(p.y * .9, uPiece * 40.)) - .59) * 2.6;
  float edge = uTicket.z + torn * fibre;
  return uPiece > .5 ? max(d, edge - p.x) : max(d, p.x - edge - (1. - torn) * (holes > .5 ? 1. : 1e4));
}`

const FRAG = `#version 300 es
precision highp float;
in vec2 vP, vQ, vXY; in vec3 vN; in float vZ; out vec4 outColor;
uniform sampler2D uMask, uInk;
uniform vec2 uCard, uTilt; uniform vec3 uPaper, uEdge, uFoil, uOldPaper, uOldEdge, uOldFoil, uLight;
uniform float uSweep, uFade, uPass, uShade, uRoll, uTooth, uPress, uPrinted; uniform vec2 uNear;
${shape}
vec3 srgb(vec3 c){ c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
float ink(vec2 q, float lod){ return textureLod(uMask, q / uCard, lod).r; }

// The room the foil mirrors: a dim studio with a row of tall windows, each with a dark post and a strip
// light beside it. The row repeats, so there is something to catch at every angle.
float hump(float x, float at, float left, float right){ x -= at; return exp(-x * x / (x < 0. ? left * left : right * right)); }
float room(vec3 r){
  // A narrow card would see only a slice of it, so the room comes closer
  float x = mod(r.x * .94 * clamp(900. / uCard.x, 1., 2.2) + r.y * .62 + uSweep + .53, .72) - .36;
  float level = .37 + .14 * smoothstep(.5, -.5, r.y) + .34 * hump(x, .02, .19, .24);
  level += 1.05 * hump(x, 0., .045, .14);
  level -= .16 * hump(x, .235, .07, .04);
  level += .45 * hump(x, .30, .04, .03);
  return level;
}

void main(){
  if (uPass < .5) {                                  // shadow
    float up = max(vZ, 0.);
    float soft = 52. + up * .6, wide = 1. - smoothstep(-soft, soft, card(vP, 0.));
    float near = 1. - smoothstep(-7., 9. + up * .4, card(vP + uNear, 0.));
    outColor = vec4(0., 0., 0., (1. - (1. - wide * wide * .42) * (1. - near * .20 / (1. + up * .06))) * uFade * uShade);
    return;
  }
  float d = card(vP, 1.);
  float px = max(fwidth(vP.x) + fwidth(vP.y), .5) * .5;
  float cover = clamp(.5 - d / px, 0., 1.) * uFade;
  if (cover <= 0.) discard;
  // A new colour is rolled on from the pass to the stub, and the grain breaks up the wet edge
  float inked = smoothstep(-3., 3., uRoll - vP.x + (grain(vP * .8) - .59) * 60.);
  vec3 paper = mix(uOldPaper, uPaper, inked), foil = mix(uOldFoil, uFoil, inked);
  if (uPass < 1.5) { outColor = vec4(srgb(mix(uOldEdge, uEdge, inked)) * cover, cover); return; }   // the card's cut side

  // The scanned cotton stock, read as height
  // Two turned copies of the sheet, so no fibre shows up twice at an even step
  vec2 w = mat2(.83, .56, -.56, .83) * vP * .81 + 17.;
  vec2 g = .72 * vec2(grain(vP + vec2(.5, 0.)) - grain(vP - vec2(.5, 0.)), grain(vP + vec2(0., .5)) - grain(vP - vec2(0., .5)))
         + .72 * vec2(grain(w + vec2(.5, 0.)) - grain(w - vec2(.5, 0.)), grain(w + vec2(0., .5)) - grain(w - vec2(0., .5)));
  vec2 slow = vec2(grain(vP * .06 + 3.) - .6, grain(vP * .06 + 41.) - .6);
  float tone = grain(vP * .31 + 7.) - .6;

  // The die pressed the number in: walls from a blurred copy of the print
  vec2 q = vQ; float e = .5;      // small letters get a shallower press
  float m = ink(q, 0.);
  vec2 wall = vec2(ink(q + vec2(e, 0.), .6) - ink(q - vec2(e, 0.), .6), ink(q + vec2(0., e), .6) - ink(q - vec2(0., e), .6));

  vec3 n = normalize(vec3(vN.xy + uTilt.yx * vec2(1., -1.), vN.z));
  vec3 key = normalize(vec3(-.42, -.62, .72));
  vec3 np = normalize(n + vec3(-g * 1.5 * uTooth + wall * .45 * uPress, 0.));
  float lit = max(dot(np, key), 0.) / key.z;
  vec3 col = paper * (.42 + .58 * lit) * (1. + tone * .10 * uTooth);

  // Cut edges catch the light on the side that faces it; torn fibres show the pale core
  float rim = smoothstep(-1.5, -.2, d);
  vec2 out2 = vec2(card(vP + vec2(.8, 0.), 1.) - card(vP - vec2(.8, 0.), 1.), card(vP + vec2(0., .8), 1.) - card(vP - vec2(0., .8), 1.));
  col *= 1. + rim * clamp(dot(normalize(out2 + 1e-4), key.xy) * .55, -.35, .5);
  float near = abs(vP.x - uTicket.z);
  if (vP.y < uTear.x) col = mix(col, mix(col, vec3(.9), .55), smoothstep(3.6, .4, near));

  // Foil: a thin metal mirror that follows the card
  vec3 v = normalize(vec3(uCard * .5 - vXY, ${EYE}.));
  vec3 nf = normalize(n + vec3((-g * .035 + slow * .055) * mix(.45, 1., uPress) + wall * .22 * uPress, 0.));
  vec3 r = reflect(-v, nf);
  float shine = room(r);
  vec3 toLight = normalize(vec3(uLight.xy - vXY, 260.)), hv = normalize(toLight + v);
  float nh = max(dot(nf, hv), 0.), a2 = .035, k = nh * nh * (a2 - 1.) + 1.;
  shine += uLight.z * a2 / (3.14159 * k * k) * .10;
  vec3 f = foil + (1. - foil) * pow(1. - max(dot(nf, v), 0.), 5.);
  vec3 metal = f * shine;
  col = mix(col, metal / (1. + max(metal - .55, 0.) * .62), m);         // roll the brightest light off, so it never goes flat
  col = srgb(col);
  if (uPrinted > .5) { vec4 ink = texture(uInk, vQ / uCard); col = ink.rgb * mix(.9, 1., clamp(lit, 0., 1.)) + col * (1. - ink.a); }
  outColor = vec4(col * cover, cover);
}`

const clamp = (n: number) => Math.min(1, Math.max(0, n))
/** Width of the bend at the tip of the tear, as a share of the card. It widens away from the tip. */
const CURL = 0.15

/** Where the shader's bend puts one point of the stub, so a hand can hold on to it. */
export function bend({ width, height, cut, upright }: Layout, torn: number, angle: number, [u, v]: readonly [number, number]) {
  const cross = upright ? width : height, tip = torn * cross, x = u - cut, y = v - tip, side = Math.abs(x), n = clamp((side * 1.1 - y) / (cross * CURL + side * 1.6))
  const w = n * n * (3 - 2 * n), c = Math.cos(angle), s = Math.sin(angle)
  return [cut + x + (x * c - y * s - x) * w, tip + y + (x * s + y * c - y) * w] as const
}

export function createTicket(canvas: HTMLCanvasElement, tile: string, ready: () => void) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true })
  if (!gl) return null
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    return shader
  }
  const program = gl.createProgram()!
  const shaders = [compile(gl.VERTEX_SHADER, VERT), compile(gl.FRAGMENT_SHADER, FRAG)]
  for (const shader of shaders) gl.attachShader(program, shader)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.error(shaders.map(s => gl.getShaderInfoLog(s)).join("\n") || gl.getProgramInfoLog(program))
    return null
  }
  gl.useProgram(program)
  const names = new Map<string, WebGLUniformLocation | null>()
  const at = (name: string) => {
    if (!names.has(name)) names.set(name, gl.getUniformLocation(program, name))
    return names.get(name)!
  }

  // One grid, stretched over whichever piece is being drawn
  const N = 36, grid: number[] = []
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const [a, b, c, d] = [x / N, y / N, (x + 1) / N, (y + 1) / N]
    grid.push(a, b, c, b, a, d, c, b, c, d, a, d)
  }
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grid), gl.STATIC_DRAW)
  const spot = gl.getAttribLocation(program, "aGrid")
  gl.enableVertexAttribArray(spot)
  gl.vertexAttribPointer(spot, 2, gl.FLOAT, false, 0, 0)

  const paper = gl.createTexture(), mask = gl.createTexture(), print = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, paper)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([150]))
  let size = 1, live = true
  const image = new Image()
  image.onload = () => {
    if (!live || gl.isContextLost()) return
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, paper)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    size = image.naturalWidth
    ready()
  }
  image.src = tile

  const blank = () => { const sheet = document.createElement("canvas"); return { sheet, pen: sheet.getContext("2d")! } }
  const foil = blank(), ink = blank()
  let layout: Layout | undefined, ratio = 1, press = 1

  gl.enable(gl.BLEND)
  gl.uniform1i(at("uGrain"), 0)
  gl.uniform1i(at("uMask"), 1)
  gl.uniform1i(at("uInk"), 2)
  /** Draw on a flat sheet the size of the card, then hand it to the shader. */
  function sheetTo({ sheet, pen }: ReturnType<typeof blank>, unit: number, texture: WebGLTexture, back: string, draw: (pen: CanvasRenderingContext2D) => void) {
    if (!layout || !layout.width || !layout.height) return
    const colour = unit > 1
    sheet.width = Math.round(layout.width * ratio)
    sheet.height = Math.round(layout.height * ratio)
    if (back) { pen.fillStyle = back; pen.fillRect(0, 0, sheet.width, sheet.height) }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0)
    pen.fillStyle = "#fff"
    draw(pen)
    gl!.activeTexture(gl!.TEXTURE0 + unit)
    gl!.bindTexture(gl!.TEXTURE_2D, texture)
    gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL, colour)
    gl!.texImage2D(gl!.TEXTURE_2D, 0, colour ? gl!.RGBA8 : gl!.R8, colour ? gl!.RGBA : gl!.RED, gl!.UNSIGNED_BYTE, sheet)
    if (!colour) gl!.generateMipmap(gl!.TEXTURE_2D)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, colour ? gl!.LINEAR : gl!.LINEAR_MIPMAP_LINEAR)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE)
  }

  return {
    layout(next: Layout) {
      layout = next
      ratio = Math.min(2, devicePixelRatio || 1)
      const [top, right, bottom, left] = next.pad
      const w = Math.round((next.width + left + right) * ratio), h = Math.round((next.height + top + bottom) * ratio)
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h
    },
    /** Redraw what is stamped in foil. `draw` works in card pixels, and `size` is the height of the letters. */
    stamp(size: number, draw: (pen: CanvasRenderingContext2D) => void) {
      press = clamp((size - 24) / 100)
      sheetTo(foil, 1, mask, "#000", draw)
    },
    /** Print the text and the form on the paper, so they bend with it. */
    ink(draw: (pen: CanvasRenderingContext2D) => void) { sheetTo(ink, 2, print, "", draw) },
    /** `old` is the look being printed over, and `rolled` how far the new one has got, 0 to 1. */
    draw(pose: Pose, look: Look, printed: boolean, old = look, rolled = 1) {
      if (!layout || gl.isContextLost()) return
      const { width, height, upright, mirror, cut, pad } = layout
      const length = upright ? height : width, cross = upright ? width : height
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform4f(at("uTicket"), length, cross, cut, cross * CURL)
      gl.uniform4f(at("uTear"), pose.torn * cross, pose.angle, pose.lift, pose.give)
      gl.uniform4f(at("uFrame"), canvas.width / ratio, canvas.height / ratio, pad[3], pad[0])
      gl.uniform2f(at("uCard"), width, height)
      gl.uniform2f(at("uFlip"), upright ? 1 : 0, mirror ? 1 : 0)
      gl.uniform2f(at("uMid"), (cut + length) / 2, cross / 2)
      gl.uniform4f(at("uStub"), pose.stub[0], pose.stub[1], pose.stub[2], pose.stub[3])
      gl.uniform2f(at("uTilt"), pose.tilt[0], pose.tilt[1])
      gl.uniform1f(at("uSweep"), pose.sweep)
      gl.uniform3f(at("uLight"), ...pose.light)
      gl.uniform3f(at("uPaper"), ...look.paper)
      gl.uniform3f(at("uEdge"), ...look.edge)
      gl.uniform3f(at("uFoil"), ...look.foil)
      gl.uniform3f(at("uOldPaper"), ...old.paper)
      gl.uniform3f(at("uOldEdge"), ...old.edge)
      gl.uniform3f(at("uOldFoil"), ...old.foil)
      gl.uniform1f(at("uRoll"), -40 + rolled * (length + 80))
      gl.uniform1f(at("uTooth"), look.grain)
      gl.uniform1f(at("uPress"), press)
      gl.uniform1f(at("uPrinted"), printed ? 1 : 0)
      gl.uniform1f(at("uShift"), pose.shift)
      gl.uniform1f(at("uShade"), look.shade)
      gl.uniform1f(at("uTexel"), ratio / size)
      gl.uniform1f(at("uRadius"), Math.min(look.corner, cross / 3))
      gl.uniform1f(at("uNotch"), 9)
      const piece = (index: 0 | 1, margin: number) => {
        gl.uniform1f(at("uPiece"), index)
        gl.uniform1f(at("uFade"), index ? pose.stub[4] : 1)
        gl.uniform4f(at("uRect"), index ? cut - (pose.torn ? margin : Math.min(margin, 4)) : -margin, -margin, index ? length + margin : margin > 4 ? (pose.torn < 1 ? length : cut) + margin : cut + 4, cross + margin)
        gl.drawArrays(gl.TRIANGLES, 0, N * N * 6)
      }
      // The contact shadow sits right under the card, so undo most of the long shadow's offset
      const cast = [6 + pose.tilt[1] * 60, 24 - pose.tilt[0] * 60] as const
      const back = [cast[0] * 0.8, cast[1] * 0.8 - 1]
      gl.uniform2f(at("uNear"), ...(upright ? [back[1], mirror ? back[0] : -back[0]] : [mirror ? -back[0] : back[0], back[1]]) as [number, number])
      const both = (pass: number, margin: number, drop: [number, number, number]) => {
        gl.uniform1f(at("uPass"), pass)
        gl.uniform3f(at("uDrop"), ...drop)
        piece(0, margin)
        if (pose.stub[4] > 0) piece(1, margin)
      }
      gl.blendEquation(gl.MAX)
      both(0, pose.torn ? 260 : 84, [cast[0], cast[1], 0.05])
      gl.blendEquation(gl.FUNC_ADD)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      const side: [number, number, number] = [pose.tilt[1] * 14, 1.8 - pose.tilt[0] * 10, 0]
      both(1, 2, side)
      both(2, 2, [0, 0, 0])
    },
    destroy() {
      live = false
      image.onload = null
      for (const texture of [paper, mask, print]) gl.deleteTexture(texture)
      for (const shader of shaders) gl.deleteShader(shader)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
      // Give the context back, unless the same canvas is mounted again, as React does in development
      setTimeout(() => { if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext() })
    },
  }
}

export type Ticket = NonNullable<ReturnType<typeof createTicket>>
