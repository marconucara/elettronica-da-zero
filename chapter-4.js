/* Chapter 4: it works, but was 0 and 1 really worth the trouble? */
CHAPTERS.push((app) => {
  'use strict';

  const { show, toggle, POWERS } = app;
  const dimmer = Levels.drawDimmer();
  const wobble = Levels.drawWobble();
  const fiveWires = new Circuit(POWERS.slice(0, 5), toggle);

  const pages = [
    {
      id: 'un-filo-solo',
      title: 'Non bastava un filo solo?',
      layout: 'wire',
      figure: dimmer.svg,
      text: [
        'Per scrivere 9 con 0 e 1 servono quattro fili. E se ne usassimo uno solo, con più o meno corrente? Niente per lo 0, un pochino per l\'1, un po\' di più per il 2, e così fino al 9.',
        'Un filo, un numero. Sembra un\'ottima idea.',
      ],
      start: () => show(0),
      actions: (n) => [
        { label: 'Più corrente', main: true, off: n === 9, run: () => show(n + 1) },
        { label: 'Meno corrente', off: n === 0, run: () => show(n - 1) },
      ],
      done: (n) => n > 2,
    },
    {
      id: 'si-somigliano',
      title: 'I livelli si somigliano',
      layout: 'machine',
      figure: Levels.drawTenBulbs(),
      plain: true,
      text: [
        'Ecco i dieci livelli in fila. Tra il 6 e il 7 cambia pochissimo.',
        'La lampadina però è solo un modo per vederlo. Il problema vero non sono i nostri occhi: è costruire un circuito che legga il numero da solo, senza confondere un 6 con un 7.',
      ],
      start: () => show(0),
      done: () => true,
    },
    {
      id: 'la-corrente-balla',
      title: 'La corrente balla sempre',
      layout: 'bench',
      figure: wobble.figure,
      plain: true,
      text: [
        'Nei fili veri la corrente non sta mai ferma. Nei quadretti c\'è il numero che il circuito legge, 8 volte di fila.',
      ],
      start: () => show(0),
      note: (n) =>
        n
          ? 'Balla troppo: con dieci livelli il 6 diventa un 5 o un 7. Con due soli c\'è tanto spazio in mezzo, e l\'1 resta un 1.'
          : 'Balla poco: il 6 resta un 6, e l\'1 resta un 1.',
      actions: (n) => [{ label: n ? 'Falla ballare di meno' : 'Falla ballare di più', main: true, run: () => show(n ? 0 : 1) }],
      done: (n, tried) => tried.size === 2,
    },
  ];

  return {
    title: 'I dubbi',
    pages,
    last: true,
    draw(n) {
      dimmer.set(n);
      wobble.set(n);
      fiveWires.set(n);
    },
    end: {
      title: 'Ecco perché 0 e 1',
      layout: 'wires',
      figure: fiveWires.svg,
      press: true,
      weights: POWERS,
      text: [
        'Un filo solo è più semplice da disegnare, ma difficile da costruire: basta che la corrente balli e un 6 diventa un 7.',
        'Con 0 e 1 servono più fili, però ognuno è facile da leggere. Per questo calcolatrici, telefoni e computer contano come hai fatto tu con le dita.',
      ],
      start: () => show(31),
    },
  };
});
