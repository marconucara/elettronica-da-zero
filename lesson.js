/*
 * The lesson: a list of pages sharing the same pair of hands.
 * `value` is what the hands show, one bit per finger, right thumb first.
 */
(function () {
  'use strict';

  const NAMES = ['il pollice', "l'indice", 'il medio', "l'anulare", 'il mignolo'];
  const TITLES = ['Pollice', 'Indice', 'Medio', 'Anulare', 'Mignolo'];
  const POWERS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512];

  const $ = (id) => document.getElementById(id);
  const page = $('page');
  const bits = (n) => POWERS.filter((p) => n & p);
  const sum = (n) => bits(n).reverse().join(' + ');
  const list = (names) =>
    names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;

  let value = 0;
  let index = 0;
  let timer = null;

  const press = (offset) => (finger) => {
    stopTimer();
    show(value ^ (1 << (finger + offset)));
  };
  const right = new Hand($('right'), 'palm', TITLES.map((t) => `${t} destro`), press(0));
  const left = new Hand($('left'), 'back', TITLES.map((t) => `${t} sinistro`), press(5));

  const oneWire = new Circuit([1], press(0));
  const fiveWires = new Circuit(POWERS.slice(0, 5), press(0));
  const machine = drawMachine();

  /** The single move that goes from n to n + 1, told in words. */
  function move(n) {
    let up = 0;
    while (n & (1 << up)) up++;
    const lowered = NAMES.slice(0, up);
    if (up === 0) return 'Alza il pollice.';
    return `Alza ${NAMES[up]}, abbassa ${list(lowered)}.`;
  }

  const steps = (n, last) => [
    { label: 'Conta ancora', main: true, off: n === last, run: () => show(n + 1) },
    { label: 'Torna di uno', off: n === 0, run: () => show(n - 1) },
  ];

  const binary = (n, size) => n.toString(2).padStart(size, '0');

  const CHALLENGES = [3, 9, 19, 6, 21, 28, 31];
  let challenge = 0;

  // The child sees it, tries it, and only then reads how it works. What each
  // finger is worth stays hidden (no `weights`) until the page about it.
  const FINGERS = [
    {
      id: 'inizio',
      title: 'Fin dove sai contare con le dita?',
      text: [
        'Fino a 10, di sicuro. Io arrivo a 1023, con le stesse dieci dita.',
        'Comincio con una mano sola. Premi “Conta ancora” e fai come me: mano destra, palmo verso di te.',
      ],
      start() {
        this.reached = 0;
        show(0);
      },
      note(n) {
        this.reached = Math.max(this.reached, n);
        return n === 31 ? '31, con una mano sola!' : '';
      },
      actions: (n) => steps(n, 31),
      done() {
        return this.reached >= 8;
      },
    },
    {
      id: 'prova-tu',
      title: 'Adesso prova tu',
      text: ['Tocca le dita per alzarle e abbassarle come vuoi, e guarda che numero esce.'],
      press: true,
      start: () => show(0),
      done: (n) => n > 0,
    },
    {
      id: 'trucco',
      title: 'Hai scoperto il trucco?',
      text: [
        'Di solito conta quante dita alzi. Qui conta quali.',
        'Per andare avanti di uno, parti dal pollice e cerca il primo dito abbassato. Alzalo, e abbassa tutti quelli che hai già passato.',
      ],
      start: () => show(0),
      note: (n, before) => (n === before + 1 ? move(before) : ''),
      actions: (n) => steps(n, 31),
      done: (n) => n >= 4,
    },
    {
      id: 'quanto-vale',
      title: 'Ogni dito ha il suo numero',
      text: [
        'Dal pollice al mignolo: 1, 2, 4, 8, 16. Ogni dito vale il doppio di quello prima.',
        'Se alzi più dita, sommi i loro numeri. Tocca le dita e guarda.',
      ],
      weights: POWERS,
      press: true,
      start: () => show(19),
      note: (n) => (bits(n).length > 1 ? `${sum(n)} fa ${n}.` : ''),
      done: () => true,
    },
    {
      id: 'tocca-a-te',
      title: () => `Fai il ${CHALLENGES[challenge]}`,
      text: ['Quali dita servono? Provalo prima con la tua mano, poi tocca le dita qui.'],
      weights: POWERS,
      press: true,
      start: () => show(0),
      note(n) {
        const goal = CHALLENGES[challenge];
        if (n === goal) return bits(n).length > 1 ? `Giusto! ${sum(n)} fa ${n}.` : 'Giusto!';
        if (n === 0) return '';
        const gap = Math.abs(goal - n);
        if (n > goal) return `Troppo: sei a ${n}, ${gap} in più.`;
        return `Sei a ${n}. ${gap === 1 ? 'Manca' : 'Mancano'} ${gap}.`;
      },
      actions: (n) => [
        {
          label: 'Un altro numero',
          main: n === CHALLENGES[challenge],
          run() {
            challenge = (challenge + 1) % CHALLENGES.length;
            open(index);
          },
        },
      ],
      done: (n) => n === CHALLENGES[challenge],
    },
    {
      id: 'altra-mano',
      title: "Adesso l'altra mano",
      layout: 'hands',
      text: [
        'La destra è piena: 31. Per andare avanti serve un dito nuovo: il pollice della sinistra.',
        'Gira la sinistra con il dorso verso di te, così anche il suo pollice sta a destra. Potresti partire dal mignolo, lo decidi tu, ma dal pollice viene più naturale.',
      ],
      weights: POWERS,
      press: true,
      start: () => show(31),
      note(n) {
        if (n === 31) return '';
        if (n === 32) return 'Pollice sinistro su, tutta la destra giù. La regola è la stessa.';
        return bits(n).length > 1 ? sum(n) : '';
      },
      actions: (n) => steps(n, 1023),
      done: (n) => n >= 32,
    },
    {
      id: 'milleventitre',
      title: 'Si arriva a 1023',
      layout: 'hands',
      text: [
        'Dieci dita, e ogni posizione è un numero diverso. Con lo zero sono 1024 posizioni.',
        'Se conti un numero al secondo, per arrivare in fondo ci metti 17 minuti.',
      ],
      weights: POWERS,
      press: true,
      start: () => show(1023),
      note: (n) => (bits(n).length > 1 ? sum(n) : ''),
      actions: (n) => [
        timer
          ? { label: 'Ferma', main: true, run: () => { stopTimer(); show(value); } }
          : { label: 'Falle contare', main: true, run: () => { if (value === 1023) show(0); autoplay(1000, 1023); show(value); } },
        { label: 'Tutte su', off: n === 1023, run: () => { stopTimer(); show(1023); } },
        { label: 'Tutte giù', off: n === 0, run: () => { stopTimer(); show(0); } },
      ],
      done: () => true,
    },
    {
      id: 'quaderno',
      title: 'Servono proprio le mani?',
      text: [
        'Proviamo a scriverlo sul quaderno, un quadretto per ogni dito. Dito alzato: 1. Dito abbassato: 0.',
        'Tocca le dita e guarda cosa si scrive.',
      ],
      weights: POWERS,
      squares: true,
      press: true,
      start: () => show(19),
      note: (n) => `Il numero ${n} si scrive ${binary(n, 5)}.`,
      done: (n) => n !== 19,
    },
    {
      id: 'solo-foglio',
      title: 'Il quaderno basta',
      layout: 'sheet',
      text: [
        'Ogni quadretto fa il lavoro di un dito. Toccali: 0 diventa 1, e 1 diventa 0.',
        'Le dita a un certo punto finiscono. I quadretti no: aggiungine qualcuno e guarda dove arrivi.',
      ],
      start() {
        this.size = 5;
        show(19);
      },
      rows(n) {
        const cells = [];
        for (let i = this.size - 1; i >= 0; i--) {
          const digit = (n >> i) & 1;
          cells.push({ digit, on: digit === 1, weight: 2 ** i, press: () => show(value ^ (2 ** i)) });
        }
        return [{ cells }];
      },
      note() {
        const top = `Con ${this.size} quadretti arrivi fino a ${2 ** this.size - 1}.`;
        return this.size > 10 ? `${top} Con le dita ti fermavi a 1023!` : top;
      },
      actions() {
        const resize = (by) => () => {
          this.size += by;
          show(value & (2 ** this.size - 1));
        };
        return [
          { label: 'Aggiungi un quadretto', main: true, off: this.size === 12, run: resize(1) },
          { label: 'Toglilo', off: this.size === 5, run: resize(-1) },
        ];
      },
      done() {
        return this.size > 5;
      },
    },
    {
      id: 'binario',
      title: 'Si chiama sistema binario',
      layout: 'sheet',
      plain: true,
      text: [
        'Di solito scrivi i numeri con dieci cifre, da 0 a 9. Qui ne bastano due: 0 e 1. “Bi” vuol dire due, come in bicicletta.',
        'Conta e guarda cosa succede quando le cifre finiscono.',
      ],
      start: () => show(7),
      rows: (n) => [
        { label: 'Con dieci cifre', cells: [...String(n).padStart(6)].map((digit) => ({ digit })) },
        { label: 'Con due cifre', cells: [...n.toString(2).padStart(6)].map((digit) => ({ digit, on: digit === '1' })) },
      ],
      note(n, before) {
        if (n !== before + 1) return '';
        if (n === 8) return 'Sotto le cifre erano finite: si riparte da 0 e si scrive 1 nel quadretto a sinistra.';
        if (n === 10) return 'Dopo il 9 sono finite anche sopra. Stessa mossa: si riparte da 0 e si scrive 1 a sinistra.';
        return '';
      },
      actions: (n) => steps(n, 63),
      done: (n) => n >= 10,
    },
  ];

  const WIRES = [
    {
      id: 'macchina',
      title: 'E se contasse una macchina?',
      layout: 'machine',
      figure: machine,
      text: [
        'Questo modo di contare non è nato per le mani. È stato scoperto più di trecento anni fa, giocando con i numeri, e per tanto tempo è servito a poco.',
        "Poi è arrivata l'elettricità, e con lei un'idea: costruire una macchina che fa le somme da sola. Ma una macchina non ha dita. Ha fili.",
      ],
      start: () => show(0),
      done: () => true,
    },
    {
      id: 'un-filo',
      title: 'Un filo sa dire due cose',
      layout: 'wire',
      figure: oneWire.svg,
      text: ["Tocca l'interruttore. Se la corrente passa, la lampadina si accende: è il nostro 1. Se non passa, resta spenta: è lo 0."],
      start: () => show(0),
      note: (n) => (n ? 'La corrente passa, come un dito alzato.' : 'La corrente non passa, come un dito abbassato.'),
      done: (n) => n === 1,
    },
    {
      id: 'cinque-fili',
      title: 'Cinque fili, come cinque dita',
      layout: 'wires',
      figure: fiveWires.svg,
      weights: POWERS,
      press: true,
      text: ['Con un filo solo arrivi a 1. Con cinque fili fai tutti i numeri che facevi con una mano. Accendi le lampadine e guarda le dita.'],
      start: () => show(0),
      note: (n) => (bits(n).length > 1 ? sum(n) : ''),
      done: (n) => n > 0,
    },
  ];

  const CHAPTERS = [
    { title: 'Fino a 1023', pages: FINGERS },
    { title: 'Numeri nei fili', pages: WIRES },
  ];
  const PAGES = CHAPTERS.flatMap((chapter) => chapter.pages);
  const chapterOf = (p) => CHAPTERS.findIndex((chapter) => chapter.pages.includes(p));

  function stopTimer() {
    clearInterval(timer);
    timer = null;
  }

  function autoplay(every, last) {
    stopTimer();
    timer = setInterval(() => {
      if (value >= last - 1) stopTimer();
      show(Math.min(value + 1, last));
    }, every);
  }

  function show(next, instant) {
    const p = PAGES[index];
    const before = value;
    value = next;
    right.pose(value & 31, instant);
    left.pose(value >> 5, instant);
    oneWire.set(value);
    fiveWires.set(value);
    $('number').textContent = value;
    $('note').textContent = p.note ? p.note(value, before) : '';
    renderActions(p.actions ? p.actions(value) : []);
    renderSheet(p.rows ? p.rows(value) : []);
    $('next').classList.toggle('ready', p.done(value));
  }

  // Buttons are reused, so keyboard focus survives a redraw.
  function renderActions(actions) {
    const box = $('actions');
    while (box.children.length > actions.length) box.lastChild.remove();
    actions.forEach((action, i) => {
      const button = box.children[i] || box.appendChild(document.createElement('button'));
      button.type = 'button';
      button.className = action.main ? 'button main' : 'button';
      button.textContent = action.label;
      button.disabled = Boolean(action.off);
      button.onclick = action.run;
    });
  }

  // Rows of notebook squares. Rebuilt only when their shape changes, so the
  // square just pressed keeps the keyboard focus.
  function renderSheet(rows) {
    const box = $('sheet');
    const shape = rows.map((row) => row.cells.length).join();
    if (box.dataset.shape !== shape) {
      box.dataset.shape = shape;
      box.replaceChildren(
        ...rows.map((row) => {
          const line = document.createElement('div');
          line.className = 'line';
          if (row.label) {
            line.append(Object.assign(document.createElement('p'), { textContent: row.label }));
          }
          const cells = document.createElement('div');
          cells.className = 'cells';
          cells.style.setProperty('--count', row.cells.length);
          row.cells.forEach((cell) => {
            const slot = document.createElement('div');
            if (cell.weight) {
              slot.append(Object.assign(document.createElement('span'), { className: 'weight', textContent: cell.weight }));
            }
            const square = document.createElement(cell.press ? 'button' : 'span');
            if (cell.press) square.type = 'button';
            slot.append(square);
            cells.append(slot);
          });
          line.append(cells);
          return line;
        })
      );
    }
    rows.forEach((row, r) => {
      const slots = box.children[r].querySelector('.cells').children;
      row.cells.forEach((cell, c) => {
        const square = slots[c].lastChild;
        square.className = cell.on ? 'cell on' : 'cell';
        square.textContent = String(cell.digit).trim();
        if (cell.press) {
          square.onclick = cell.press;
          square.setAttribute('aria-label', `Quadretto da ${cell.weight}: ${cell.digit}`);
        }
      });
    });
  }

  function open(to) {
    stopTimer();
    index = to;
    const p = PAGES[index];
    page.dataset.layout = p.layout || 'hand';
    $('figure').replaceChildren(...(p.figure ? [p.figure] : []));
    $('number').hidden = Boolean(p.plain);
    right.squares(Boolean(p.squares));
    right.align('xMid');
    left.align('xMid');
    $('title').textContent = typeof p.title === 'function' ? p.title() : p.title;
    $('text').replaceChildren(
      ...p.text.map((line) => Object.assign(document.createElement('p'), { textContent: line }))
    );
    right.label(p.weights ? p.weights.slice(0, 5) : null);
    left.label(p.weights ? p.weights.slice(5) : null);
    right.setPressable(Boolean(p.press));
    left.setPressable(Boolean(p.press));
    $('back').disabled = index === 0;
    renderPlace(p);
    page.scrollTop = 0;
    p.start();
  }

  // The bar shows the chapter and one small square for each of its pages.
  function renderPlace(p) {
    const number = chapterOf(p);
    const { title, pages } = CHAPTERS[number];
    const first = PAGES.indexOf(pages[0]);
    const isLast = p === pages[pages.length - 1];
    $('chapter').textContent = `${number + 1}. ${title}`;
    if (index === PAGES.length - 1) $('next').textContent = 'Ricomincia';
    else $('next').textContent = isLast ? `Capitolo ${number + 2}` : 'Avanti';
    $('steps').replaceChildren(
      ...pages.map((_, i) => {
        const button = Object.assign(document.createElement('button'), { type: 'button' });
        button.setAttribute('aria-label', `Pagina ${i + 1} di ${pages.length}`);
        button.classList.toggle('past', first + i < index);
        if (first + i === index) button.setAttribute('aria-current', 'step');
        button.onclick = () => go(first + i);
        const li = document.createElement('li');
        li.append(button);
        return li;
      })
    );
  }

  function go(to) {
    const target = (to + PAGES.length) % PAGES.length;
    if (location.hash.slice(1) === PAGES[target].id) open(target);
    else location.hash = PAGES[target].id;
  }

  function fromHash() {
    const found = PAGES.findIndex((p) => p.id === location.hash.slice(1));
    open(Math.max(0, found));
    $('title').focus({ preventScroll: true });
  }

  $('back').onclick = () => go(index - 1);
  $('next').onclick = () => go(index + 1);
  window.addEventListener('hashchange', fromHash);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' && index < PAGES.length - 1) go(index + 1);
    if (e.key === 'ArrowLeft' && index > 0) go(index - 1);
  });
  fromHash();
})();
