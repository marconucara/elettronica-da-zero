/*
 * The drawings of chapter 4: one wire carrying ten levels instead of two.
 * The brightest bulb is kept pale on purpose, so close levels look alike.
 * Wide drawings come in two parts: side by side, or stacked on a phone.
 */
(function () {
  'use strict';

  const { el, Wires, notebookSquare, battery, bulb } = window.Parts;

  const PALE = [252, 253, 255];
  const BRIGHT = [255, 238, 130];
  const shade = (level) => `rgb(${PALE.map((c, i) => Math.round(c + ((BRIGHT[i] - c) * level) / 9)).join(' ')})`;

  /** One bulb and a knob that lets more or less current through, 0 to 9. */
  function drawDimmer() {
    const svg = el('svg', { viewBox: '0 12 300 436', class: 'circuit', role: 'img', 'aria-label': 'Un filo con una manopola e una lampadina' });
    const wires = new Wires(svg);
    const all = [wires.add('M 62 212 L 62 160 L 200 160'), wires.add('M 200 180 L 200 232'), wires.add('M 200 300 L 200 352 L 62 352 L 62 300')];
    battery(svg);
    bulb(svg, 200).classList.add('dim');
    const dial = el('g', { class: 'dial', transform: 'translate(200 268)' }, svg);
    el('circle', { r: 38 }, dial);
    const hand = el('path', { d: 'M 0 -8 L 0 -28' }, dial);
    const square = notebookSquare(svg, 200, 408, 62);
    return {
      svg,
      set(n) {
        const level = Math.min(9, n);
        all.forEach((light) => light(level > 0));
        svg.style.setProperty('--level', shade(level));
        svg.style.setProperty('--live', shade(level));
        hand.style.transform = `rotate(${-135 + level * 30}deg)`;
        square.set(level, false);
      },
    };
  }

  function drawTenBulbs() {
    return [0, 5].map((first) => {
      const svg = el('svg', { viewBox: '0 40 550 210', class: 'circuit', role: 'img' });
      svg.setAttribute('aria-label', `Cinque lampadine, dal livello ${first} al livello ${first + 4}`);
      for (let i = 0; i < 5; i++) {
        const x = 55 + i * 110;
        const g = el('g', {}, svg);
        g.style.setProperty('--level', shade(first + i));
        bulb(g, x).classList.add('dim');
        el('text', { x, y: 222, class: 'label up' }, svg).textContent = first + i;
      }
      return svg;
    });
  }

  // The same wobble is applied to both wires, so the comparison is fair.
  const WOBBLE = [0.1, -0.35, 0.8, 0.25, -0.95, 0.45, 1, -0.6];
  const FILL = [0.3, -0.2, 0.1, -0.4, 0.35, -0.15, 0.2, -0.1];
  const SIZE = [0.012, 0.045, 0.085, 0.14];

  /** What the machine reads on a wire meant to carry `level` out of `top`. */
  function readings(level, top, size) {
    return WOBBLE.map((w) => Math.max(0, Math.min(top, Math.round((level / top + w * size) * top))));
  }

  function graph(level, top, title) {
    const svg = el('svg', { viewBox: '0 6 456 396', class: 'circuit', role: 'img', 'aria-label': title });
    const left = 44;
    const width = 400;
    const y = (v) => 290 - v * 210;
    el('text', { x: left + width / 2, y: 22, class: 'caption title' }, svg).textContent = title;
    el('rect', { class: 'sheet-back', x: left, y: 48, width, height: 274 }, svg);
    // The yellow band is where the wire still reads as `level`.
    const from = Math.max(48, y((level + 0.5) / top));
    el('rect', { class: 'target', x: left, y: from, width, height: Math.min(322, y((level - 0.5) / top)) - from }, svg);
    for (let i = 0; i <= top; i++) {
      el('path', { class: 'level', d: `M ${left} ${y(i / top)} L ${left + width} ${y(i / top)}` }, svg);
      el('text', { x: left - 18, y: y(i / top), class: 'caption' }, svg).textContent = i;
    }
    el('rect', { class: 'sheet-edge', x: left, y: 48, width, height: 274 }, svg);
    const line = el('path', { class: 'signal' }, svg);
    const dots = WOBBLE.map((_, i) => el('circle', { class: 'sample', r: 7, cx: left + 25 + i * 50 }, svg));
    const squares = WOBBLE.map((_, i) => notebookSquare(svg, left + 25 + i * 50, 372, 44));
    const draw = (size) => {
      const v = WOBBLE.map((w) => level / top + w * size);
      const points = [];
      v.forEach((value, i) => {
        points.push(`${left + 25 + i * 50} ${y(value)}`);
        if (i < 7) points.push(`${left + 50 + i * 50} ${y((value + v[i + 1]) / 2 + FILL[i] * size)}`);
      });
      line.setAttribute('d', `M ${points.join(' L ')}`);
      const read = readings(level, top, size);
      read.forEach((digit, i) => {
        dots[i].setAttribute('cy', y(v[i]));
        dots[i].classList.toggle('wrong', digit !== level);
        squares[i].set(digit, false);
        squares[i].g.classList.toggle('wrong', digit !== level);
      });
      return read.filter((digit) => digit !== level).length;
    };
    return { svg, draw };
  }

  function drawWobble() {
    const ten = graph(6, 9, 'Dieci livelli: questo è un 6');
    const two = graph(1, 1, 'Due livelli: questo è un 1');
    const errors = { ten: 0, two: 0 };
    return {
      figure: [ten.svg, two.svg],
      errors,
      steps: SIZE.length,
      set(n) {
        const size = SIZE[Math.min(n, SIZE.length - 1)];
        errors.ten = ten.draw(size);
        errors.two = two.draw(size);
      },
    };
  }

  /** Every sum a box has to know: four with 0 and 1, a hundred with 0 to 9. */
  function drawSums() {
    const table = (size, digits, text, name) => {
      const side = size * (digits + 1);
      // The small table keeps its squares readable but does not fill the space.
      const frame = Math.max(side, 330);
      const [left, top] = [(frame - side) / 2, (frame - side) / 2];
      const svg = el('svg', { viewBox: `-2 -2 ${frame + 4} ${frame + 4}`, class: 'circuit', role: 'img', 'aria-label': name });
      const g = el('g', { class: 'sums' }, svg);
      for (let a = -1; a < digits; a++) {
        for (let b = -1; b < digits; b++) {
          const x = left + (b + 1) * size;
          const y = top + (a + 1) * size;
          const head = a < 0 || b < 0;
          if (!head) el('rect', { x, y, width: size, height: size }, g);
          const content = a < 0 && b < 0 ? '+' : a < 0 ? b : b < 0 ? a : text(a + b);
          const t = el('text', { x: x + size / 2, y: y + size / 2 + 1, class: head ? 'head' : '' }, g);
          t.style.fontSize = `${size * (head ? 0.5 : 0.44)}px`;
          t.textContent = content;
        }
      }
      return svg;
    };
    return [
      table(64, 2, (n) => n.toString(2), 'Le quattro somme con 0 e 1'),
      table(39, 10, String, 'Le cento somme con i numeri da 0 a 9'),
    ];
  }

  window.Levels = { drawDimmer, drawTenBulbs, drawWobble, drawSums };
})();
