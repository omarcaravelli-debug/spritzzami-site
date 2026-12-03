---
name: evento
description: >-
  Use this skill whenever the user announces a new Spritzzami event (e.g. "nuovo evento",
  "evento vol. X", "esco su instagram con l'evento") or wants to close/archive a past event
  (e.g. "chiudi evento", "evento finito", "aggiungi foto/link galleria").
---

# Gestione Eventi Spritzzami

Questo sito gestisce automaticamente l'ordine delle prime due sezioni (`Prossimi Eventi` e `Memories`), la `Navbar`, il countdown e i pin della mappa leggendo [upcoming.json](../../src/data/upcoming.json) e [events.json](../../src/data/events.json).

## 1. Annunciare un nuovo evento

Estrai dal messaggio dell'utente:
- `--vol`: numero del volume (es. `9`, `10`)
- `--locale`: nome del bar/locale (es. `"A Casa di Amici"`)
- `--indirizzo`: via e numero civico (es. `"Via Conciliazione 8"`)
- `--citta`: città e provincia se indicata (es. `"Melegnano (MI)"`)
- `--data`: data in formato `YYYY-MM-DD` (opzionale se non ancora comunicata)
- `--ora`: orario di inizio (es. `"19:00"`)
- `--fine`: orario di chiusura o testo (es. `"till late"`), se presente
- `--categoria`: `bar`, `cafe`, `sports` o `restaurant` (default `bar`)
- `--coords`: coordinate `lat,lon` (se il sandbox blocca Nominatim, cercale prima con `search_web` e passale esplicitamente con `--coords`)

Esegui:
```bash
npm run evento -- --vol <N> --locale "<LOCALE>" --indirizzo "<VIA>" --citta "<CITTA>" --data "<YYYY-MM-DD>" --ora "<ORA>" --fine "<FINE>" --categoria "<CAT>" --coords "<LAT,LON>"
```
(Ometti `--data` se la data non è ancora nota; ometti `--fine` se non indicato.)

## 2. Aggiornare solo la data dell'evento attivo

```bash
npm run evento -- --data "<YYYY-MM-DD>"
```

## 3. Chiudere l'evento a serata conclusa

Ripristina automaticamente `01 Memories` -> `02 Prossimi Eventi` (teaser `WORK IN PROGRESS` per il volume successivo) e salva l'eventuale link alle foto:

```bash
npm run evento -- fine --foto "<URL_ALBUM>"
```
(Ometti `--foto` se il link non è ancora pronto.)

## 4. Verifica finale

Dopo ogni modifica esegui sempre:
```bash
npm run build
```
Se la build passa senza errori, mostra all'utente un breve riepilogo dei dati aggiornati (locale, data/ora, coordinate e ordine delle sezioni). Se manca la data per il countdown, chiedila all'utente.
