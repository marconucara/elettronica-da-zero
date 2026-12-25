# Elettronica da zero

Una prima lezione di elettronica per bambini, più o meno dagli 8 ai 12 anni.
Si comincia contando con le dita e si arriva a una macchina che fa le somme.

Si apre qui: https://marconucara.github.io/elettronica-da-zero/

Funziona anche senza internet: basta scaricare la cartella e aprire
`index.html` con un doppio clic. Non serve installare niente.

## Capitoli

1. **Fino a 1023.** Contare con le dita, prima con una mano e poi con due. Le
   stesse posizioni si scrivono sul quaderno, con 0 e 1, e solo alla fine si dà
   il nome: sistema binario. *(fatto)*
2. **Numeri nei fili.** Vogliamo una macchina che faccia le somme da sola. Una
   macchina non ha dita, ha fili: se la corrente passa è 1, se non passa è 0.
   *(fatto)*
3. **La macchina che somma.** Prima l'obiettivo, cioè la scatola da costruire e il
   riporto; poi le porte OR, XOR e AND, scoperte cercando di sommare 1 + 1; alla
   fine la somma in colonna di tre cifre, fatta tutta di circuiti. *(fatto)*
4. **I dubbi.** Perché tutta questa fatica con 0 e 1? Non bastava un filo solo,
   con più o meno corrente per i numeri da 0 a 9? *(fatto)*

## Scelte da mantenere

- Prima il bambino guarda e prova, poi legge la spiegazione. Lo stesso vale per i
  nomi: "binario" arriva solo dopo averlo usato.
- Quanto vale ogni dito (1, 2, 4, 8, 16) si dice solo dopo aver contato e provato.
- Il ritmo del conto lo decide chi legge, con i pulsanti
  "Conta ancora" e "Torna di uno".
- Si parte dal pollice con tutte e due le mani. La destra si guarda dal palmo e
  la sinistra dal dorso, così i pollici sono entrambi a destra e le dita sono
  già nell'ordine delle cifre scritte.
- Prima il perché, poi il come: dei fili si parla quando servono a costruire
  qualcosa, e i dubbi arrivano dopo che la macchina funziona.
- Una sola strada: Avanti e Indietro attraversano tutte le pagine di tutti i
  capitoli, e il percorso in basso mostra dove sei.
- Il giallo evidenziatore vuol dire sempre "acceso": dito alzato, cifra 1,
  lampadina accesa. Si usa anche per il pulsante da premere.

## File

- `hand.js` disegna una mano in SVG e la mette in qualsiasi posizione.
- `circuit.js` disegna pila, fili, interruttori e lampadine; `gates.js` i circuiti
  del capitolo 3; `levels.js` i disegni del capitolo 4.
- `chapter-1.js`, `chapter-2.js` e così via contengono i testi e le pagine di
  ogni capitolo.
- `lesson.js` mostra le pagine e gestisce la navigazione.
- `style.css` contiene colori e impaginazione.
- `fonts/` contiene Shantell Sans e Atkinson Hyperlegible Next, con licenza OFL.
