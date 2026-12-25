/* Chapter 1: from fingers to 0 and 1 on a notebook. */
CHAPTERS.push((app) => {
  'use strict';

  const { show, steps, bits, sum, binary, POWERS } = app;
  const NAMES = ['il pollice', "l'indice", 'il medio', "l'anulare", 'il mignolo'];
  const list = (names) =>
    names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;

  /** The single move that goes from n to n + 1, told in words. */
  function move(n) {
    let up = 0;
    while (n & (1 << up)) up++;
    const lowered = NAMES.slice(0, up);
    if (up === 0) return 'Alza il pollice.';
    return `Alza ${NAMES[up]}, abbassa ${list(lowered)}.`;
  }

  const CHALLENGES = [3, 9, 19, 6, 21, 28, 31];
  let challenge = 0;

  // The child sees it, tries it, and only then reads how it works. What each
  // finger is worth stays hidden (no `weights`) until the page about it.
  const pages = [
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
            app.restart();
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
        app.playing()
          ? { label: 'Ferma', main: true, run: () => app.stop() }
          : { label: 'Falle contare', main: true, run: () => app.play(n === 1023 ? 0 : n, 1023) },
        { label: 'Tutte su', off: n === 1023, run: () => app.jump(1023) },
        { label: 'Tutte giù', off: n === 0, run: () => app.jump(0) },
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
          cells.push({ digit, on: digit === 1, weight: 2 ** i, press: () => show(n ^ (2 ** i)) });
        }
        return [{ cells }];
      },
      note() {
        const top = `Con ${this.size} quadretti arrivi fino a ${2 ** this.size - 1}.`;
        return this.size > 10 ? `${top} Con le dita ti fermavi a 1023!` : top;
      },
      actions(n) {
        const resize = (by) => () => {
          this.size += by;
          show(n & (2 ** this.size - 1));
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

  return {
    title: 'Fino a 1023',
    pages,
    end: {
      layout: 'hands',
      text: ['Sai contare fino a 1023 con le dita, e sai scrivere i numeri usando solo 0 e 1.', 'Bello, ma a cosa serve?'],
      start: () => show(1023),
    },
  };
});
