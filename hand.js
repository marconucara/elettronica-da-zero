/*
 * Draws one hand as SVG and poses it.
 *
 * The right hand seen from the palm and the left hand seen from the back share
 * the same outline, with the thumb on the right. So there is a single drawing
 * with two surfaces: 'palm' and 'back'.
 *
 * Fingers are indexed from the thumb: 0 thumb, 1 index, 2 middle, 3 ring, 4 little.
 * Every finger has an extension from 0 (closed) to 1 (raised).
 */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const VIEW = { width: 470, height: 626 };
  // Notebook squares above the hand, one per finger, drawn by `squares()`.
  const SQUARE = { size: 72, right: 346, top: -112 };

  // Base point, angle from vertical, length, width at the base and at the tip.
  const THUMB = { x: 284, y: 432, angle: 43, length: 176, base: 82, tip: 48 };
  const LONG_FINGERS = [
    { x: 244, y: 288, angle: 8, length: 172, base: 49, tip: 41 },
    { x: 193, y: 275, angle: 1, length: 194, base: 49, tip: 43 },
    { x: 143, y: 283, angle: -6, length: 174, base: 48, tip: 41 },
    { x: 96, y: 307, angle: -14, length: 134, base: 45, tip: 36 },
  ];
  const FINGERS = [THUMB, ...LONG_FINGERS];

  const PALM =
    'M 74 306 C 70 350, 78 400, 96 446 C 106 474, 110 500, 110 560 L 264 560 ' +
    'C 264 530, 272 502, 298 476 C 318 452, 312 404, 290 372 C 276 350, 270 320, 268 288 ' +
    'C 250 262, 216 262, 193 262 C 160 262, 128 268, 112 284 C 96 292, 78 292, 74 306 Z';

  const THUMB_CLOSED = 'translate(271 440) rotate(-58)';
  const STUMP = 30;
  const CURL = 66;

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp01 = (t) => Math.max(0, Math.min(1, t));

  function el(name, attrs, parent) {
    const node = document.createElementNS(NS, name);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function fingerPath(length, base, tip, closed) {
    const r = tip / 2;
    const b = base / 2;
    const top = -(length - r);
    return (
      `M ${-b} 26 C ${-b} ${top * 0.35}, ${-r - 1} ${top * 0.5}, ${-r} ${top} ` +
      `A ${r} ${r} 0 0 1 ${r} ${top} ` +
      `C ${r + 1} ${top * 0.5}, ${b} ${top * 0.35}, ${b} 26` +
      (closed ? ' Z' : '')
    );
  }

  // The part of a closed finger that folds over the palm, towards the viewer.
  function curlPath(drop, width) {
    const w = width / 2;
    const r = Math.min(w, 21);
    const top = -STUMP;
    return (
      `M ${-w} ${top + r} A ${r} ${r} 0 0 1 ${-w + r} ${top} L ${w - r} ${top} ` +
      `A ${r} ${r} 0 0 1 ${w} ${top + r} L ${w - 1} ${drop - r} ` +
      `A ${r} ${r} 0 0 1 ${w - 1 - r} ${drop} L ${-w + 1 + r} ${drop} ` +
      `A ${r} ${r} 0 0 1 ${-w + 1} ${drop - r} Z`
    );
  }

  function nailPath(width, height) {
    const w = width / 2;
    return (
      `M ${-w} ${height * 0.35} C ${-w} ${-height * 0.25}, ${w} ${-height * 0.25}, ${w} ${height * 0.35} ` +
      `L ${w * 0.92} ${height * 0.8} C ${w * 0.6} ${height * 1.05}, ${-w * 0.6} ${height * 1.05}, ${-w * 0.92} ${height * 0.8} Z`
    );
  }

  class Hand {
    /**
     * @param {SVGElement} svg      empty <svg> to draw into
     * @param {'palm'|'back'} side  surface facing the viewer
     * @param {string[]} names      accessible name of each finger, thumb first
     * @param {(finger:number)=>void} onPress
     */
    constructor(svg, side, names, onPress) {
      this.side = side;
      this.names = names;
      this.extension = [0, 0, 0, 0, 0];
      this.target = [0, 0, 0, 0, 0];
      this.weights = null;
      this.frame = null;
      this.svg = svg;
      svg.setAttribute('viewBox', `0 0 ${VIEW.width} ${VIEW.height}`);
      svg.classList.add('hand', `hand-${side}`);
      this.build(onPress);
      this.draw();
    }

    build(onPress) {
      const root = this.svg;
      this.marks = el('g', { class: 'marks' }, root);
      const ink = el('g', { class: 'ink' }, root);
      const fill = el('g', { class: 'skin' }, root);
      const lines = el('g', { class: 'lines' }, root);
      this.curls = el('g', { class: 'curls' }, root);
      this.thumbLayer = el('g', {}, root);
      this.cuff(root);
      const labels = el('g', { class: 'labels' }, root);
      const hits = el('g', { class: 'hits' }, root);
      this.row = el('g', { class: 'squares', 'aria-hidden': 'true' }, root);
      this.row.style.display = 'none';

      this.parts = FINGERS.map((f, i) => {
        const place = `translate(${f.x} ${f.y}) rotate(${f.angle})`;
        const isPalmThumb = i === 0 && this.side === 'palm';
        const part = { spec: f, place, isPalmThumb };

        part.mark = el('path', { class: 'mark', transform: place }, this.marks);
        if (isPalmThumb) {
          part.group = el('g', {}, this.thumbLayer);
          part.fill = el('path', { class: 'skin' }, part.group);
          part.ink = el('path', { class: 'outline' }, part.group);
        } else {
          part.ink = el('path', { transform: place }, ink);
          part.fill = el('path', { transform: place }, fill);
        }

        const detail = isPalmThumb ? part.group : el('g', { transform: place }, lines);
        part.detail = el('g', { class: 'detail' }, detail);
        this.fingerDetail(part, f, i);

        if (this.side === 'palm' && i > 0) {
          part.curl = el('g', { transform: place }, this.curls);
          part.curlShape = el('path', { class: 'curl' }, part.curl);
          part.curlNail = el('path', { class: 'nail', d: nailPath(f.base * 0.5, 20) }, part.curl);
          part.curlLine = el('path', { class: 'crease' }, part.curl);
        }

        const rad = (f.angle * Math.PI) / 180;
        const reach = f.length + 27;
        const lx = f.x + Math.sin(rad) * reach;
        const ly = f.y - Math.cos(rad) * reach;
        part.label = el('text', { x: lx, y: ly, class: 'label' }, labels);

        this.square(part, i, lx, ly, onPress);
        part.hit = this.hitArea(f, i, place, reach + 22);
        part.hit.addEventListener('click', () => onPress(i));
        part.hit.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onPress(i);
          }
        });
        return part;
      });

      // The closed thumb lies over the other fingers, so its area goes on top.
      [...this.parts.slice(1), this.parts[0]].forEach((part) => hits.appendChild(part.hit));

      el('path', { d: PALM }, ink);
      el('path', { d: PALM }, fill);
      if (this.side === 'palm') {
        el('path', { class: 'crease', d: 'M 104 372 C 140 392, 190 386, 236 344' }, lines);
        el('path', { class: 'crease', d: 'M 100 414 C 136 420, 178 408, 214 382' }, lines);
        el('path', { class: 'crease', d: 'M 246 372 C 206 396, 188 440, 196 500' }, lines);
      } else {
        [[241, 312], [193, 302], [146, 308], [104, 326]].forEach(([x, y]) =>
          el('path', { class: 'crease', d: `M ${x - 11} ${y} q 11 7 22 0` }, lines)
        );
      }
      this.svg.setAttribute('role', 'group');
    }

    // Two areas per finger: where it stands when raised, where it lies when closed.
    hitArea(f, i, place, top) {
      const hit = el('g', { class: 'hit' });
      const box = (half, from, to) => `M ${-half} ${to} L ${-half} ${from} L ${half} ${from} L ${half} ${to} Z`;
      el('path', { class: 'area-up', transform: place, d: box(f.base / 2 + 2, -top, 40) }, hit);
      if (i > 0) {
        el('path', { class: 'area-down', transform: place, d: box(f.base / 2 + 2, -STUMP - 6, CURL + 6) }, hit);
      } else if (this.side === 'palm') {
        el('path', { class: 'area-down', transform: THUMB_CLOSED, d: box(35, -f.length * 0.9 - 8, 30) }, hit);
      } else {
        el('path', { class: 'area-down', d: 'M 244 366 L 326 366 L 326 486 L 244 486 Z' }, hit);
      }
      return hit;
    }

    square(part, i, x, y, onPress) {
      const { size, right, top } = SQUARE;
      const cx = right - i * size;
      const foot = top + size;
      el('path', { class: 'pencil', d: `M ${x} ${y - 26} C ${x} ${y - 60}, ${cx} ${foot + 50}, ${cx} ${foot + 8}` }, this.row);
      const cell = el('g', { class: 'square' }, this.row);
      el('rect', { x: cx - size / 2, y: top, width: size, height: size }, cell);
      part.digit = el('text', { x: cx, y: top + size / 2 + 2 }, cell);
      part.digit.textContent = '0';
      cell.addEventListener('click', () => onPress(i));
      part.cell = cell;
    }

    /** Shows or hides the notebook squares where each finger writes 0 or 1. */
    squares(on) {
      this.row.style.display = on ? '' : 'none';
      const top = on ? SQUARE.top - 6 : 0;
      this.svg.setAttribute('viewBox', `0 ${top} ${VIEW.width} ${VIEW.height - top}`);
    }

    fingerDetail(part, f, i) {
      const g = part.detail;
      if (this.side === 'palm') {
        const at = i === 0 ? [0.56] : [0.38, 0.68];
        at.forEach((p) => {
          const y = -f.length * p;
          el('path', { class: 'crease', d: `M -13 ${y} q 13 6 26 0` }, g);
        });
      } else {
        el('path', { class: 'nail', d: nailPath(f.tip * 0.6, 25), transform: `translate(0 ${-f.length + 11})` }, g);
        if (i > 0) {
          const y = -f.length * 0.5;
          el('path', { class: 'crease', d: `M -11 ${y} q 11 -6 22 0 M -9 ${y + 8} q 9 -4 18 0` }, g);
        }
      }
    }

    cuff(root) {
      el('path', { class: 'sleeve', d: 'M 92 560 L 282 560 L 300 660 L 74 660 Z' }, root);
      el('path', { class: 'stripe', d: 'M 86 594 L 288 594 L 292 618 L 82 618 Z' }, root);
      el('path', { class: 'outline', d: 'M 92 560 L 74 660 M 282 560 L 300 660' }, root);
      el('rect', { class: 'cuff', x: 86, y: 536, width: 202, height: 32, rx: 13 }, root);
    }

    draw() {
      this.parts.forEach((part, i) => {
        const f = part.spec;
        const e = this.extension[i];
        const stretch = clamp01((e - 0.35) / 0.65);
        const curl = 1 - clamp01(e / 0.35);

        const markTop = f.length + (this.weights ? 54 : 20);
        const half = f.tip / 2 + 13;
        const grow = -markTop * e;
        part.mark.setAttribute('d', `M ${-half - 2} 6 L ${-half + 3} ${grow} L ${half + 2} ${grow + 7 * e} L ${half - 2} 6 Z`);
        part.mark.style.opacity = e > 0.02 && this.highlight !== false ? 1 : 0;

        if (part.isPalmThumb) {
          // The thumb swings across the palm instead of folding.
          const angle = lerp(-58, f.angle, e);
          const length = lerp(f.length * 0.9, f.length, e);
          const base = lerp(62, f.base, e);
          part.group.setAttribute('transform', `translate(${lerp(271, f.x, e)} ${lerp(440, f.y, e)}) rotate(${angle})`);
          part.ink.setAttribute('d', fingerPath(length, base, f.tip, false));
          part.fill.setAttribute('d', fingerPath(length, base, f.tip, true));
          part.detail.style.opacity = stretch;
          return;
        }

        if (i === 0) {
          const place = `translate(${lerp(262, f.x, e)} ${f.y}) rotate(${lerp(2, f.angle, e)})`;
          part.ink.setAttribute('transform', place);
          part.fill.setAttribute('transform', place);
        }
        const short = i === 0 ? 64 : STUMP;
        const d = fingerPath(lerp(short, f.length, stretch), f.base, lerp(f.base - 2, f.tip, stretch), true);
        part.ink.setAttribute('d', d);
        part.fill.setAttribute('d', d);
        part.detail.style.opacity = clamp01((e - 0.94) / 0.06);

        if (part.curl) {
          part.curl.style.display = curl > 0.01 ? '' : 'none';
          const drop = lerp(-STUMP + 44, CURL, curl);
          part.curlShape.setAttribute('d', curlPath(drop, f.base));
          part.curlNail.setAttribute('transform', `translate(0 ${drop - 5}) rotate(180)`);
          part.curlNail.style.opacity = clamp01((curl - 0.5) * 2);
          part.curlLine.setAttribute('d', `M -13 ${drop - 42} q 13 6 26 0`);
          part.curlLine.style.opacity = clamp01((curl - 0.6) * 2.5);
        }
      });
    }

    /** Raises the fingers whose bit is set: bit 0 is the thumb. */
    pose(bits, instant) {
      this.target = FINGERS.map((_, i) => (bits >> i) & 1);
      this.parts.forEach((part, i) => {
        const up = this.target[i] === 1;
        part.label.classList.toggle('up', up);
        part.hit.classList.toggle('up', up);
        part.cell.classList.toggle('up', up);
        part.digit.textContent = up ? '1' : '0';
        this.describe(part, i);
      });
      if (instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        cancelAnimationFrame(this.frame);
        this.frame = null;
        this.extension = this.target.slice();
        this.draw();
      } else if (this.frame === null) {
        this.last = performance.now();
        this.frame = requestAnimationFrame((t) => this.step(t));
      }
    }

    step(now) {
      const delta = Math.min(50, Math.max(0, now - this.last)) / 380;
      this.last = now;
      let moving = false;
      this.extension = this.extension.map((e, i) => {
        const to = this.target[i];
        const next = to > e ? Math.min(to, e + delta) : Math.max(to, e - delta);
        if (next !== to) moving = true;
        return next;
      });
      this.draw();
      this.frame = moving ? requestAnimationFrame((t) => this.step(t)) : null;
    }

    /** Which side of its slot the hand leans on: 'xMin', 'xMid' or 'xMax'. */
    align(side) {
      this.svg.setAttribute('preserveAspectRatio', `${side}YMax meet`);
    }

    /** Numbers written above the fingers, thumb first; null hides them. */
    label(weights) {
      this.weights = weights;
      this.parts.forEach((part, i) => {
        part.label.textContent = weights ? weights[i] : '';
        this.describe(part, i);
      });
      this.draw();
    }

    setPressable(on) {
      this.parts.forEach((part, i) => {
        part.hit.classList.toggle('on', on);
        if (on) {
          part.hit.setAttribute('tabindex', '0');
          part.hit.setAttribute('role', 'button');
        } else {
          part.hit.removeAttribute('tabindex');
          part.hit.setAttribute('role', 'img');
        }
        this.describe(part, i);
      });
    }

    describe(part, i) {
      const up = this.target[i] === 1;
      const weight = this.weights ? `, vale ${this.weights[i]}` : '';
      part.hit.setAttribute('aria-label', `${this.names[i]}${weight}, ${up ? 'alzato' : 'abbassato'}`);
      if (part.hit.getAttribute('role') === 'button') part.hit.setAttribute('aria-pressed', String(up));
      else part.hit.removeAttribute('aria-pressed');
    }
  }

  window.Hand = Hand;
})();
