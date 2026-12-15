/**
 * "From wireframe to product": the opening animation of the colour picker's preview.
 *
 * The finished preview (DesignCanvas in ThemeSelector.tsx) is measured first, then built
 * up in front of the visitor: a layout grid and wireframe, redlines with the real spacing
 * values, the chosen colour pouring in at the first click, then type, components and work,
 * and finally the selection on "View work". Everything is measured in the canvas's own
 * (untransformed) pixels, so it lines up at every breakpoint and inside the scaled mobile
 * preview.
 *
 * It always ends on the untouched DesignCanvas: when the sequence finishes, the canvas is
 * resized, or the selector closes, every animation is cancelled and every overlay removed.
 */

const START = 0.35 // lets the selector's own entrance begin first
/** The faces the preview renders (tailwind.config.ts: display = Playfair Display, body = Inter). */
const PREVIEW_FONTS = ['700 13px "Playfair Display"', '600 28px "Playfair Display"', '400 11px Inter', '600 10px Inter']
const EASE = 'cubic-bezier(.2,.8,.2,1)'
const MOVE = 'cubic-bezier(.45,0,.2,1)'
const CURSOR_SVG =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 1.5 13.5 7 8 8.4 5.6 14z" fill="var(--tsb-accent)" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>'

type Box = { x: number; y: number; w: number; h: number }

/** Position of el inside ancestor in layout pixels (ignores CSS transforms). */
function boxIn(el: HTMLElement, ancestor: HTMLElement): Box {
  let x = 0
  let y = 0
  let node: HTMLElement | null = el
  while (node && node !== ancestor) {
    x += node.offsetLeft
    y += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight }
}

/** One box per rendered line of text in el, in layout pixels relative to ancestor. */
function textLines(el: HTMLElement, ancestor: HTMLElement): Box[] {
  const outer = boxIn(el, ancestor)
  const rect = el.getBoundingClientRect()
  if (!rect.width || !rect.height) return [outer]
  const kx = el.offsetWidth / rect.width
  const ky = el.offsetHeight / rect.height
  const range = document.createRange()
  range.selectNodeContents(el)
  const lines = [...range.getClientRects()]
    .filter(r => r.width > 1)
    .map(r => ({ x: outer.x + (r.left - rect.left) * kx, y: outer.y + (r.top - rect.top) * ky, w: r.width * kx, h: r.height * ky }))
  return lines.length ? lines : [outer]
}

