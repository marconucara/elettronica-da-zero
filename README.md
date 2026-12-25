# Fino a 1023

Una piccola lezione interattiva per bambini, più o meno dagli 8 ai 12 anni:
come fa un computer a contare, partendo dalle dita delle mani.

Per usarla basta aprire `index.html` con un doppio clic. Non serve installare
niente e funziona anche senza internet.

## Capitoli

1. **Contare con le dita.** Con una mano si arriva a 31, con due a 1023. Poi le
   stesse posizioni si scrivono sul quaderno, con 0 e 1, e solo alla fine si dà
   il nome: sistema binario. *(fatto)*
2. **Un filo, acceso o spento.** L'idea era nata giocando con i numeri ed è
   rimasta quasi inutilizzata finché non è arrivata l'elettricità. Perché due
   livelli funzionano meglio di dieci, visto con una lampadina.
3. **Una macchina che fa le somme.** Le porte OR, AND e XOR, scoperte cercando
   di sommare 1 + 1.

## Scelte da mantenere

- Prima il bambino guarda e prova, poi legge la spiegazione. Lo stesso vale per i
  nomi: "binario" arriva solo dopo averlo usato.
- Quanto vale ogni dito (1, 2, 4, 8, 16) si dice solo dopo aver contato e provato.
- Il ritmo del conto lo decide chi legge, con i pulsanti
  "Conta ancora" e "Torna di uno".
- Si parte dal pollice con tutte e due le mani. La destra si guarda dal palmo e
  la sinistra dal dorso, così i pollici sono entrambi a destra e le dita sono
  già nell'ordine delle cifre scritte.
- Il giallo evidenziatore vuol dire sempre "acceso": dito alzato, cifra 1,
  lampadina accesa. Si usa anche per il pulsante da premere.

## File

- `hand.js` disegna una mano in SVG e la mette in qualsiasi posizione.
- `lesson.js` contiene i testi e le pagine.
- `style.css` contiene colori e impaginazione.
- `fonts/` contiene Shantell Sans e Atkinson Hyperlegible Next, con licenza OFL.
