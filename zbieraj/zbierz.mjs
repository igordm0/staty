// Pobiera nowe mecze ze wszystkich kont z konta.json i zapisuje je w folderze baza/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Limit, klient, ZlyKlucz, KoniecCzasu } from './klient.mjs';
import { czytajJson, zapiszJson } from './baza.mjs';
import { zbierzFaceit } from './faceit.mjs';
import { zbierzLol } from './riot.mjs';

const TU = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const folderLol = (k) => `${k.nick}-${k.tag}-${k.serwer}`.toLowerCase().replace(/[^\p{L}\p{N}-]+/gu, '_');

// Riot: 20 na sekundę i 100 na 2 minuty (z zapasem). FACEIT nie podaje limitu, 12 na sekundę jest bezpieczne.
const LIMITY = { faceit: [[12, 1000]], riot: [[19, 1250], [95, 121000]] };

export async function zbierz({ konta, baza, klucze, minuty = 12, przerwa, limity = LIMITY, log = console.log }) {
  const teraz = Date.now(), doKiedy = teraz + minuty * 60e3;
  const plikStan = path.join(baza, 'stan.json');
  const stan = czytajJson(plikStan, {});
  let nowe = 0, niedokonczone = false;
  const jedno = async (id, klucz, co) => {
    const s = (stan[id] ||= {});
    if (!klucz) { s.blad = 'brak klucza'; log(`${id}: brak klucza, pomijam`); return; }
    try {
      const w = await co();
      Object.assign(s, { ok: new Date(teraz).toISOString(), razem: w.razem, pelna: w.pelna }); delete s.blad;
      nowe += w.nowe; if (!w.pelna) niedokonczone = true;
      log(`${id}: ${w.nowe} nowych, razem ${w.razem}${w.pelna ? '' : ', to jeszcze nie koniec'}`);
    } catch (e) {
      if (e instanceof KoniecCzasu) { niedokonczone = true; s.pelna = false; delete s.blad; log(`${id}: zabrakło czasu, dokończę w następnym uruchomieniu`); return; }
      const kod = e instanceof ZlyKlucz ? 'zły klucz' : 'błąd';
      if (s.blad !== kod) s.odKiedy = new Date(teraz).toISOString();
      s.blad = kod; log(`${id}: ${e.message}`);
      if (process.env.GITHUB_ACTIONS) log(`::warning::${id}: ${e.message}`);
    }
  };
  const f = klient({ naglowki: { Authorization: `Bearer ${klucze.faceit}` }, limit: new Limit(limity.faceit), doKiedy, przerwa });
  const r = klient({ naglowki: { 'X-Riot-Token': klucze.riot }, limit: new Limit(limity.riot), doKiedy, przerwa });
  await Promise.all([
    (async () => { for (const k of konta.faceit) await jedno(`faceit/${k.nick}`, klucze.faceit, () => zbierzFaceit({ konto: k, folder: path.join(baza, 'faceit', k.nick), pobierz: f, log })); })(),
    (async () => { for (const k of konta.lol) await jedno(`lol/${folderLol(k)}`, klucze.riot, () => zbierzLol({ konto: k, folder: path.join(baza, 'lol', folderLol(k)), pobierz: r, log })); })(),
  ]);
  zapiszJson(plikStan, stan);
  return { nowe, jeszcze: niedokonczone && nowe > 0, stan }; // bez postępu nie ma sensu uruchamiać się od razu znowu
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const w = await zbierz({
    konta: czytajJson(path.join(TU, 'konta.json')), baza: process.env.BAZA || path.join(TU, 'baza'),
    klucze: { faceit: process.env.FACEIT_API_KEY?.trim(), riot: process.env.RIOT_API_KEY?.trim() }, minuty: Number(process.env.MINUTY) || 12,
  });
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `jeszcze=${w.jeszcze}\nnowe=${w.nowe}\n`);
}
