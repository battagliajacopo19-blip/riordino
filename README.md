# Alert Riordino

Controllo di riordino e sovrascorta: carichi ogni giorno il file del gestionale (Excel) e ottieni subito gli alert.
I dati restano nel tuo browser e non vengono inviati a nessuno.

Sito: https://battagliajacopo19-blip.github.io/riordino/

Primo utilizzo: importa il planner fornitori (fornitori, lead time, vincoli) e poi trascina il sottoscorta del gestionale (la matrice parte da A6).

## Calcolo riordino

- Soglia minima: 10 giorni di calendario di copertura oltre il lead time (giorni lavorativi se impostato).
- Fabbisogno arrotondato **per eccesso a pallet interi** e agli eventuali multipli/minimi applicabili; nessuna quantità consigliata se manca il dato colli/pallet.
- Le consegne sono elaborate in ordine cronologico: ordini senza data o scaduti non vengono assunti come già disponibili. Il consumo stimato segue il volume settimanale diviso per sette.
- Ultima data utile e prima consegna stimata sono distinte; un termine trascorso non viene nascosto.
- Da anticipare: scopertura prevista o margine della sola esistenza sotto soglia, con numeri ordine W/AA, richiesta di anticipo copiabile e foglio Excel dedicato. Il report contiene il dettaglio dei primi due ordini soltanto.
- Le stime non garantiscono la consegna né sostituiscono il controllo del gestionale.

Test: `node --test tests/*.test.cjs` (non servono dipendenze esterne).
