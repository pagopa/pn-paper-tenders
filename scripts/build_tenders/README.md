# Build tenders

## Tabella dei Contenuti
- [Descrizione](#descrizione)
- [Installazione](#installazione)
- [Utilizzo](#utilizzo)
- [Funzionalità](#funzionalità)
- [Validazioni file Capacity](#validazioni-file-capacity)

## Descrizione
Questo script permette di validare la gare della repository pn-paper-tenders e di generare il relativi JSONL DynamoDB.


## Installazione
- Node.js (v16 o successiva)
- Installare le dipendenze

  ```
  npm install
  ```

## Utilizzo

  ```
  npm run start
  ```

## Funzionalità

1. Controlla la struttura del progetto (directory e naming convention).
2. Valida ogni singolo CSV che compone la gara.
3. Produce in output file JSONL DynamoDB pronti per essere caricati.

## Validazioni file Capacity

Validazioni applicate ai file opzionali `Capacity_v{n}.csv` (delimitatore `;`) di ogni gara.

```mermaid
flowchart TD
    START([Directory gara]) --> S

    subgraph S["1. Struttura file — tender-structure.ts"]
        S1["Nome file conforme a Capacity_v{n}.csv"]
        S2["Versioni consecutive a partire da v1<br/>(Capacity_v1, Capacity_v2, ...)"]
        S1 --> S2
    end

    S --> C

    subgraph C["2. Colonne e valori — parsers.ts"]
        C1["Solo colonne ammesse:<br/>unifiedDeliveryDriver, geoKey, capacity, peakCapacity,<br/>activationDateFrom, activationDateTo, products"]
        C2["Regole per versione<br/>v1: activationDateFrom può essere vuoto (usa Tender.activationDate),<br/>activationDateTo deve essere vuoto<br/>v>1: activationDateFrom e activationDateTo obbligatori"]
        C3["Formato valori<br/>unifiedDeliveryDriver: non vuoto<br/>geoKey: se numerico, esattamente 5 cifre<br/>capacity, peakCapacity: interi<br/>activationDateFrom/To: ISO UTC se presenti"]
        C1 --> C2 --> C3
    end

    C --> I

    subgraph I["3. Intervalli — builder.ts"]
        I1["Per ogni geoKey + unifiedDeliveryDriver (tutte le versioni):<br/>intervalli [activationDateFrom, activationDateTo]<br/>non sovrapposti né annidati"]
    end

    I --> OK([Record pn-PaperDeliveryDriverCapacities generati])

    S -. violazione .-> ERR([Errore: build interrotta])
    C -. violazione .-> ERR
    I -. violazione .-> ERR
```
