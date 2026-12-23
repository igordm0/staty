// Robi z bazy (baza/) lekkie pliki dla strony (strona/dane/). Niczego nie pobiera poza nazwami championów.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Mecze, czytajJson, czytajLinie } from './baza.mjs';
import { folderLol } from './zbierz.mjs';

const TU = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };

// Ta sama osoba może mieć różne ID (Riot zmienia je razem z kluczem) albo zmienić nick. Łączymy po jednym i po drugim.
export function osoby() {
  const rodzic = [], nick = [], poId = new Map(), poNicku = new Map();
  const korzen = (i) => { while (rodzic[i] !== i) i = rodzic[i] = rodzic[rodzic[i]]; return i; };
  return {
    dodaj(id, n) { // wołane od najstarszych meczów, więc zostaje najnowszy nick
      const kn = n ? n.toLowerCase() : '';
      const a = id ? poId.get(id) : undefined, b = kn ? poNicku.get(kn) : undefined;
      let i = a ?? b;
      if (i === undefined) { i = nick.length; nick.push(n || '?'); rodzic.push(i); }
      i = korzen(i);
      if (b !== undefined && korzen(b) !== i) rodzic[korzen(b)] = i;
      if (id) poId.set(id, i);
      if (kn) { poNicku.set(kn, i); nick[i] = n; }
      return i;
    },
    korzen,
    lista: () => nick,
  };
}

const f1 = (p, ...k) => { for (const x of k) if (p[x] !== undefined && p[x] !== '') return num(p[x]); return 0; };

export function faceit(mecze, profil) {
  const os = osoby(), wyn = [];
  for (const m of mecze) {
    const moja = ['faction1', 'faction2'].find((f) => m.druzyny?.[f]?.sklad?.some((p) => p.id === profil.id));
    if (!moja) continue;
    const obca = moja === 'faction1' ? 'faction2' : 'faction1';
    const lvl = Object.fromEntries([...m.druzyny[moja].sklad, ...m.druzyny[obca].sklad].map((p) => [p.id, p.lvl]));
    const wsp = { u: m.url || undefined, t: m.t, g: m.gra, n: m.nazwa, r: [m.druzyny[moja].rating || 0, m.druzyny[obca].rating || 0] };
    const rundy = m.rundy?.length ? m.rundy : [null];
    rundy.forEach((r, i) => {
      const id = rundy.length > 1 ? `${m.id}~${i + 1}` : m.id;
      const my = r?.teams?.find((t) => t.players.some((p) => p.player_id === profil.id)), oni = r?.teams?.find((t) => t !== my);
      if (!my || !oni) { // brak statystyk, znamy tylko wynik i składy
        const bez = (f) => m.druzyny[f].sklad.filter((p) => p.id !== profil.id).map((p) => [os.dodaj(p.id, p.nick), p.lvl || 0]);
        if (!m.wynik?.winner) return;
        wyn.push({ i: id, ...wsp, m: m.mapaWybrana || '', w: m.wynik.winner === moja ? 1 : 0, A: bez(moja), B: bez(obca) });
        return;
      }
      const gr = (t) => t.players.filter((p) => p.player_id !== profil.id).map((p) => {
        const s = p.player_stats;
        return [os.dodaj(p.player_id, p.nickname), lvl[p.player_id] || 0, num(s.Kills), num(s.Deaths), num(s.Assists), f1(s, 'ADR'), num(s.Headshots), num(s.MVPs)];
      });
      const s = my.players.find((p) => p.player_id === profil.id).player_stats;
      const wynik = [num(my.team_stats['Final Score']), num(oni.team_stats['Final Score'])];
      wyn.push({
        i: id, ...wsp, m: r.round_stats?.Map || m.mapaWybrana || '', s: wynik, w: num(my.team_stats['Team Win'] ?? (wynik[0] > wynik[1])) ? 1 : 0,
        ro: num(r.round_stats?.Rounds) || wynik[0] + wynik[1], l: lvl[profil.id] || 0,
        ja: {
          k: num(s.Kills), d: num(s.Deaths), a: num(s.Assists), adr: f1(s, 'ADR'), hs: num(s.Headshots), mvp: num(s.MVPs),
          k2: num(s['Double Kills']), k3: num(s['Triple Kills']), k4: num(s['Quadro Kills']), k5: num(s['Penta Kills']),
          fk: num(s['First Kills']), en: num(s['Entry Count']), ew: num(s['Entry Wins']),
          c1: num(s['1v1Count']), w1: num(s['1v1Wins']), c2: num(s['1v2Count']), w2: num(s['1v2Wins']), cl: num(s['Clutch Kills']),
          ud: num(s['Utility Damage']), fl: num(s['Flash Count']), ef: num(s['Enemies Flashed']), sn: num(s['Sniper Kills']), pi: num(s['Pistol Kills']), kn: num(s['Knife Kills']), ze: num(s['Zeus Kills']),
        },
        A: gr(my), B: gr(oni),
      });
    });
  }
  for (const m of wyn) for (const k of ['A', 'B']) for (const p of m[k]) p[0] = os.korzen(p[0]);
  return { gracze: os.lista(), mecze: wyn };
}

