/*
 * Runs the lesson. Each chapter file describes its pages; this file shows one
 * page at a time on the shared hands, squares and figures.
 *
 * `value` is what the page shows, one bit per finger or wire, rightmost first.
 *
 * Two separate ways to move around: the tabs on top change chapter, the bar at
 * the bottom changes page and never leaves the chapter.
 */
(function () {
  'use strict';

  const POWERS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512];
  const FINGERS = ['Pollice', 'Indice', 'Medio', 'Anulare', 'Mignolo'];
  const $ = (id) => document.getElementById(id);
  const page = $('page');

  let value = 0;
  let current = null;
  let timer = null;
  let tried = new Set(); // values shown since the page was opened

  // What the chapters can use.
  const app = {
    POWERS,
    show,
    bits: (n) => POWERS.filter((p) => n & p),
    sum: (n) => app.bits(n).reverse().join(' + '),
    binary: (n, size) => n.toString(2).padStart(size, '0'),
    toggle: (bit) => app.jump(value ^ (1 << bit)),
    steps: (n, last) => [
      { label: 'Conta ancora', main: true, off: n === last, run: () => show(n + 1) },
      { label: 'Torna di uno', off: n === 0, run: () => show(n - 1) },
    ],
    restart: () => open(current),
    playing: () => timer !== null,
    play(from, last) {
      halt();
      timer = setInterval(() => {
        if (value >= last - 1) halt();
        show(Math.min(value + 1, last));
      }, 1000);
      show(from);
    },
    stop() {
      halt();
      show(value);
    },
    jump(n) {
      halt();
      show(n);
    },
  };

  const right = new Hand($('right'), 'palm', FINGERS.map((name) => `${name} destro`), app.toggle);
  const left = new Hand($('left'), 'back', FINGERS.map((name) => `${name} sinistro`), (finger) => app.toggle(finger + 5));

  const chapters = CHAPTERS.map((build) => build(app));
  chapters.forEach((chapter, i) => chapter.pages.push(closingPage(chapter, i)));
  chapters.forEach((chapter) => chapter.pages.forEach((p) => { p.chapter = chapter; }));
  const allPages = chapters.flatMap((chapter) => chapter.pages);

  /** The last page of a chapter: the only one with a button to the next. */
  function closingPage({ end, last }, i) {
    const next = chapters[i + 1];
    const text = next || last ? end.text : [...end.text, `Il capitolo ${i + 2} arriva presto.`];
    return {
      id: `fine-capitolo-${i + 1}`,
      title: `Capitolo ${i + 1} finito!`,
      plain: true,
      done: () => true,
      ...end,
      text,
      actions: () => [
        ...(next ? [{ label: `Vai al capitolo ${i + 2}`, main: true, run: () => go(next.pages[0]) }] : []),
        { label: next || i === 0 ? 'Rifai questo capitolo' : 'Ricomincia da capo', run: () => go(chapters[next ? i : 0].pages[0]) },
      ],
    };
  }

  function halt() {
    clearInterval(timer);
    timer = null;
  }

  function show(next) {
    const p = current;
    const before = value;
    value = next;
    tried.add(value);
    right.pose(value & 31);
    left.pose(value >> 5);
    if (p.chapter.draw) p.chapter.draw(value);
    $('number').textContent = p.read ? p.read(value) : value;
    $('note').textContent = p.note ? p.note(value, before, tried) : '';
    renderTable(p.table);
    renderActions(p.actions ? p.actions(value) : []);
    renderSheet(p.rows ? p.rows(value) : []);
    $('next').classList.toggle('ready', p.done(value, tried));
  }

  // The four small sums: what the bulb should do and, once tried, what it does.
  function renderTable(table) {
    $('table').hidden = !table;
    if (!table) return;
    const row = (tag, texts) => {
      const line = document.createElement('tr');
      texts.forEach((text) => line.append(Object.assign(document.createElement(tag), { textContent: text })));
      return line;
    };
    $('table').replaceChildren(
      row('th', ['Fili', 'Serve', 'Esce']),
      ...table.need.map((need, n) => {
        const out = table.out(n);
        const line = row('td', [`${n >> 1} + ${n & 1}`, need, tried.has(n) ? out : '?']);
        if (n === value) line.className = 'now';
        if (tried.has(n)) {
          const mark = document.createElement('span');
          mark.className = out === need ? 'right' : 'wrong';
          mark.textContent = out === need ? 'giusto' : 'sbagliato';
          line.lastChild.append(' ', mark);
        }
        return line;
      })
    );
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
    const shape = [current.id, ...rows.map((row) => row.cells.length)].join();
    if (box.dataset.shape !== shape) {
      box.dataset.shape = shape;
      box.replaceChildren(
        ...rows.map((row) => {
          const line = document.createElement('div');
          line.className = `line${row.small ? ' small' : ''}${row.sum ? ' sum' : ''}`;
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
          if ('total' in row) line.append(Object.assign(document.createElement('b'), { className: 'total' }));
          return line;
        })
      );
    }
    rows.forEach((row, r) => {
      const slots = box.children[r].querySelector('.cells').children;
      if ('total' in row) box.children[r].lastChild.textContent = row.total;
      row.cells.forEach((cell, c) => {
        const square = slots[c].lastChild;
        square.className = `cell${cell.on ? ' on' : ''}${cell.empty ? ' empty' : ''}`;
        square.textContent = String(cell.digit).trim();
        if (cell.press) {
          square.onclick = cell.press;
          square.setAttribute('aria-label', `${cell.name || `Quadretto da ${cell.weight}`}: ${cell.digit}`);
        }
      });
    });
  }

  function open(p) {
    halt();
    current = p;
    tried = new Set();
    page.dataset.layout = p.layout || 'hand';
    page.classList.toggle('dense', Boolean(p.dense));
    $('figure').replaceChildren(...[].concat(p.figure || []));
    $('number').hidden = Boolean(p.plain);
    $('title').textContent = typeof p.title === 'function' ? p.title() : p.title;
    $('text').replaceChildren(
      ...p.text.map((line) => Object.assign(document.createElement('p'), { textContent: line }))
    );
    right.squares(Boolean(p.squares));
    right.label(p.weights ? p.weights.slice(0, 5) : null);
    left.label(p.weights ? p.weights.slice(5) : null);
    right.setPressable(Boolean(p.press));
    left.setPressable(Boolean(p.press));
    renderTabs(p.chapter);
    renderBar(p);
    page.scrollTop = 0;
    p.start();
  }

  function renderTabs(open) {
    $('tabs').replaceChildren(
      ...chapters.map((chapter, i) => {
        const tab = document.createElement('a');
        tab.href = `#${chapter.pages[0].id}`;
        const name = Object.assign(document.createElement('span'), { textContent: chapter.title });
        tab.append(Object.assign(document.createElement('b'), { textContent: i + 1 }), ' ', name);
        if (chapter === open) tab.setAttribute('aria-current', 'true');
        return tab;
      })
    );
  }

  function renderBar(p) {
    const { pages } = p.chapter;
    const at = pages.indexOf(p);
    $('back').disabled = at === 0;
    $('next').disabled = at === pages.length - 1;
    $('steps').replaceChildren(
      ...pages.map((target, i) => {
        const button = Object.assign(document.createElement('button'), { type: 'button' });
        button.setAttribute('aria-label', `Pagina ${i + 1} di ${pages.length}`);
        button.classList.toggle('past', i < at);
        if (i === at) button.setAttribute('aria-current', 'step');
        button.onclick = () => go(target);
        const li = document.createElement('li');
        li.append(button);
        return li;
      })
    );
  }

  function turn(by) {
    const { pages } = current.chapter;
    const target = pages[pages.indexOf(current) + by];
    if (target) go(target);
  }

  function go(p) {
    if (location.hash.slice(1) === p.id) open(p);
    else location.hash = p.id;
  }

  function fromHash() {
    open(allPages.find((p) => p.id === location.hash.slice(1)) || allPages[0]);
    $('title').focus({ preventScroll: true });
  }

  $('back').onclick = () => turn(-1);
  $('next').onclick = () => turn(1);
  window.addEventListener('hashchange', fromHash);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') turn(1);
    if (e.key === 'ArrowLeft') turn(-1);
  });
  fromHash();
})();
