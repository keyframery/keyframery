/* Draws a piece of the page onto a canvas: its boxes, lines, text, fields and icons, where they are now.
   It covers what this block uses, which is flat colours, round corners and one line icon. */
export function copyOnto(pen: CanvasRenderingContext2D, from: HTMLElement, frame: HTMLElement, skip?: Element) {
  const home = frame.getBoundingClientRect(), zoom = home.width / (frame.offsetWidth || 1) || 1
  const place = (box: DOMRect) => ({ x: (box.left - home.left) / zoom, y: (box.top - home.top) / zoom, w: box.width / zoom, h: box.height / zoom })
  const inked = (colour: string) => !/^(transparent|rgba\(.*, 0\))$|\/ 0\)$/.test(colour)

  function write(text: string, x: number, top: number, style: CSSStyleDeclaration) {
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    pen.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing
    pen.textAlign = "left"
    pen.textBaseline = "alphabetic"
    pen.fillText(text, x, top + pen.measureText(text).fontBoundingBoxAscent)
  }

  function words(node: Text, style: CSSStyleDeclaration) {
    pen.fillStyle = style.color
    // Word by word, so wrapped lines and right to left text land where the page put them
    for (const { 0: word, index } of node.data.matchAll(/\S+/g)) {
      const range = document.createRange()
      range.setStart(node, index)
      range.setEnd(node, index + word.length)
      const { x, y } = place(range.getBoundingClientRect())
      write(word, x, y, style)
    }
  }

  function field(el: HTMLInputElement, style: CSSStyleDeclaration) {
    const { x, y, w, h } = place(el.getBoundingClientRect()), text = el.value || el.placeholder
    pen.fillStyle = getComputedStyle(el, el.value ? null : "::placeholder").color
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    pen.letterSpacing = style.letterSpacing
    const left = parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth), right = parseFloat(style.paddingRight) + parseFloat(style.borderRightWidth)
    const { width, fontBoundingBoxAscent: up, fontBoundingBoxDescent: low } = pen.measureText(text)
    pen.save()
    pen.beginPath()
    pen.rect(x + left, y, w - left - right, h)
    pen.clip()
    write(text, style.textAlign === "end" ? Math.max(x + left, x + w - right - width) : x + left - el.scrollLeft, y + (h - up - low) / 2, style)
    pen.restore()
  }

  function icon(el: SVGSVGElement, style: CSSStyleDeclaration) {
    const { x, y, w, h } = place(el.getBoundingClientRect()), view = el.viewBox.baseVal
    pen.save()
    pen.translate(x + w / 2, y + h / 2)
    pen.rotate((parseFloat(style.rotate) || 0) * Math.PI / 180)
    pen.scale(w / view.width, h / view.height)
    pen.translate(view.width / -2, view.height / -2)
    for (const path of el.querySelectorAll("path")) {
      const shape = new Path2D(path.getAttribute("d")!)
      if (style.fill !== "none") { pen.fillStyle = style.fill; pen.fill(shape) }
      if (style.stroke !== "none") {
        pen.strokeStyle = style.stroke
        pen.lineWidth = parseFloat(style.strokeWidth)
        pen.lineCap = pen.lineJoin = "round"
        pen.stroke(shape)
      }
    }
    pen.restore()
  }

  function walk(el: Element) {
    const style = getComputedStyle(el)
    if (el === skip || style.display === "none" || style.opacity === "0" && el !== from) return
    if (el instanceof SVGSVGElement) return icon(el, style)
    const box = place(el.getBoundingClientRect()), radius = parseFloat(style.borderTopLeftRadius) || 0
    const shape = (grow: number) => { pen.beginPath(); pen.roundRect(box.x - grow, box.y - grow, box.w + grow * 2, box.h + grow * 2, Math.max(0, radius + grow)) }
    if (el !== from && inked(style.backgroundColor)) { shape(0); pen.fillStyle = style.backgroundColor; pen.fill() }
    const top = parseFloat(style.borderTopWidth), bottom = parseFloat(style.borderBottomWidth), ring = parseFloat(style.outlineWidth)
    if (top) { shape(-top / 2); pen.strokeStyle = style.borderTopColor; pen.lineWidth = top; pen.stroke() }
    else if (bottom) { pen.fillStyle = style.borderBottomColor; pen.fillRect(box.x, box.y + box.h - bottom, box.w, bottom) }
    if (ring && style.outlineStyle === "solid") { shape(parseFloat(style.outlineOffset) + ring / 2); pen.strokeStyle = style.outlineColor; pen.lineWidth = ring; pen.stroke() }
    if (el instanceof HTMLInputElement) return field(el, style)
    if (style.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth) {
      let text = el.textContent ?? ""
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      pen.letterSpacing = style.letterSpacing
      while (text && pen.measureText(text + "…").width > box.w) text = text.slice(0, -1)
      pen.fillStyle = style.color
      return write(text + "…", box.x, box.y, style)
    }
    for (const node of el.childNodes) node instanceof Text ? words(node, style) : node instanceof Element && walk(node)
  }
  walk(from)
}
