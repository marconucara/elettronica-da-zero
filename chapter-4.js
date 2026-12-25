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
        'La lampadina però è solo un modo per vederlo. Il problema vero non sono i nostri occhi: è costruire un circuito che capisca da solo quale numero c\'è nel filo, e che poi ci faccia le somme.',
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
        'Nei fili veri la corrente non sta mai ferma. Con dieci livelli basta poco per finire in quello accanto. Con due soli c\'è tanto spazio in mezzo.',
      ],
      start: () => show(0),
      note() {
        const { ten, two } = wobble.errors;
        if (!ten && !two) return 'Sotto c\'è quello che legge il circuito, 8 volte di fila. Per ora è tutto giusto.';
        return `Con dieci livelli il circuito legge un numero sbagliato ${ten} volte su 8. Con due livelli mai.`;
      },
      actions: (n) => [
        { label: 'Falla ballare di più', main: true, off: n === wobble.steps - 1, run: () => show(n + 1) },
        { label: 'Di meno', off: n === 0, run: () => show(n - 1) },
      ],
      done: (n) => n >= 2,
    },
    {
      id: 'cento-somme',
      title: 'E poi c\'è da fare le somme',
      layout: 'machine',
      figure: Levels.drawSums(),
      plain: true,
      text: [
        'Con 0 e 1 la scatola deve conoscere quattro somme, e le hai provate tutte. Con i numeri da 0 a 9 sono cento.',
        'Si potrebbe fare, ma servirebbe un circuito molto più complicato, che in più confonde un 6 con un 7.',
      ],
      start: () => show(0),
      done: () => true,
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
        'Servono più fili, è vero. Però ogni filo è facile da leggere, e le somme si fanno con poche scatole tutte uguali. Per questo calcolatrici, telefoni e computer contano come hai fatto tu con le dita.',
      ],
      start: () => show(31),
    },
  };
});
