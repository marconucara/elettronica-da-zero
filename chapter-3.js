/* Chapter 3: the machine that adds, built one bulb at a time. */
CHAPTERS.push((app) => {
  'use strict';

  const { show, toggle } = app;
  const mystery = Gates.drawAdder(false, toggle);
  const carry = Gates.drawCarry(toggle);
  const or = Gates.drawOr(toggle);
  const xor = Gates.drawXor(toggle);
  const and = Gates.drawAnd(toggle);
  const adder = Gates.drawAdder(true, toggle);
  const columns = Gates.drawColumns(toggle);

  const first = (n) => (n >> 1) & 1;
  const second = (n) => n & 1;
  const smallSum = (n) => first(n) + second(n);
  const tellSum = (n) =>
    `${first(n)} + ${second(n)} fa ${smallSum(n)}: ` +
    ['tutte e due le lampadine restano spente.', 'si accende la lampadina che vale 1.', 'si accende solo la lampadina che vale 2.'][smallSum(n)];
  const verdict = (text) => (n, before, tried) => (tried.size === 4 ? text : 'Prova tutte e quattro le combinazioni.');

  // In the box to build, these bits say which pieces are in.
  const XOR_IN = 4;
  const AND_IN = 8;
  const pieces = (n) => n & (XOR_IN | AND_IN);

  // Two numbers of three digits in one value: the first in the higher bits.
  const pair = (a, b) => (a << 3) | b;
  const SUMS = [pair(3, 2), pair(7, 1), pair(6, 3), pair(5, 5), pair(7, 7)];
  let next = 0;

  const pages = [
    {
      id: 'un-filo-piu-un-filo',
      title: 'Cosa vogliamo costruire',
      layout: 'wire',
      figure: mystery.svg,
      text: [
        'Una scatola che fa le somme da sola. Partiamo dalla più piccola che c\'è: un filo più un filo.',
        'Cosa ci sia dentro ancora non lo sappiamo, per ora funziona per magia. Premi i due quadretti e prova tutte e quattro le somme: è quello che dovrà saper fare la nostra.',
      ],
      read: smallSum,
      start: () => show(0),
      note: tellSum,
      done: (n, tried) => tried.size === 4,
    },
    {
      id: 'il-riporto',
      title: 'Con 1 + 1 c\'è il riporto',
      layout: 'wide',
      figure: carry.svg,
      plain: true,
      text: [
        'Con 0 e 1 il 2 si scrive 10: sono due cifre, e in una colonna ce ne sta una. Succede anche a scuola con 5 + 5: scrivi 0 e riporti 1.',
        'Ecco perché le lampadine sono due. Quella che vale 1 è la cifra che scrivi, quella che vale 2 è il riporto. Costruiamole una alla volta.',
      ],
      start: () => show(3),
      note: (n) => (n === 3 ? '1 + 1: scrivo 0 e riporto 1.' : `${first(n)} + ${second(n)}: scrivo ${smallSum(n)} e non riporto niente.`),
      done: () => true,
    },
    {
      id: 'or',
      title: 'Primo tentativo: uno o l\'altro',
      layout: 'wire',
      figure: or.svg,
      plain: true,
      text: [
        'Cominciamo dalla lampadina che vale 1. Mettiamo due interruttori uno accanto all\'altro: basta chiudere uno, o l\'altro, e la corrente trova una strada.',
        'In inglese “o” si dice OR, e questo circuito si chiama così in tutto il mondo.',
      ],
      table: { need: [0, 1, 1, 0], out: (n) => (n ? 1 : 0) },
      start: () => show(0),
      note: verdict('Quasi! Con 1 + 1 deve restare spenta, invece si accende. Teniamo OR da parte: tornerà utile.'),
      done: (n, tried) => tried.size === 4,
    },
    {
      id: 'xor',
      title: 'Uno o l\'altro, ma non tutti e due',
      layout: 'wire',
      figure: xor.svg,
      plain: true,
      text: [
        'Stessa lampadina, secondo tentativo. Il trucco forse lo usi già: è la luce delle scale. C\'è un interruttore sotto e uno sopra, e ogni volta che ne tocchi uno la luce cambia.',
        'Si chiama XOR: un OR che non li vuole tutti e due. Per ricordartelo, guarda i fili: si incrociano a X.',
      ],
      table: { need: [0, 1, 1, 0], out: (n) => first(n) ^ second(n) },
      start: () => show(0),
      note: verdict('Perfetto! La lampadina che vale 1 è a posto.'),
      done: (n, tried) => tried.size === 4,
    },
    {
      id: 'and',
      title: 'Adesso il riporto',
      layout: 'wire',
      figure: and.svg,
      plain: true,
      text: [
        'Manca la lampadina che vale 2. Deve accendersi solo con 1 + 1, allora mettiamo gli interruttori uno dopo l\'altro: la corrente deve passare dal primo e anche dal secondo.',
        'In inglese “e” si dice AND.',
      ],
      table: { need: [0, 0, 0, 1], out: (n) => (n === 3 ? 1 : 0) },
      start: () => show(0),
      note: verdict('Perfetto! Anche il riporto è a posto.'),
      done: (n, tried) => tried.size === 4,
    },
    {
      id: 'mettiamo-tutto-insieme',
      title: 'Mettiamo tutto insieme',
      layout: 'wire',
      figure: adder.svg,
      plain: true,
      text: [
        'Adesso la scatola la costruiamo noi. I due fili arrivano a tutti e due i posti vuoti: mancano solo i pezzi.',
        'Qui dentro gli interruttori non li muove un dito, li muove la corrente. Si chiamano transistor, e in un telefono ce ne sono miliardi.',
      ],
      start: () => show(1),
      actions: (n) => [
        { label: 'Metti XOR', main: true, off: Boolean(n & XOR_IN), run: () => show(n | XOR_IN) },
        { label: 'Metti AND', main: true, off: Boolean(n & AND_IN), run: () => show(n | AND_IN) },
      ],
      note(n, before) {
        if (!pieces(n)) return 'La scatola è ancora vuota.';
        if (pieces(n) === XOR_IN) return 'La lampadina che vale 1 funziona. Manca il riporto.';
        if (pieces(n) === AND_IN) return 'Il riporto funziona. Manca la lampadina che vale 1.';
        return pieces(before) === pieces(n) ? tellSum(n) : 'La scatola è finita, e stavolta sai cosa c\'è dentro. Prova le quattro somme.';
      },
      done: (n) => pieces(n) === (XOR_IN | AND_IN),
    },
    {
      id: 'in-colonna',
      title: 'Numeri più grandi? In colonna',
      layout: 'wide',
      figure: columns.svg,
      plain: true,
      text: [
        'Si fa come a scuola: si parte da destra, e il riporto passa alla colonna accanto.',
        'La colonna a destra è la scatola che hai costruito. Le altre hanno più pezzi, perché devono sommare anche il riporto che arriva. Ed ecco a cosa serviva OR.',
        'Sembra un groviglio, ma sono dodici pezzi e li conosci tutti. Tocca i quadretti e segui la corrente.',
      ],
      start: () => show(SUMS[next]),
      actions: () => [
        {
          label: 'Un\'altra somma',
          main: true,
          run() {
            next = (next + 1) % SUMS.length;
            show(SUMS[next]);
          },
        },
      ],
      done: () => true,
    },
  ];

  return {
    title: 'La macchina che somma',
    pages,
    draw: (n) => [mystery, carry, or, xor, and, adder, columns].forEach((circuit) => circuit.set(n)),
    end: {
      layout: 'machine',
      figure: drawMachine(),
      text: [
        'Hai costruito la macchina che fa le somme. Si chiama sommatore, e ce n\'è uno dentro ogni calcolatrice, ogni telefono e ogni computer.',
        'Resta un dubbio: perché tutta questa fatica con 0 e 1?',
      ],
      start: () => show(0),
    },
  };
});
