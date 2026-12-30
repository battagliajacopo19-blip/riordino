# Alert Riordino

Controllo di riordino e sovrascorta: carichi ogni giorno il file del gestionale (Excel) e ottieni subito gli alert.
I dati restano nel tuo browser e non vengono inviati a nessuno.

Sito: https://battagliajacopo19-blip.github.io/riordino/

Primo utilizzo: importa il planner fornitori (fornitori, lead time, vincoli) e poi trascina il sottoscorta del gestionale (la matrice parte da A6).

## Calcolo riordino

- Soglia minima: 10 giorni di calendario di copertura oltre il lead time (giorni lavorativi se impostato).
- Fabbisogno arrotondato **per eccesso a pallet interi** e agli eventuali multipli/minimi applicabili; nessuna quantità consigliata se manca il dato colli/pallet.
- Il riordino usa la posizione di magazzino: esistenza più tutti gli ordini ancora aperti, inclusi PC scaduti e ordini senza data. Le consegne sono elaborate separatamente in ordine cronologico per stimare il rischio di scopertura; le quantità da confermare non sono giacenza fisica. Il consumo stimato segue il volume settimanale diviso per sette.
- Ultima data utile e prima consegna stimata sono distinte; un termine trascorso non viene nascosto.
- Da anticipare: rischio residuo di scopertura o preallarme; Da sollecitare: ordini aperti scaduti o senza data, con eventuale rischio condizionato se il ritardo persiste. Ciascuna sezione mostra la consegna consigliata (almeno un giorno prima dell’esaurimento, lavorativo se impostato), evidenzia i limiti già superati e include la data nelle richieste copiabili e nei fogli Excel dedicati. La data già adeguata non viene anticipata inutilmente. Il report contiene il dettaglio dei primi due ordini soltanto (numeri W/AA).
- I numeri d’ordine sono letti direttamente dalle colonne W (PC1) e AA (PC2), conservati dopo il ricaricamento della pagina e mostrati anche nella scheda prodotto. Se il report è stato salvato da una versione precedente che non conservava queste colonne, l’app chiede di ricaricare il file originale; non inventa un numero.
- Le stime non garantiscono la consegna né sostituiscono il controllo del gestionale.

Test: `node --test tests/*.test.cjs` (non servono dipendenze esterne).