export function playDesignCanvasBuild(root: HTMLElement): () => void {
  const get = (key: string) => root.querySelector<HTMLElement>(`[data-build="${key}"]`)
  const all = (key: string) => [...root.querySelectorAll<HTMLElement>(`[data-build="${key}"]`)]
  const page = get('page')
  const under = get('under')
  const over = get('over')
  const stageSlot = get('stages')
  const parts = {
    home: get('home'), logo: get('logo'), links: get('links'), h1: get('h1'), lede: get('lede'),
    btnP: get('btnP'), btnG: get('btnG'), sel: get('sel'), cursor: get('cursor'),
  }
  const cards = all('card')
  const imgs = all('img')
  if (!page || !under || !over || !stageSlot || Object.values(parts).some(p => !p) || cards.length !== 3) return () => {}
  const p = parts as { [K in keyof typeof parts]: HTMLElement }

  const anims: Animation[] = []
  let stopped = false
  let observer: ResizeObserver | null = null
  root.classList.add('ts-building') // hide the finished page until the sequence takes over

  const stop = () => {
    if (stopped) return
    stopped = true
    observer?.disconnect()
    anims.forEach(a => a.cancel())
    under.replaceChildren()
    over.replaceChildren()
    stageSlot.replaceChildren()
    root.classList.remove('ts-building')
  }

  const A = (el: Element, frames: Keyframe[], at: number, dur: number, easing = EASE, fill: FillMode = 'both') => {
    const a = el.animate(frames, { delay: (START + at) * 1000, duration: dur * 1000, easing, fill })
    anims.push(a)
    return a
  }
  const fadeIn = (el: Element, at: number, dur = 0.45, from = 'translateY(4px)') =>
    A(el, [{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], at, dur)
  const fadeOut = (el: Element, at: number, dur = 0.3) => A(el, [{ opacity: 1 }, { opacity: 0 }], at, dur, 'ease', 'forwards')
  const make = (parent: HTMLElement, className: string, style: Partial<CSSStyleDeclaration> = {}, html = '') => {
    const el = document.createElement('div')
    el.className = className
    Object.assign(el.style, style)
    if (html) el.innerHTML = html
    parent.appendChild(el)
    return el
  }
  const px = (b: Box) => ({ left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px` })

  const build = () => {
    if (stopped) return
    // ---- measure the finished page ----
    const W = page.clientWidth
    const H = page.clientHeight
    const cs = getComputedStyle(page)
    const padL = parseFloat(cs.paddingLeft)
    const padR = parseFloat(cs.paddingRight)
    const m = {
      logo: boxIn(p.logo, page), links: boxIn(p.links, page), h1: boxIn(p.h1, page), lede: boxIn(p.lede, page),
      btnP: boxIn(p.btnP, page), btnG: boxIn(p.btnG, page), cursor: boxIn(p.cursor, page),
      cards: cards.map(c => boxIn(c, page)), imgs: imgs.map(i => boxIn(i, page)),
    }
    const h1Lines = textLines(p.h1, page)
    const ledeLines = textLines(p.lede, page)

    // ---- the cursor's route; it ends exactly where the resting cursor sits ----
    const route = [
      { t: 1.45, x: W - 40, y: H - 30, click: false },
      { t: 2.05, x: m.h1.x + Math.min(m.h1.w, h1Lines[0].w) * 0.55, y: h1Lines[0].y + h1Lines[0].h * 0.55, click: true },
      { t: 2.6, x: m.lede.x + Math.min(130, m.lede.w * 0.5), y: ledeLines[0].y + ledeLines[0].h * 0.4, click: true },
      { t: 3.15, x: m.btnP.x + m.btnP.w / 2, y: m.btnP.y + m.btnP.h * 0.6, click: true },
      { t: 3.7, x: m.cards[1].x + m.cards[1].w / 2, y: m.cards[1].y + m.imgs[1].h * 0.45, click: true },
      { t: 4.9, x: m.cursor.x, y: m.cursor.y, click: false },
    ]
    const span = route.at(-1)!.t - route[0].t
    const traveller = make(over, 'tsb-cursor', {}, `${CURSOR_SVG}<span class="ts-cursor-tag" style="background-color:var(--tsb-accent);color:var(--tsb-on-accent)">Karishma</span>`)
    A(traveller, route.map((r, i) => ({ offset: (r.t - route[0].t) / span, transform: `translate(${r.x}px, ${r.y}px)`, opacity: i === 0 ? 0 : 1, easing: MOVE })), route[0].t, span, 'linear')
    A(traveller, [{ opacity: 1 }, { opacity: 0 }], 4.9, 0.01, 'linear', 'forwards')
    A(p.cursor, [{ opacity: 0 }, { opacity: 1 }], 4.9, 0.01, 'linear')
    route.filter(r => r.click).forEach(r => {
      const ring = make(over, 'tsb-click', { left: `${r.x + 2}px`, top: `${r.y + 2}px` })
      A(ring, [{ opacity: 0.9, transform: 'scale(.4)' }, { opacity: 0, transform: 'scale(1.8)' }], r.t, 0.45, 'ease-out', 'forwards')
    })

    // ---- 1. canvas and layout grid ----
    const canvas = make(under, 'tsb-canvas')
    const pour = make(under, 'tsb-pour')
    const cx = route[1].x + 2
    const cy = route[1].y + 2
    A(pour, [{ clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(${Math.hypot(W, H)}px at ${cx}px ${cy}px)` }], 2.05, 0.85, 'cubic-bezier(.6,0,.2,1)')
    fadeOut(canvas, 2.95, 0.01)
    const contentW = W - padL - padR
    const gutter = contentW > 420 ? 10 : 8
    const col = (contentW - gutter * 5) / 6
    for (let i = 0; i < 6; i++) {
      const g = make(over, 'tsb-grid', { left: `${padL + i * (col + gutter)}px`, width: `${col}px` })
      A(g, [{ opacity: 0, transform: 'scaleY(0)' }, { opacity: 1, transform: 'none' }], 0.05 + i * 0.04, 0.5)
      fadeOut(g, 4.35, 0.4)
    }

    // ---- 2. wireframe ----
    // one grey bar per real line of text, so the wireframe matches the copy it becomes
    const bar = (b: Box, i: number, hideAt: number, ratio = 0.6) => {
      const h = Math.max(4, Math.round(b.h * ratio))
      const el = make(over, 'tsb-wf', { ...px({ x: b.x, y: b.y + (b.h - h) / 2, w: b.w, h }), transformOrigin: 'left' })
      A(el, [{ opacity: 0, transform: 'scaleX(0)' }, { opacity: 1, transform: 'none' }], 0.3 + i * 0.07, 0.45)
      fadeOut(el, hideAt, 0.25)
    }
    bar(m.logo, 0, 2.05, 0.42)
    bar(m.links, 1, 2.05, 0.42)
    h1Lines.forEach((b, i) => bar(b, 2 + i, 2.05))
    ledeLines.forEach((b, i) => bar(b, 2 + h1Lines.length + i, 2.6, 0.5))
    ;[[m.btnP, 3.15], [m.btnG, 3.2]].forEach(([b, hideAt], i) => {
      const el = make(over, 'tsb-wf tsb-wf-pill', px(b as Box))
      fadeIn(el, 0.75 + i * 0.06, 0.35, 'scale(.9)')
      fadeOut(el, hideAt as number, 0.25)
    })
    m.cards.forEach((b, i) => {
      const im = m.imgs[i]
      const cross = `<svg viewBox="0 0 ${im.w} ${im.h}" style="height:${im.h}px" aria-hidden="true"><path d="M0 0L${im.w} ${im.h}M${im.w} 0L0 ${im.h}" stroke="currentColor" stroke-opacity=".22" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>`
      const el = make(over, 'tsb-wf tsb-wf-box', px(b), cross)
      make(el, 'tsb-wf', { left: '8px', top: `${im.h + Math.max(5, (b.h - im.h - 5) / 2)}px`, width: `${b.w * 0.5}px`, height: '5px' })
      fadeIn(el, 0.9 + i * 0.08, 0.4)
      fadeOut(el, 3.7 + i * 0.12, 0.3)
    })

    // ---- 3. redlines, labelled with the layout's own spacing values ----
    const spacing = (el: Element | null, prop: 'marginTop' | 'paddingLeft', fallback: number) =>
      (el && parseFloat(getComputedStyle(el)[prop])) || fallback
    const redline = (b: Box, value: number, labelLeft: number, labelTop: number) => {
      const el = make(over, 'tsb-red', px(b), `<span style="left:${labelLeft}px;top:${labelTop}px">${Math.round(value)}</span>`)
      fadeIn(el, 1.25, 0.3, 'scale(.6)')
      fadeOut(el, 4.3, 0.3)
    }
    // measured from the button row, not the buttons, so the values are the layout's spacing
    const row = boxIn(p.btnP.parentElement ?? p.btnP, page)
    const ledeBottom = m.lede.y + m.lede.h
    const rowBottom = row.y + row.h
    const grid = cards[0].parentElement
    redline({ x: m.btnP.x + 22, y: ledeBottom, w: 1, h: row.y - ledeBottom }, spacing(p.btnP.parentElement, 'marginTop', row.y - ledeBottom), 4, 1)
    redline({ x: m.btnG.x + m.btnG.w / 2, y: rowBottom, w: 1, h: m.cards[0].y - rowBottom }, spacing(grid, 'marginTop', m.cards[0].y - rowBottom), 4, 6)
    redline({ x: 0, y: h1Lines[0].y + h1Lines[0].h * 0.8, w: m.h1.x, h: 1 }, padL || m.h1.x, 5, -12)

    // ---- 4. visual design: the chosen finish pours in, then type, components and work ----
    fadeIn(p.logo, 2.1, 0.4)
    fadeIn(p.links, 2.15, 0.4)
    A(p.h1, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], 2.1, 0.65)
    A(p.lede, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], 2.65, 0.6)
    A(p.btnP, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], 3.2, 0.45)
    A(p.btnG, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], 3.3, 0.45)
    cards.forEach((card, i) => fadeIn(card, 3.75 + i * 0.12, 0.45, 'translateY(6px)'))
    imgs.forEach((img, i) => A(img, [{ opacity: 0, transform: 'scale(1.08)' }, { opacity: 1, transform: 'none' }], 3.85 + i * 0.12, 0.7))

    // ---- breadcrumb: Wireframe, Visual design, Home ----
    const wire = make(stageSlot, '', {}, 'Wireframe')
    const visual = make(stageSlot, '', {}, 'Visual design')
    fadeOut(wire, 2.0, 0.25)
    fadeIn(visual, 2.05, 0.3, 'translateY(3px)')
    fadeOut(visual, 4.45, 0.25).finished.then(() => stageSlot.replaceChildren()).catch(() => {})
    fadeIn(p.home, 4.6, 0.3, 'translateY(3px)')

    // ---- 5. ready: the selection lands on the primary action ----
    A(p.sel, [{ opacity: 0, transform: 'scale(1.18)' }, { opacity: 1, transform: 'none' }], 4.95, 0.28)

    root.classList.remove('ts-building') // the animations now hold every start state
    Promise.all(anims.map(a => a.finished)).then(stop).catch(() => {})

    // A layout change mid-way would misplace the overlays: settle on the finished page.
    let first = true
    observer = new ResizeObserver(() => {
      if (first) { first = false; return }
      if (page.clientWidth !== W || page.clientHeight !== H) stop()
    })
    observer.observe(page)
  }

  // Measure with the real fonts, or a late font swap would move the text under the overlays.
  // document.fonts.status is not enough: a face that has not been requested yet still reads
  // "loaded". When the faces are cached this runs synchronously, before the first paint.
  const fonts = document.fonts
  if (!fonts || PREVIEW_FONTS.every(f => fonts.check(f))) build()
  else {
    const timeout = new Promise(resolve => setTimeout(resolve, 2000))
    Promise.race([Promise.all(PREVIEW_FONTS.map(f => fonts.load(f))), timeout]).then(build, build)
  }

  return stop
}
