/*
 * The circuits of chapter 3. `set(bits)` moves the switches and lights what is
 * live. The small ones have two inputs: the first is bit 1, the second bit 0.
 */
(function () {
  'use strict';

  const { el, Wires, notebookSquare, battery, bulb, lever, contact, pressable } = window.Parts;
  const LAMP = 230;
  const TILT = 34;

  const split = (bits) => [(bits >> 1) & 1, bits & 1].map(Boolean);

  function frame(label, floor, worth) {
    const svg = el('svg', { viewBox: '0 12 430 520', class: 'circuit', role: 'group', 'aria-label': label });
    el('text', { x: 342, y: 94, class: 'caption title' }, svg).textContent = `vale ${worth}`;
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
    const { svg, wires, trunk } = frame('Due interruttori uno accanto all\'altro', 404, 1);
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
    const { svg, wires, trunk } = frame('Due interruttori uno dopo l\'altro', 480, 2);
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
    const { svg, wires, trunk } = frame('Due interruttori come quelli delle scale, con i fili incrociati', 500, 1);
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

  /**
   * Two wires in, two bulbs out. Closed it is a mystery box; open it has two
   * places to fill: XOR is there when bit 2 is set, AND when bit 3 is.
   */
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
    const boxes = (open ? [[70, 140, 'AND'], [250, 140, 'XOR']] : [[70, 320, '?']]).map(([x, width, name]) => {
      const box = el('g', { class: 'box' }, svg);
      el('rect', { x, y: 204, width, height: 82, rx: 14 }, box);
      const text = el('text', { x: x + width / 2, y: 247 }, box);
      return (isThere) => {
        text.textContent = isThere ? name : '?';
        box.classList.toggle('missing', !isThere);
      };
    });
    const parts = [110, 350].map((x, i) =>
      input(svg, i ? 'secondo' : 'primo', x, 440, { x: x - 56, y: 396, width: 112, height: 116 }, () => onPress(1 - i))
    );
    return {
      svg,
      set(bits) {
        const on = split(bits);
        const there = open ? split(bits >> 2) : [true, true];
        boxes.forEach((box, i) => box(there[i]));
        [there[0] && on[0] && on[1], there[1] && on[0] !== on[1]].forEach((lit, i) => {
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

  /** 5 + 5 as at school, next to 1 + 1: both write 0 and carry 1. */
  function drawCarry(onPress) {
    const svg = el('svg', { viewBox: '30 0 640 468', class: 'circuit', role: 'group' });
    svg.setAttribute('aria-label', 'Due somme in colonna: 5 più 5 e 1 più 1. Tutte e due danno 1 di riporto');
    const column = (title, left) => {
      const [tens, units] = [left + 84, left + 164];
      el('text', { x: left + 124, y: 18, class: 'caption title' }, svg).textContent = title;
      const carry = el('text', { x: tens, y: 74, class: 'carried' }, svg);
      carry.textContent = 1;
      el('text', { x: left + 20, y: 198, class: 'carried' }, svg).textContent = '+';
      el('path', { d: `M ${left} 244 L ${left + 206} 244`, class: 'rule' }, svg);
      const groups = [110, 196].map((y) => {
        const group = el('g', {}, svg);
        return { group, y, square: notebookSquare(group, units, y, 68) };
      });
      const result = [tens, units].map((x) => notebookSquare(svg, x, 294, 68));
      ['riporto', 'scrivo'].forEach((name, i) => {
        el('text', { x: i ? units + 2 : tens - 4, y: 348, class: 'caption' }, svg).textContent = name;
      });
      return { units, carry, groups, result };
    };

    const school = column('A scuola', 60);
    school.groups.forEach(({ square }) => square.set(5, false));
    school.result.forEach((square, i) => square.set(i ? 0 : 1, false));

    const ours = column('Con 0 e 1', 410);
    const tells = ours.groups.map(({ group, y }, i) =>
      pressable(group, i ? 'Seconda cifra' : 'Prima cifra', { x: ours.units - 60, y: y - 42, width: 120, height: 84 }, () => onPress(1 - i))
    );
    // The two digits of the result are the two bulbs of the box.
    const lamps = [84, 164].map((x) => {
      const place = el('g', { transform: `translate(${410 + x} 358) scale(0.56)` }, svg);
      return bulb(place, 0);
    });
    return {
      svg,
      set(bits) {
        const on = split(bits);
        const out = [on[0] && on[1], on[0] !== on[1]];
        ours.groups.forEach(({ square }, i) => {
          square.set(on[i] ? 1 : 0, on[i]);
          tells[i](on[i]);
        });
        ours.result.forEach((square, i) => square.set(out[i] ? 1 : 0, out[i]));
        lamps.forEach((lamp, i) => lamp.classList.toggle('lit', out[i]));
        ours.carry.style.visibility = out[0] ? 'visible' : 'hidden';
      },
    };
  }

  /**
   * The sum in columns, made of circuits: three digits plus three digits. The
   * first number is in bits 3-5, the second in bits 0-2. Every column hands its
   * carry to the one on its left, so all but the first have three things to add.
   */
  function drawColumns(onPress) {
    const COLUMNS = 3;
    const PITCH = 270;
    const ROWS = { first: 44, second: 140, half: 262, whole: 426, or: 520, result: 654 };
    const GATE = { width: 90, height: 60 };
    const svg = el('svg', { viewBox: '-122 0 1006 698', class: 'circuit', role: 'group' });
    svg.setAttribute('aria-label', 'Una somma in colonna di tre cifre, con i circuiti di ogni colonna');
    const under = new Wires(svg);
    const over = new Wires(svg); // crosses the others without touching them
    const dots = el('g', {}, svg);
    const gates = el('g', { class: 'box small' }, svg);
    const gate = (name, x, y) => {
      el('rect', { x: x - GATE.width / 2, y, width: GATE.width, height: GATE.height, rx: 11 }, gates);
      el('text', { x, y: y + GATE.height / 2 + 2 }, gates).textContent = name;
    };

    const columns = Array.from({ length: COLUMNS }, (_, i) => {
      const left = (COLUMNS - 1 - i) * PITCH;
      const x = (n) => left + n;
      const line = (...points) => `M ${points.map(([px, py]) => `${x(px)} ${py}`).join(' L ')}`;
      const isFirst = i === 0;
      const part = {};

      gate('AND', x(85), ROWS.half);
      gate('XOR', x(200), ROWS.half);
      part.first = over.add([
        line([162, ROWS.first], [140, ROWS.first], [140, 206], [65, 206], [65, ROWS.half]),
        line([140, 206], [180, 206], [180, ROWS.half]),
      ].join(' '));
      part.second = under.add([
        line([220, 178], [220, ROWS.half]),
        line([220, 234], [105, 234], [105, ROWS.half]),
      ].join(' '));
      contact(dots, x(140), 206);
      contact(dots, x(220), 234);

      if (isFirst) {
        part.sum = under.add(line([200, 322], [200, 616]));
        part.carry = under.add(line([85, 322], [85, 370], [220 - PITCH, 370]));
      } else {
        gate('AND', x(85), ROWS.whole);
        gate('XOR', x(200), ROWS.whole);
        gate('OR', x(55), ROWS.or);
        part.half = under.add([
          line([180, 322], [180, ROWS.whole]),
          line([180, 398], [105, 398], [105, ROWS.whole]),
        ].join(' '));
        part.received = over.add([
          line([220, 370], [220, ROWS.whole]),
          line([220, 370], [65, 370], [65, ROWS.whole]),
        ].join(' '));
        contact(dots, x(180), 398);
        contact(dots, x(220), 370);
        part.both = under.add(line([85, 322], [85, 345], [25, 345], [25, ROWS.or]));
        part.bothAgain = under.add(line([85, 486], [85, ROWS.or]));
        part.sum = under.add(line([200, 486], [200, 616]));
        part.carry = under.add(
          i === COLUMNS - 1
            ? line([10, 550], [200 - PITCH, 550], [200 - PITCH, 616])
            : line([10, 550], [-8, 550], [-8, 370], [220 - PITCH, 370])
        );
      }

      part.digits = ['first', 'second'].map((row, k) => {
        const group = el('g', {}, svg);
        const square = notebookSquare(group, x(200), ROWS[row], 76);
        const tell = pressable(group, `${k ? 'Secondo' : 'Primo'} numero, cifra che vale ${2 ** i}`, { x: x(106), y: ROWS[row] - 47, width: 156, height: 94 }, () => onPress(i + (k ? 0 : COLUMNS)));
        return (on) => {
          square.set(on ? 1 : 0, on);
          tell(on);
        };
      });
      part.result = notebookSquare(svg, x(200), ROWS.result, 76);
      return part;
    });
    const last = notebookSquare(svg, 200 - PITCH, ROWS.result, 76);
    el('text', { x: 66, y: ROWS.second, class: 'reading' }, svg).textContent = '+';
    const readings = [ROWS.first, ROWS.second, ROWS.result].map((y) => el('text', { x: 836, y, class: 'reading' }, svg));

    return {
      svg,
      set(bits) {
        const a = (bits >> COLUMNS) & 7;
        const b = bits & 7;
        let carry = false;
        columns.forEach((part, i) => {
          const [first, second] = [((a >> i) & 1) === 1, ((b >> i) & 1) === 1];
          const half = first !== second;
          const both = first && second;
          const received = carry;
          const sum = half !== received;
          carry = both || (half && received);
          part.first(first);
          part.second(second);
          if (i > 0) {
            part.half(half);
            part.both(both);
            part.received(received);
            part.bothAgain(half && received);
          }
          part.sum(sum);
          part.carry(carry);
          part.digits[0](first);
          part.digits[1](second);
          part.result.set(sum ? 1 : 0, sum);
        });
        last.set(carry ? 1 : 0, carry);
        [a, b, a + b].forEach((n, i) => { readings[i].textContent = n; });
      },
    };
  }

  window.Gates = { drawOr, drawAnd, drawXor, drawAdder, drawCarry, drawColumns };
})();
