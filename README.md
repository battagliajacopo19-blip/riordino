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

## Organizzazione operativa

- **Oggi** mostra riordini, anticipi e solleciti ancora da gestire, i promemoria in scadenza e le attività gestite/rinviate. Il conteggio operativo è distinto dal calcolo originale.
- Nella scheda prodotto: aggiungi una nota (solo nota, gestito oggi o rinvio con promemoria), registra un ordine già emesso, riapri un alert o crea un promemoria. Ogni stato riguarda un solo tipo di alert, non l'intero prodotto. I gestiti di oggi ritornano domani se il report li segnala ancora; i rinvii scadono alla data scelta.
- Un ordine manuale richiede numero e colli; la consegna prevista è facoltativa. Il numero viene cercato in W/AA al caricamento dei report. I colli manuali non sono sommati alla giacenza/posizione d'inventario: il report del gestionale resta la fonte delle quantità, evitando doppioni. Il riscontro del numero non certifica l'arrivo fisico.
- **Agenda**: promemoria liberi o collegati all'articolo, facoltativamente con orario, note, giornalieri e arretrati, azioni Fatto/Riapri/Domani/Modifica; registro di ordini e note, e stato operativo recuperabile anche senza report. L'esportazione Excel include Registro attività e Promemoria; l'esportazione Riordino mantiene gli alert calcolati e indica separatamente gli stati operativi.
- I promemoria di verifica ordine e consegna sono automatici; il primo viene completato se il numero appare nelle due PC del report. Se non appare (anche se il gestionale mostra ulteriori ordini non dettagliati), resta da verificare.
- Attività e promemoria sono conservati nel localStorage dello stesso browser, indipendentemente dai file importati e dalle impostazioni. Non c'è sincronizzazione tra dispositivi né scrittura nel gestionale. La campanella segnala promemoria dovuti; le notifiche desktop sono facoltative e richiedono permesso, con la pagina aperta. Esporta periodicamente il registro per conservarne una copia.