// Tryby, które nie są meczem 5v5 przeciwko ludziom (boty, Rój, samouczek), oraz gry własne nie wchodzą do statystyk.
const BEZ = new Set([0, 31, 32, 33, 830, 840, 850, 870, 880, 890, 1810, 1820, 1830, 1840, 2000, 2010, 2020]);
const TRYBY = { 420: 'solo', 440: 'flex', 400: 'norm', 430: 'norm', 480: 'norm', 490: 'norm', 450: 'aram', 720: 'aram', 2400: 'aram', 700: 'clash', 1700: 'arena', 1710: 'arena' };

export function lol(konta) {
  const os = osoby(), wszystkie = [], pominiete = { wlasne: 0, remake: 0 };
  for (const [ki, k] of konta.entries()) for (const m of k.mecze) wszystkie.push([ki, m]);
  wszystkie.sort((a, b) => a[1].t - b[1].t);
  const wyn = [];
  for (const [ki, m] of wszystkie) {
    if (BEZ.has(m.q) || m.typ === 'CUSTOM_GAME' || m.typ === 'TUTORIAL_GAME') { pominiete.wlasne++; continue; }
    const ja = m.gracze[m.ja];
    if (ja.gameEndedInEarlySurrender || m.czas < 210) { pominiete.remake++; continue; }
    const arena = !!ja.playerSubteamId;
    const team = (p) => (arena ? p.playerSubteamId : p.teamId);
    const g = (p) => [os.dodaj(p.id, p.nick), p.championName, p.teamPosition || '', p.kills || 0, p.deaths || 0, p.assists || 0,
      p.totalDamageDealtToChampions || 0, (p.totalMinionsKilled || 0) + (p.neutralMinionsKilled || 0), p.goldEarned || 0];
    const inni = m.gracze.filter((_, i) => i !== m.ja);
    const A = inni.filter((p) => team(p) === team(ja)), B = inni.filter((p) => team(p) !== team(ja));
    const kille = A.reduce((s, p) => s + (p.kills || 0), ja.kills || 0);
    const rywal = ja.teamPosition ? B.findIndex((p) => p.teamPosition === ja.teamPosition) : -1;
    const c = ja.challenges || {};
    wyn.push({
      i: m.id, k: ki, t: m.t, c: m.czas, q: m.q, tr: TRYBY[m.q] || 'inne', p: m.patch, w: ja.win ? 1 : 0, o: rywal >= 0 ? rywal : undefined, pl: ja.placement || undefined,
      ja: {
        ch: ja.championName, po: ja.teamPosition || '', k: ja.kills || 0, d: ja.deaths || 0, a: ja.assists || 0, lv: ja.champLevel || 0,
        cs: (ja.totalMinionsKilled || 0) + (ja.neutralMinionsKilled || 0), g: ja.goldEarned || 0, dmg: ja.totalDamageDealtToChampions || 0, tk: ja.totalDamageTaken || 0, v: ja.visionScore || 0,
        kt: kille, k2: ja.doubleKills || 0, k3: ja.tripleKills || 0, k4: ja.quadraKills || 0, k5: ja.pentaKills || 0, sk: c.soloKills || 0, fb: ja.firstBloodKill ? 1 : 0,
        cs10: c.laneMinionsFirst10Minutes || 0, dr: ja.dragonKills || 0, br: ja.baronKills || 0, tw: ja.turretKills || 0, it: arena ? undefined : [0, 1, 2, 3, 4, 5, 6].map((n) => ja['item' + n] || 0),
      },
      A: A.map(g), B: B.map(g),
    });
  }
  for (const m of wyn) for (const k of ['A', 'B']) for (const p of m[k]) p[0] = os.korzen(p[0]);
  return { gracze: os.lista(), mecze: wyn, pominiete };
}

