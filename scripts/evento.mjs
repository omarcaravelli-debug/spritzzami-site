#!/usr/bin/env node
/**
 * Gestione rapida degli eventi Spritzzami.
 *
 * Esempi d'uso:
 *   npm run evento
 *   npm run evento -- --vol 9 --locale "A Casa di Amici" --indirizzo "Via Conciliazione 8" --citta "Melegnano (MI)" --data 2026-12-13 --ora 19:00 --fine "till late"
 *   npm run evento -- --data 2026-12-13
 *   npm run evento -- fine --foto "https://photos.app.goo.gl/..."
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const UPCOMING_PATH = path.join(ROOT, 'src', 'data', 'upcoming.json');
const EVENTS_PATH = path.join(ROOT, 'src', 'data', 'events.json');

const VALID_CATEGORIES = new Set(['bar', 'cafe', 'sports', 'restaurant']);

function slugify(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeDate(raw) {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed || trimmed === 'null' || trimmed === '-') return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const itMatch = trimmed.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (itMatch) {
    const [, dd, mm, yyyy] = itMatch;
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }
  throw new Error(`Formato data non valido: "${raw}". Usa YYYY-MM-DD oppure GG/MM/AAAA.`);
}

function parseCoords(raw) {
  if (!raw) return null;
  const parts = String(raw)
    .split(',')
    .map((p) => Number(p.trim()));
  if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) {
    throw new Error(`Coordinate non valide: "${raw}". Usa "lat,lon" (es. 45.3585,9.3237).`);
  }
  return [Number(parts[0].toFixed(5)), Number(parts[1].toFixed(5))];
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const eqIdx = token.indexOf('=');
      if (eqIdx !== -1) {
        args[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (!next || next.startsWith('--')) {
          args[key] = true;
        } else {
          args[key] = next;
          i += 1;
        }
      }
    } else {
      args._.push(token);
    }
  }
  return args;
}

async function geocodeAddress(address, city) {
  const cleanCity = city.replace(/\s*\([A-Z]{2}\)\s*/g, '').trim();
  const queries = [
    `${address}, ${cleanCity}, Italy`,
    `${cleanCity}, Italy`,
  ];

  for (const q of queries) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'SpritzzamiEventScript/1.0' },
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) continue;
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const lat = Number(Number(data[0].lat).toFixed(5));
        const lon = Number(Number(data[0].lon).toFixed(5));
        if (Number.isFinite(lat) && Number.isFinite(lon)) {
          return [lat, lon];
        }
      }
    } catch {
      // Offline or rate-limited: try next fallback or return null
    }
  }
  return null;
}

function printHelp() {
  console.log(`
Spritzzami — Gestione rapida eventi

Comandi:
  npm run evento
      Avvia la procedura guidata interattiva.

  npm run evento -- --vol 9 --locale "A Casa di Amici" --indirizzo "Via Conciliazione 8" --citta "Melegnano (MI)" --data 2026-12-13 --ora 19:00 --fine "till late"
      Attiva il prossimo evento, sposta "Prossimi Eventi" come prima sezione
      e aggiunge il pin dell'evento nella mappa "Memories".

  npm run evento -- --data 2026-12-13
      Aggiorna solo la data (e attiva il countdown) dell'evento corrente.

  npm run evento -- fine [--foto "https://photos.app.goo.gl/..."]
      Chiude l'evento corrente, rimette "Memories" come prima sezione
      e prepara il teaser "Work in Progress" per il volume successivo.

Opzioni:
  --vol, --volume       Numero del volume (es. 9)
  --locale, --venue     Nome del locale (es. "A Casa di Amici")
  --indirizzo, --addr   Via e civico (es. "Via Conciliazione 8")
  --citta, --city       Città (es. "Melegnano (MI)")
  --data, --date        Data YYYY-MM-DD o GG/MM/AAAA (opzionale)
  --ora, --start        Ora di inizio (default: 19:00)
  --fine, --end         Ora di fine / testo (es. "till late")
  --categoria, --cat    bar | cafe | sports | restaurant (default: bar)
  --coords              Coordinate manuali "lat,lon" (altrimenti cerca su OpenStreetMap)
  --descrizione, --desc Descrizione custom
  --foto, --gallery     Link album esterno (usato con "fine" / "chiudi")
  --help                Mostra questo aiuto
`);
}

