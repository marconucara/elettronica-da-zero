/* Chapter 2: numbers move from fingers to wires. */
CHAPTERS.push((app) => {
  'use strict';

  const { show, bits, sum, toggle, POWERS } = app;
  const oneWire = new Circuit([1], toggle);
  const fiveWires = new Circuit(POWERS.slice(0, 5), toggle);
  const draw = (n) => {
    oneWire.set(n);
    fiveWires.set(n);
  };

  const pages = [
    {
      id: 'macchina',
      title: 'E se contasse una macchina?',
      layout: 'machine',
      figure: drawMachine(),
      plain: true,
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

  return {
    title: 'Numeri nei fili',
    pages,
    draw,
    end: {
      layout: 'machine',
      figure: drawMachine(),
      text: ['Adesso i numeri stanno nei fili: dove la corrente passa è 1, dove non passa è 0.', 'Manca la macchina che li somma.'],
      start: () => show(0),
    },
  };
});