export async function buduj({ konta, baza, wyjscie, championi = {}, wersja = '' }) {
  fs.mkdirSync(wyjscie, { recursive: true });
  const stan = czytajJson(path.join(baza, 'stan.json'), {});
  const zapisz = (n, o) => fs.writeFileSync(path.join(wyjscie, n), JSON.stringify(o));
  const kf = konta.faceit[0], ff = path.join(baza, 'faceit', kf.nick), pf = czytajJson(path.join(ff, 'profil.json'));
  const df = pf ? faceit(new Mecze(ff).lista(), pf) : { gracze: [], mecze: [] };
  zapisz('faceit.json', { profil: pf || { nick: kf.nick, gry: {} }, stan: stan[`faceit/${kf.nick}`] || {}, elo: czytajLinie(path.join(ff, 'elo.jsonl')).map((e) => [e.t, e.elo, e.lvl, e.gra]), ...df });
  const kl = konta.lol.map((k) => {
    const folder = path.join(baza, 'lol', folderLol(k));
    const p = czytajJson(path.join(folder, 'profil.json')) || { nick: k.nick, tag: k.tag, serwer: k.serwer, rangi: [], mistrzostwo: [] };
    return { profil: p, stan: stan[`lol/${folderLol(k)}`] || {}, rangi: czytajLinie(path.join(folder, 'rangi.jsonl')), mecze: new Mecze(folder).lista() };
  });
  const dl = lol(kl);
  zapisz('lol.json', { konta: kl.map(({ mecze, ...r }) => r), championi, wersja, ...dl });
  zapisz('info.json', { zbudowano: Date.now() });
  return { faceit: df.mecze.length, lol: dl.mecze.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const plik = path.join(TU, 'baza', 'championi.json');
  let ch = czytajJson(plik, { wersja: '', lista: {} });
  try { // nazwy i klucze championów z oficjalnego Data Dragon; bez sieci używamy ostatniej zapisanej wersji
    const DD = 'https://ddragon.leagueoflegends.com', pob = async (u) => (await fetch(u, { signal: AbortSignal.timeout(20000) })).json();
    const wersja = (await pob(`${DD}/api/versions.json`))[0];
    if (wersja !== ch.wersja) {
      const d = await pob(`${DD}/cdn/${wersja}/data/pl_PL/champion.json`);
      ch = { wersja, lista: Object.fromEntries(Object.values(d.data).map((c) => [c.id, { n: c.name, k: Number(c.key) }])) };
      fs.mkdirSync(path.dirname(plik), { recursive: true }); fs.writeFileSync(plik, JSON.stringify(ch));
    }
  } catch (e) { console.log('Data Dragon niedostępny:', e.message); }
  console.log('Zbudowane:', await buduj({ konta: czytajJson(path.join(TU, 'konta.json')), baza: process.env.BAZA || path.join(TU, 'baza'), wyjscie: path.join(TU, 'strona', 'dane'), championi: ch.lista, wersja: ch.wersja }));
}