async function readJson(filePath) {
  return JSON.parse(await fs.readFile(filePath, 'utf8'));
}

async function writeJson(filePath, data) {
  await fs.writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

async function closeCurrentEvent(args) {
  const upcoming = await readJson(UPCOMING_PATH);
  const events = await readJson(EVENTS_PATH);

  const galleryUrl = args.foto ?? args.gallery ?? args.link ?? null;
  const targetIdx = events.findIndex((e) => e.slug === upcoming.slug);

  if (targetIdx !== -1 && galleryUrl) {
    events[targetIdx].externalGalleryUrl = galleryUrl;
  }

  const nextVolume = (Number(upcoming.volume) || events.length) + 1;
  const nextUpcoming = {
    active: false,
    volume: nextVolume,
    slug: `vol-${nextVolume}`,
    venue: '',
    address: '',
    city: '',
    date: null,
    startTime: '19:00',
    endTime: '',
    category: 'bar',
    description: '',
  };

  await writeJson(UPCOMING_PATH, nextUpcoming);
  await writeJson(EVENTS_PATH, events);

  console.log(`\n✓ Evento "${upcoming.slug}" chiuso.`);
  if (galleryUrl && targetIdx !== -1) {
    console.log(`✓ Aggiunto link galleria: ${galleryUrl}`);
  }
  console.log(`✓ Sezioni ripristinate: 01 Memories -> 02 Prossimi Eventi (Teaser Vol. ${String(nextVolume).padStart(2, '0')}).\n`);
}

async function runInteractive(currentUpcoming, currentEvents) {
  const rl = readline.createInterface({ input, output });
  try {
    console.log('\n🐙 SPRITZZAMI — Nuovo Evento\n');
    const suggestedVol = currentUpcoming.active
      ? currentUpcoming.volume
      : currentUpcoming.volume || currentEvents.length + 1;

    const volAns = await rl.question(`Volume [${suggestedVol}]: `);
    const venueAns = await rl.question('Nome locale (es. A Casa di Amici): ');
    const addressAns = await rl.question('Indirizzo (es. Via Conciliazione 8): ');
    const cityAns = await rl.question('Città (es. Melegnano (MI)): ');
    const dateAns = await rl.question('Data (YYYY-MM-DD o GG/MM/AAAA, invio se da definire): ');
    const startAns = await rl.question('Ora inizio [19:00]: ');
    const endAns = await rl.question('Ora fine / chiusura (es. till late): ');
    const catAns = await rl.question('Categoria [bar/cafe/sports/restaurant, default bar]: ');
    const coordsAns = await rl.question('Coordinate "lat,lon" (invio per ricerca automatica): ');

    return {
      vol: volAns.trim() || String(suggestedVol),
      locale: venueAns.trim(),
      indirizzo: addressAns.trim(),
      citta: cityAns.trim(),
      data: dateAns.trim() || null,
      ora: startAns.trim() || '19:00',
      fine: endAns.trim(),
      categoria: catAns.trim() || 'bar',
      coords: coordsAns.trim() || null,
    };
  } finally {
    rl.close();
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || args.h) {
    printHelp();
    return;
  }

  const subcommand = args._[0]?.toLowerCase();
  if (subcommand === 'fine' || subcommand === 'chiudi' || subcommand === 'close') {
    await closeCurrentEvent(args);
    return;
  }

  const currentUpcoming = await readJson(UPCOMING_PATH);
  const events = await readJson(EVENTS_PATH);

  const hasFlags = Object.keys(args).some((k) => k !== '_');
  const inputData = hasFlags ? args : await runInteractive(currentUpcoming, events);

  const rawDate = inputData.data ?? inputData.date;
  const dateProvided = rawDate !== undefined;
  const normalizedDate = dateProvided ? normalizeDate(rawDate) : currentUpcoming.date;

  const isDateOnlyUpdate =
    dateProvided &&
    currentUpcoming.active &&
    !inputData.locale &&
    !inputData.venue &&
    !inputData.indirizzo &&
    !inputData.address;

  if (isDateOnlyUpdate) {
    currentUpcoming.date = normalizedDate;
    await writeJson(UPCOMING_PATH, currentUpcoming);

    const idx = events.findIndex((e) => e.slug === currentUpcoming.slug);
    if (idx !== -1) {
      events[idx].date = normalizedDate;
      await writeJson(EVENTS_PATH, events);
    }
    console.log(`\n✓ Data aggiornata per ${currentUpcoming.slug}: ${normalizedDate ?? 'Data in arrivo'}\n`);
    return;
  }

  const volume = Number(inputData.vol ?? inputData.volume ?? currentUpcoming.volume ?? events.length + 1);
  const venue = (inputData.locale ?? inputData.venue ?? '').trim();
  const address = (inputData.indirizzo ?? inputData.address ?? inputData.addr ?? '').trim();
  const city = (inputData.citta ?? inputData.city ?? 'Lodi').trim();
  const startTime = (inputData.ora ?? inputData.start ?? '19:00').trim();
  const endTime = (inputData.fine ?? inputData.end ?? '').trim();
  const rawCategory = (inputData.categoria ?? inputData.category ?? inputData.cat ?? 'bar').trim().toLowerCase();
  const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'bar';

  if (!Number.isFinite(volume) || !venue || !address) {
    console.error('\nErrore: servono almeno numero volume, nome locale e indirizzo.');
    printHelp();
    process.exitCode = 1;
    return;
  }

  const slug = `vol-${volume}-${slugify(venue)}`;
  const hoursRange = endTime ? `${startTime} – ${endTime}` : startTime;
  const description =
    (inputData.descrizione ?? inputData.desc ?? '').trim() ||
    `Nuova tappa per il polpo Spritzzami: ci vediamo al ${category === 'cafe' ? 'caffè' : 'bar'} ${venue} in ${address} a ${city}.`;

  let coords = parseCoords(inputData.coords);
  if (!coords) {
    console.log(`Cerco coordinate per "${address}, ${city}"...`);
    coords = await geocodeAddress(address, city);
    if (!coords) {
      console.warn('⚠ Impossibile trovare le coordinate automaticamente; uso coordinate di default (Lodi). Passa --coords lat,lon per aggiornarle.');
      coords = [45.3135, 9.503];
    }
  }

  const nextUpcoming = {
    active: true,
    volume,
    slug,
    venue,
    address,
    city,
    date: normalizedDate,
    startTime,
    endTime,
    category,
    description,
  };

  const eventEntry = {
    slug,
    title: `VOL. ${volume} — ${venue.toUpperCase()}`,
    mapLabel: venue,
    category,
    venue: `${venue}, ${address}`,
    city,
    date: normalizedDate,
    hours: hoursRange,
    coords,
    description: `Serata Spritzzami da ${venue} in ${address} a ${city}.`,
  };

  const existingIdx = events.findIndex((e) => e.slug === slug);
  if (existingIdx !== -1) {
    events[existingIdx] = { ...events[existingIdx], ...eventEntry };
  } else {
    events.push(eventEntry);
  }

  await writeJson(UPCOMING_PATH, nextUpcoming);
  await writeJson(EVENTS_PATH, events);

  console.log(`
✓ Evento attivato: ${eventEntry.title}
✓ Sezioni invertite automaticamente: 01 Prossimi Eventi -> 02 Memories
✓ Indirizzo: ${address}, ${city} (coords: ${coords.join(', ')})
✓ Orario: ${hoursRange}
✓ Data: ${normalizedDate ?? 'Data in arrivo (countdown pronto appena inserisci la data)'}
`);
}

main().catch((err) => {
  console.error(`\nErrore: ${err.message}`);
  process.exitCode = 1;
});
