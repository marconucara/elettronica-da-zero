/*
 * The circuits of chapter 3. All of them have two inputs: the first is bit 1,
 * the second is bit 0. `set(bits)` moves the switches and lights what is live.
 */
(function () {
  'use strict';

  const { el, Wires, notebookSquare, battery, bulb, lever, contact, pressable } = window.Parts;
  const LAMP = 230;
  const TILT = 34;

  const split = (bits) => [(bits >> 1) & 1, bits & 1].map(Boolean);

  function frame(label, floor) {
    const svg = el('svg', { viewBox: '0 12 430 520', class: 'circuit', role: 'group', 'aria-label': label });
    const wires = new Wires(svg);
    const trunk = [
      wires.add('M 62 212 L 62 160 L 230 160'),
      wires.add(`M ${LAMP} ${floor} L 62 ${floor} L 62 300`),
    ];
    return { svg, wires, trunk };
  }

  function input(svg, name, x, y, area, onPress) {
    const group = el('g', {}, svg);
    const square = notebookSquare(group, x, y, 62);
    el('text', { x, y: y + 48, class: 'caption' }, group).textContent = name;
    return { group, square, tell: pressable(group, `Interruttore ${name}`, area, onPress) };
  }

  // Side by side: either way will do.
  function drawOr(onPress) {
    const { svg, wires, trunk } = frame('Due interruttori uno accanto all\'altro', 404);
    const shared = [...trunk, wires.add('M 230 180 L 230 206'), wires.add('M 230 370 L 230 404')];
    battery(svg);
    const lamp = bulb(svg, LAMP);
    const ways = [150, 310].map((x, i) => {
      const own = [wires.add(`M 230 206 L ${x} 206 L ${x} 250`), wires.add(`M ${x} 324 L ${x} 370 L 230 370`)];
      const part = input(svg, i ? 'secondo' : 'primo', x, 456, { x: x - 62, y: 218, width: 124, height: 304 }, () => onPress(1 - i));
      contact(part.group, x, 250);
      return { ...part, own, arm: lever(part.group, x, 324) };
    });
    return {
      svg,
      set(bits) {
        const on = split(bits);
        const lit = on[0] || on[1];
        shared.forEach((light) => light(lit));
        lamp.classList.toggle('lit', lit);
        ways.forEach((way, i) => {
          way.own.forEach((light) => light(on[i]));
          way.arm(on[i], on[i]);
          way.square.set(on[i] ? 1 : 0, on[i]);
          way.tell(on[i]);
        });
      },
    };
  }

  // One after the other: the current has to get through both.
  function drawAnd(onPress) {
    const { svg, wires, trunk } = frame('Due interruttori uno dopo l\'altro', 480);
    const shared = [...trunk, wires.add('M 230 180 L 230 226'), wires.add('M 230 300 L 230 356'), wires.add('M 230 430 L 230 480')];
    battery(svg);
    const lamp = bulb(svg, LAMP);
    const ways = [300, 430].map((y, i) => {
      const part = input(svg, i ? 'secondo' : 'primo', 356, y - 44, { x: 196, y: y - 92, width: 212, height: 112 }, () => onPress(1 - i));
      contact(part.group, LAMP, y - 74);
      return { ...part, arm: lever(part.group, LAMP, y) };
    });
    return {
      svg,
      set(bits) {
        const on = split(bits);
        const lit = on[0] && on[1];
        shared.forEach((light) => light(lit));
        lamp.classList.toggle('lit', lit);
        ways.forEach((way, i) => {
          way.arm(on[i], lit);
          way.square.set(on[i] ? 1 : 0, on[i]);
          way.tell(on[i]);
        });
      },
    };
  }

  // The staircase light: each switch picks one of two wires, and the wires
  // cross, so the way is open only when the two switches disagree.
  function drawXor(onPress) {
    const { svg, wires, trunk } = frame('Due interruttori come quelli delle scale, con i fili incrociati', 500);
    const shared = [...trunk, wires.add('M 230 180 L 230 222'), wires.add('M 230 462 L 230 500')];
    const fromLeft = wires.add('M 180 296 L 180 312 L 280 372 L 280 388');
    const fromRight = new Wires(svg).add('M 280 296 L 280 312 L 180 372 L 180 388');
    battery(svg);
    const lamp = bulb(svg, LAMP);
    [[180, 296], [280, 296], [180, 388], [280, 388]].forEach(([x, y]) => contact(svg, x, y));
    const ways = [222, 462].map((y, i) => {
      const part = input(svg, i ? 'secondo' : 'primo', 372, i ? 416 : 246, { x: 160, y: i ? 370 : 200, width: 262, height: 112 }, () => onPress(1 - i));
      const reach = 89;
      return { ...part, arm: i ? lever(part.group, LAMP, y, -reach, -TILT, TILT) : lever(part.group, LAMP, y, reach, TILT, -TILT) };
    });
    return {
      svg,
      set(bits) {
        const on = split(bits);
        const lit = on[0] !== on[1];
        shared.forEach((light) => light(lit));
        fromLeft(lit && !on[0]);
        fromRight(lit && on[0]);
        lamp.classList.toggle('lit', lit);
        ways.forEach((way, i) => {
          way.arm(on[i], lit);
          way.square.set(on[i] ? 1 : 0, on[i]);
          way.tell(on[i]);
        });
      },
    };
  }

  /** Two wires in, two bulbs out. Closed it is a mystery box, open it shows AND and XOR. */
  function drawAdder(open, onPress) {
    const svg = el('svg', { viewBox: '30 -20 400 536', class: 'circuit', role: 'group' });
    svg.setAttribute('aria-label', 'Una scatola che somma due fili e accende due lampadine');
    const wires = new Wires(svg);
    const outputs = [140, 320].map((x) => wires.add(`M ${x} 210 L ${x} 180`));
    const inputs = open
      ? [
          [wires.add('M 110 410 L 110 280'), null],
          [wires.add('M 350 410 L 350 280'), wires.add('M 350 316 L 170 316 L 170 280')],
        ]
      : [[wires.add('M 110 410 L 110 280')], [wires.add('M 350 410 L 350 280')]];
    if (open) {
      // Drawn later, so it passes over the wire it crosses without touching it.
      inputs[0][1] = new Wires(svg).add('M 110 350 L 290 350 L 290 280');
      contact(svg, 110, 350);
      contact(svg, 350, 316);
    }
    const lamps = [140, 320].map((x, i) => {
      const lamp = bulb(svg, x);
      const label = el('text', { x, y: 2, class: 'label' }, svg);
      label.textContent = i ? 1 : 2;
      return (on) => {
        lamp.classList.toggle('lit', on);
        label.classList.toggle('up', on);
      };
    });
    const box = el('g', { class: 'box' }, svg);
    (open ? [[70, 140, 'AND'], [250, 140, 'XOR']] : [[70, 320, '?']]).forEach(([x, width, name]) => {
      el('rect', { x, y: 204, width, height: 82, rx: 14 }, box);
      el('text', { x: x + width / 2, y: 247 }, box).textContent = name;
    });
    const parts = [110, 350].map((x, i) =>
      input(svg, i ? 'secondo' : 'primo', x, 440, { x: x - 56, y: 396, width: 112, height: 116 }, () => onPress(1 - i))
    );
    return {
      svg,
      set(bits) {
        const on = split(bits);
        [on[0] && on[1], on[0] !== on[1]].forEach((lit, i) => {
          outputs[i](lit);
          lamps[i](lit);
        });
        parts.forEach((part, i) => {
          inputs[i].forEach((light) => light(on[i]));
          part.square.set(on[i] ? 1 : 0, on[i]);
          part.tell(on[i]);
        });
      },
    };
  }

  window.Gates = { drawOr, drawAnd, drawXor, drawAdder };
})();
