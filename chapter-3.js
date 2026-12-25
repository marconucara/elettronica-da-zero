/* Chapter 3: the machine that adds, built one bulb at a time. */
CHAPTERS.push((app) => {
  'use strict';

  const { show, toggle, binary } = app;
  const mystery = Gates.drawAdder(false, toggle);
  const or = Gates.drawOr(toggle);
  const and = Gates.drawAnd(toggle);
  const xor = Gates.drawXor(toggle);
  const adder = Gates.drawAdder(true, toggle);

  const first = (n) => (n >> 1) & 1;
  const second = (n) => n & 1;
  const smallSum = (n) => first(n) + second(n);
  const tellSum = (n) =>
    n === 3
      ? '1 + 1 fa 2, e il 2 si scrive 10: si accende la lampadina che vale 2 e resta spenta quella che vale 1.'
      : `${first(n)} + ${second(n)} fa ${smallSum(n)}.`;
  const verdict = (text) => (n, before, tried) => (tried.size === 4 ? text : 'Prova tutte e quattro le combinazioni.');

  // Two numbers of four digits in one value: the first in the higher bits.
  const pair = (a, b) => (a << 4) | b;
  const SUMS = [pair(3, 2), pair(6, 3), pair(5, 5), pair(13, 11), pair(15, 15)];
  let next = 0;

  const pages = [
    {
      id: 'un-filo-piu-un-filo',
      title: 'La somma più piccola che c\'è',
      layout: 'wire',
      figure: mystery.svg,
      text: ['Un filo più un filo. Premi i due quadretti in basso e prova tutte le somme possibili: sono solo quattro.'],
      read: smallSum,
      start: () => show(0),
      note: tellSum,
      done: (n) => n === 3,
    },
    {
      id: 'or',
      title: 'Primo tentativo: uno o l\'altro',
      layout: 'wire',
      figure: or.svg,
      plain: true,
      text: [
        'Cosa c\'è nella scatola? Partiamo dalla lampadina che vale 1. Mettiamo due interruttori uno accanto all\'altro: basta chiudere uno, o l\'altro, e la corrente trova una strada.',
        'In inglese “o” si dice OR, e questo circuito si chiama così in tutto il mondo.',
      ],
      table: { need: [0, 1, 1, 0], out: (n) => (n ? 1 : 0) },
      start: () => show(0),
      note: verdict('Quasi! Con 1 + 1 questa lampadina deve restare spenta, invece si accende. Teniamolo da parte.'),
      done: (n, tried) => tried.size === 4,
    },
    {
      id: 'and',
      title: 'E la lampadina che vale 2?',
      layout: 'wire',
      figure: and.svg,
      plain: true,
      text: [
        'Deve accendersi solo con 1 + 1. Allora mettiamo gli interruttori uno dopo l\'altro: la corrente deve passare dal primo e anche dal secondo.',
        'In inglese “e” si dice AND.',
      ],
      table: { need: [0, 0, 0, 1], out: (n) => (n === 3 ? 1 : 0) },
      start: () => show(0),
      note: verdict('Perfetto! Questo è il riporto, come nelle somme in colonna.'),
      done: (n, tried) => tried.size === 4,
    },
    {
      id: 'xor',
      title: 'Uno o l\'altro, ma non tutti e due',
      layout: 'wire',
      figure: xor.svg,
      plain: true,
      text: [
        'Per la lampadina che vale 1 serve un trucco che forse usi già: la luce delle scale. C\'è un interruttore sotto e uno sopra, e ogni volta che ne tocchi uno la luce cambia.',
        'Si chiama XOR: un OR che non li vuole tutti e due. Per ricordartelo, guarda i fili: si incrociano a X.',
      ],
      table: { need: [0, 1, 1, 0], out: (n) => first(n) ^ second(n) },
      start: () => show(0),
      note: verdict('Perfetto! È proprio il pezzo che mancava.'),
      done: (n, tried) => tried.size === 4,
    },
    {
      id: 'apriamo-la-scatola',
      title: 'Apriamo la scatola',
      layout: 'wire',
      figure: adder.svg,
      text: [
        'Dentro ci sono un AND, per la lampadina che vale 2, e un XOR, per quella che vale 1.',
        'Qui gli interruttori non li muove un dito, li muove la corrente. Si chiamano transistor, e in un telefono ce ne sono miliardi.',
      ],
      read: smallSum,
      start: () => show(0),
      note: tellSum,
      done: (n) => n === 3,
    },
    {
      id: 'in-colonna',
      title: 'Numeri più grandi? In colonna',
      layout: 'sheet',
      dense: true,
      plain: true,
      text: [
        'Si fa come a scuola: si parte da destra, e quando una colonna supera 1 si scrive l\'ultima cifra e si riporta 1. Tocca i quadretti e cambia i numeri.',
        'Ogni colonna ha la sua scatola, con XOR e AND. E l\'OR che avevamo messo da parte? Raccoglie i riporti.',
      ],
      start: () => show(SUMS[next]),
      rows(n) {
        const a = n >> 4;
        const b = n & 15;
        const total = binary(a + b, 5);
        const carries = [0, 0, 0, 0, 0];
        for (let i = 0, carry = 0; i < 4; i++) {
          carry = ((a >> i) & 1) + ((b >> i) & 1) + carry > 1 ? 1 : 0;
          carries[3 - i] = carry;
        }
        const editable = (number, shift, name) => [
          { empty: true, digit: '' },
          ...[3, 2, 1, 0].map((i) => {
            const digit = (number >> i) & 1;
            return { digit, on: digit === 1, name: `${name}, cifra che vale ${2 ** i}`, press: () => show(n ^ (1 << (i + shift))) };
          }),
        ];
        return [
          { label: 'Riporti', small: true, cells: carries.map((c) => ({ digit: c || '', empty: !c })) },
          { label: 'Primo numero', total: a, cells: editable(a, 4, 'Primo numero') },
          { label: 'Secondo numero', total: b, cells: editable(b, 0, 'Secondo numero') },
          { label: 'Somma', total: a + b, sum: true, cells: [...total].map((digit) => ({ digit, on: digit === '1' })) },
        ];
      },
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
    draw: (n) => [mystery, or, and, xor, adder].forEach((circuit) => circuit.set(n)),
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
