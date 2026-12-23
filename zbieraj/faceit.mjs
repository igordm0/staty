import path from 'node:path';
import { Mecze, czytajJson, zapiszJson, migawka } from './baza.mjs';
import { KoniecCzasu, poKolei } from './klient.mjs';

export const API = process.env.FACEIT_API || 'https://open.faceit.com/data/v4';
const POCZATEK = 1262304000; // 2010, czyli przed FACEIT-em; bez tego API oddaje tylko ostatni miesiąc
const sek = (t) => (t > 1e12 ? Math.floor(t / 1000) : t);

export async function zbierzFaceit({ konto, folder, pobierz, teraz = Date.now(), log = console.log }) {
  const plikProfil = path.join(folder, 'profil.json');
  const stary = czytajJson(plikProfil, {});
  const gracz = stary.id
    ? await pobierz(`${API}/players/${stary.id}`)
    : await pobierz(`${API}/players?nickname=${encodeURIComponent(konto.nick)}`);
  if (!gracz) throw new Error(`nie ma gracza FACEIT ${konto.nick}`);
  const gry = Object.keys(gracz.games || {}).filter((g) => g === 'cs2' || g === 'csgo');
  const profil = { id: gracz.player_id, nick: gracz.nickname, avatar: gracz.avatar || '', kraj: gracz.country, url: (gracz.faceit_url || '').replace('{lang}', 'pl'), gry: {}, calosc: {} };
  for (const g of gry) {
    const { faceit_elo: elo, skill_level: lvl, region } = gracz.games[g];
    profil.gry[g] = { elo, lvl, region };
    if (elo) migawka(path.join(folder, 'elo.jsonl'), { t: teraz, gra: g, elo, lvl }, 'gra');
    const st = await pobierz(`${API}/players/${gracz.player_id}/stats/${g}`);
    if (st) profil.calosc[g] = { razem: st.lifetime, mapy: st.segments };
  }
  zapiszJson(plikProfil, profil);

  const baza = new Mecze(folder);
  let nowe = 0, pelna = true;
  try {
    for (const g of gry) {
      const lista = await historia(pobierz, gracz.player_id, g, Math.floor(teraz / 1000));
      const brak = lista.filter((x) => !baza.ma(x.match_id));
      log(`FACEIT ${gracz.nickname} ${g}: ${lista.length} meczów w historii, ${brak.length} nowych`);
      const bledy = await poKolei(brak, async (h) => {
        const m = await mecz(pobierz, h, g, teraz);
        if (!m) return;
        baza.dodaj(m);
        if (++nowe % 50 === 0) { baza.zapisz(); log(`  ${nowe}/${brak.length}`); }
      }, log);
      if (bledy) pelna = false;
    }
  } catch (e) { if (!(e instanceof KoniecCzasu)) throw e; pelna = false; } finally { baza.zapisz(); }
  return { nowe, razem: baza.wszystkie.size, pelna };
}

export async function historia(pobierz, id, gra, doKiedy) {
  const mam = new Map();
  let to = doKiedy;
  for (;;) {
    let nowych = 0, najstarszy = to, koniec = false;
    for (let offset = 0; offset <= 1000; offset += 100) {
      const s = await pobierz(`${API}/players/${id}/history?game=${gra}&from=${POCZATEK}&to=${to}&offset=${offset}&limit=100`);
      const items = s?.items || [];
      for (const x of items) {
        if (!mam.has(x.match_id)) { mam.set(x.match_id, x); nowych++; }
        najstarszy = Math.min(najstarszy, sek(x.finished_at || x.started_at || to));
      }
      if (items.length < 100) { koniec = true; break; }
    }
    if (koniec || !nowych) break; // API oddaje najwyżej 1100 pozycji, starsze bierzemy kolejnym oknem dat
    to = najstarszy;
  }
  return [...mam.values()].filter((x) => /^finished$/i.test(x.status || '')).sort((a, b) => a.finished_at - b.finished_at);
}

async function mecz(pobierz, h, gra, teraz) {
  const st = await pobierz(`${API}/matches/${h.match_id}/stats`);
  // Statystyki potrafią pojawić się z opóźnieniem. Przez 2 dni próbujemy znowu, potem zapisujemy sam wynik.
  const t = sek(h.finished_at) * 1000;
  if (!st?.rounds?.length && teraz - t < 48 * 3600e3) return null;
  const d = await pobierz(`${API}/matches/${h.match_id}`);
  const druzyny = {};
  for (const f of ['faction1', 'faction2']) {
    const a = d?.teams?.[f], b = h.teams?.[f];
    druzyny[f] = {
      id: a?.faction_id || b?.team_id, nazwa: a?.name || b?.nickname,
      rating: a?.stats?.rating, szansa: a?.stats?.winProbability, premade: a?.type === 'premade' || undefined,
      sklad: (a?.roster || b?.players || []).map((p) => ({ id: p.player_id, nick: p.nickname, lvl: p.game_skill_level ?? p.skill_level })),
    };
  }
  return {
    id: h.match_id, t, start: sek(d?.started_at || h.started_at || h.finished_at) * 1000, gra,
    nazwa: h.competition_name, typ: h.competition_type, region: h.region, url: (h.faceit_url || '').replace('{lang}', 'pl'),
    wynik: h.results, mapaWybrana: d?.voting?.map?.pick?.[0], druzyny, rundy: st?.rounds || null,
  };
}
