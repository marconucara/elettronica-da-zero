/*
 * Draws a battery feeding one or more wires, each with a switch and a bulb.
 *
 * The bulbs are screwed on a common bar (top rail) and each switch closes its
 * own wire towards the bottom rail, so every wire lights only its own bulb.
 * Wires where the current flows are yellow, like raised fingers.
 */
(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const BATTERY_X = 62;
  const FIRST_X = 190;
  const PITCH = 118;
  const TOP_RAIL = 160;
  const CONTACT = 232;
  const PIVOT = 306;
  const BOTTOM_RAIL = 352;

  function el(name, attrs, parent) {
    const node = document.createElementNS(NS, name);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(node);
    return node;
  }

  /** Layers shared by every drawing with wires: outlines below, colour above. */
  class Wires {
    constructor(svg) {
      this.ink = el('g', { class: 'wire-ink' }, svg);
      this.core = el('g', { class: 'wire-core' }, svg);
      this.flow = el('g', { class: 'wire-flow' }, svg);
    }

    add(d) {
      el('path', { d }, this.ink);
      const core = el('path', { d }, this.core);
      const flow = el('path', { d }, this.flow);
      return (live) => {
        core.classList.toggle('live', live);
        flow.classList.toggle('live', live);
      };
    }
  }

  function notebookSquare(parent, x, y, size) {
    const g = el('g', { class: 'square' }, parent);
    el('rect', { x: x - size / 2, y: y - size / 2, width: size, height: size }, g);
    const text = el('text', { x, y: y + 2 }, g);
    return {
      set(digit, on) {
        text.textContent = digit;
        g.classList.toggle('up', on);
      },
      g,
    };
  }

  // Parts. `drop` moves them down from their place in the one-wire drawing.
  function battery(parent, drop = 0) {
    const g = el('g', { class: 'battery', transform: `translate(0 ${drop})` }, parent);
    el('rect', { x: 50, y: 200, width: 24, height: 18, rx: 4, class: 'nub' }, g);
    el('rect', { x: 34, y: 212, width: 56, height: 92, rx: 9, class: 'minus' }, g);
    el('path', { d: 'M 34 254 L 34 221 Q 34 212 43 212 L 81 212 Q 90 212 90 221 L 90 254 Z', class: 'plus' }, g);
    el('path', { d: 'M 52 234 L 72 234 M 62 224 L 62 244 M 52 280 L 72 280', class: 'sign' }, g);
  }

  /** A bulb whose foot ends at y = 184. Returns the group: add `lit` to it. */
  function bulb(parent, x) {
    const g = el('g', { class: 'bulb' }, parent);
    const rays = el('g', { class: 'rays' }, g);
    for (let degrees = -180; degrees <= 0; degrees += 30) {
      const a = (degrees * Math.PI) / 180;
      el('path', { d: `M ${x + Math.cos(a) * 55} ${94 + Math.sin(a) * 55} L ${x + Math.cos(a) * 69} ${94 + Math.sin(a) * 69}` }, rays);
    }
    el('path', { class: 'glass', d: `M ${x - 19} 146 C ${x - 19} 128, ${x - 42} 122, ${x - 42} 94 A 42 42 0 0 1 ${x + 42} 94 C ${x + 42} 122, ${x + 19} 128, ${x + 19} 146 Z` }, g);
    el('path', { class: 'filament', d: `M ${x - 9} 144 L ${x - 13} 104 q 4.5 -11 8.7 0 t 8.7 0 t 8.7 0 L ${x + 9} 144` }, g);
    el('rect', { class: 'base', x: x - 21, y: 143, width: 42, height: 33, rx: 5 }, g);
    el('path', { class: 'thread', d: `M ${x - 20} 155 L ${x + 20} 152 M ${x - 20} 166 L ${x + 20} 163` }, g);
    el('rect', { class: 'tip', x: x - 8, y: 176, width: 16, height: 8, rx: 2 }, g);
    return g;
  }

  /**
   * A switch arm from its pivot to (0, reach). `rest` and `closed` are its two
   * angles. Returns a function: is it closed, does the current flow in it.
   */
  function lever(parent, x, y, reach = CONTACT - PIVOT, rest = 40, closed = 0) {
    const at = el('g', { class: 'lever', transform: `translate(${x} ${y})` }, parent);
    const arm = el('g', { class: 'arm' }, at);
    el('path', { class: 'arm-ink', d: `M 0 0 L 0 ${reach}` }, arm);
    el('path', { class: 'arm-core', d: `M 0 0 L 0 ${reach}` }, arm);
    el('circle', { class: 'knob', cx: 0, cy: reach, r: 14 }, arm);
    el('circle', { class: 'pin', cx: 0, cy: 0, r: 9 }, at);
    return (isClosed, live) => {
      arm.style.transform = `rotate(${isClosed ? closed : rest}deg)`;
      at.classList.toggle('live', live);
    };
  }

  const contact = (parent, x, y) => el('circle', { class: 'pin', cx: x, cy: y, r: 9 }, parent);

  /** Makes a group behave like a switch, by mouse, touch and keyboard. */
  function pressable(group, name, area, onPress) {
    group.classList.add('switch');
    group.setAttribute('role', 'button');
    group.setAttribute('tabindex', '0');
    el('rect', { class: 'area', rx: 14, ...area }, group);
    group.addEventListener('click', onPress);
    group.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPress();
      }
    });
    return (on) => {
      group.setAttribute('aria-pressed', String(on));
      group.setAttribute('aria-label', `${name}: ${on ? 1 : 0}`);
    };
  }

  class Circuit {
    /**
     * @param {number[]} weights  what each wire is worth, right to left; one per wire
     * @param {(wire:number)=>void} onPress
     */
    constructor(weights, onPress) {
      const count = weights.length;
      const width = FIRST_X + PITCH * (count - 1) + 76;
      const top = count > 1 ? -18 : 12;
      this.svg = el('svg', { viewBox: `0 ${top} ${width} ${446 - top}`, class: 'circuit', role: 'group' });
      this.svg.setAttribute('aria-label', count > 1 ? `${count} fili con interruttore e lampadina` : 'Un filo con interruttore e lampadina');

      const wires = new Wires(this.svg);
      const x = (column) => FIRST_X + PITCH * column;
      this.trunk = [
        wires.add(`M ${BATTERY_X} 212 L ${BATTERY_X} ${TOP_RAIL}`),
        wires.add(`M ${BATTERY_X} ${BOTTOM_RAIL} L ${BATTERY_X} 300`),
      ];
      battery(this.svg);

      // Columns are drawn left to right, wires are numbered right to left.
      this.columns = weights.map((_, column) => {
        const wire = count - 1 - column;
        const from = column === 0 ? BATTERY_X : x(column - 1);
        const cx = x(column);
        const part = { wire };
        part.rails = [
          wires.add(`M ${from} ${TOP_RAIL} L ${cx} ${TOP_RAIL}`),
          wires.add(`M ${cx} ${BOTTOM_RAIL} L ${from} ${BOTTOM_RAIL}`),
        ];
        part.own = [
          wires.add(`M ${cx} 180 L ${cx} ${CONTACT}`),
          wires.add(`M ${cx} ${PIVOT} L ${cx} ${BOTTOM_RAIL}`),
        ];
        const group = el('g', {}, this.svg);
        part.bulb = bulb(group, cx);
        if (count > 1) {
          part.label = el('text', { x: cx, y: 4, class: 'label' }, group);
          part.label.textContent = weights[wire];
        }
        contact(group, cx, CONTACT);
        part.lever = lever(group, cx, PIVOT);
        part.square = notebookSquare(group, cx, 408, 62);
        const name = count > 1 ? `Interruttore da ${weights[wire]}` : 'Interruttore';
        part.tell = pressable(group, name, { x: cx - 56, y: 16, width: 112, height: 428 }, () => onPress(wire));
        return part;
      });
      this.set(0);
    }

    /** Closes the switches whose bit is set: bit 0 is the rightmost wire. */
    set(bits) {
      let beyond = false;
      for (let c = this.columns.length - 1; c >= 0; c--) {
        const part = this.columns[c];
        const on = ((bits >> part.wire) & 1) === 1;
        beyond = beyond || on;
        part.rails.forEach((light) => light(beyond));
        part.own.forEach((light) => light(on));
        part.bulb.classList.toggle('lit', on);
        part.lever(on, on);
        part.square.set(on ? 1 : 0, on);
        if (part.label) part.label.classList.toggle('up', on);
        part.tell(on);
      }
      this.trunk.forEach((light) => light(beyond));
    }
  }

  /** The adding machine as a promise: 3 and 2 go in on wires, 5 comes out. */
  function machine() {
    const svg = el('svg', { viewBox: '0 0 760 330', class: 'circuit', role: 'img' });
    svg.setAttribute('aria-label', 'Una macchina con i fili del 3 e del 2 che entrano e i fili del 5 che escono');
    const wires = new Wires(svg);
    const bundle = (n, x1, x2, y) =>
      [4, 2, 1].forEach((weight, i) => wires.add(`M ${x1} ${y + (i - 1) * 28} L ${x2} ${y + (i - 1) * 28}`)((n & weight) > 0));
    bundle(3, 96, 300, 80);
    bundle(2, 96, 300, 230);
    bundle(5, 480, 664, 155);
    const box = el('g', { class: 'machine' }, svg);
    el('path', { class: 'foot', d: 'M 316 296 L 316 318 M 464 296 L 464 318' }, box);
    el('rect', { class: 'body', x: 280, y: 20, width: 220, height: 278, rx: 26 }, box);
    el('rect', { class: 'plate', x: 316, y: 85, width: 148, height: 148, rx: 14 }, box);
    el('path', { class: 'plus-sign', d: 'M 390 119 L 390 199 M 350 159 L 430 159' }, box);
    [[62, 80, '3'], [62, 230, '2'], [698, 155, '5']].forEach(([x, y, digit]) => {
      const square = notebookSquare(svg, x, y, 92);
      square.g.classList.add('big');
      square.set(digit, false);
    });
    return svg;
  }

  window.Parts = { el, Wires, notebookSquare, battery, bulb, lever, contact, pressable };
  window.Circuit = Circuit;
  window.drawMachine = machine;
})();
