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
    korzen, znajdz: (id) => (poId.has(id) ? korzen(poId.get(id)) : undefined),
    lista: () => nick,
  };
}

const f1 = (p, ...k) => { for (const x of k) if (p[x] !== undefined && p[x] !== '') return num(p[x]); return 0; };

export function faceit(mecze, profil, znajomi = {}) {
  const os = osoby(), wyn = [], pola = new Map(), wiersze = [];
  for (const m of mecze) {
    const moja = ['faction1', 'faction2'].find((f) => m.druzyny?.[f]?.sklad?.some((p) => p.id === profil.id));
    if (!moja) continue;
    const obca = moja === 'faction1' ? 'faction2' : 'faction1';
    const lvl = Object.fromEntries([...m.druzyny[moja].sklad, ...m.druzyny[obca].sklad].map((p) => [p.id, p.lvl]));
    const wsp = { u: m.url || undefined, t: m.t, c: m.start && m.t > m.start ? Math.round((m.t - m.start) / 1000) : undefined, g: m.gra, n: m.nazwa, r: [m.druzyny[moja].rating || 0, m.druzyny[obca].rating || 0] };
    const rundy = m.rundy?.length ? m.rundy : [null];
    rundy.forEach((r, i) => {
      const id = rundy.length > 1 ? `${m.id}~${i + 1}` : m.id;
      const my = r?.teams?.find((t) => t.players.some((p) => p.player_id === profil.id)), oni = r?.teams?.find((t) => t !== my);
      if (!my || !oni) { // brak statystyk, znamy tylko wynik i składy
        const bez = (f) => m.druzyny[f].sklad.filter((p) => p.id !== profil.id).map((p) => [os.dodaj(p.id, p.nick), p.lvl || 0]);
        if (!m.wynik?.winner) return;
        wyn.push({ i: id, ...wsp, m: m.mapaWybrana || '', w: m.wynik.winner === moja ? 1 : 0, A: bez(moja), B: bez(obca) }); wiersze.push([]);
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
      const w = [];
      for (const [k, v] of Object.entries(s)) { const l = parseFloat(v); if (k === 'Result' || !Number.isFinite(l) || !l) continue; if (!pola.has(k)) pola.set(k, pola.size); w[pola.get(k)] = l; }
      wiersze.push(w);
    });
  }
  for (const m of wyn) for (const k of ['A', 'B']) for (const p of m[k]) p[0] = os.korzen(p[0]);
  const zn = {}; for (const [id, x] of Object.entries(znajomi)) { const i = os.znajdz(id); if (i !== undefined) zn[i] = [x.avatar || '', x.lvl || 0, x.elo || 0]; }
  return { gracze: os.lista(), znajomi: zn, mecze: wyn, pelne: { pola: [...pola.keys()], wiersze } };
}

// Tryby, które nie są meczem przeciwko ludziom (boty, Rój, samouczek), oraz gry własne nie wchodzą do statystyk.
const BEZ = new Set([0, 31, 32, 33, 830, 840, 850, 870, 880, 890, 1810, 1820, 1830, 1840, 2000, 2010, 2020]);
const TRYBY = { 420: 'solo', 440: 'flex', 710: 'piatki', 400: 'norm', 430: 'norm', 480: 'norm', 490: 'norm', 450: 'aram', 720: 'aram', 2400: 'aram', 700: 'clash', 900: 'urf', 1010: 'urf', 1900: 'urf' };
const tryb = (m) => (m.tryb === 'CHERRY' ? 'arena' : TRYBY[m.q] || 'inne');
// Pola, które nie są statystyką meczu (identyfikatory, wybory, ustawienia).
const NIE_STATY = /^(id|nick|championId|championName|championTransform|participantId|teamId|lane|role|roleBoundItem|individualPosition|teamPosition|positionAssignedByMatchmaking|selectedRolePreferences|profileIcon|summonerLevel|summoner[12]Id|item\d|playerAugment\d|PlayerScore\d|PlayerBehavior|playerSubteamId|placement|subteamPlacement|eligibleForProgression|runa2?|runy|win|challenges|gameLength|legendaryItemUsed|timePlayed|bountyLevel)$/;
const CELE = { champion: 'k', tower: 't', dragon: 'd', baron: 'b', riftHerald: 'h', horde: 'g', inhibitor: 'i' };

export function lol(konta) {
  const os = osoby(), wszystkie = [], pominiete = { wlasne: 0, remake: 0 }, ikony = [], pola = new Map(), wiersze = [], szczegoly = {};
  for (const [ki, k] of konta.entries()) for (const m of k.mecze) wszystkie.push([ki, m]);
  wszystkie.sort((a, b) => a[1].t - b[1].t);
  const wyn = [];
  for (const [ki, m] of wszystkie) {
    if (BEZ.has(m.q) || m.typ === 'CUSTOM_GAME' || m.typ === 'TUTORIAL_GAME') { pominiete.wlasne++; continue; }
    const ja = m.gracze[m.ja], tr = tryb(m), arena = tr === 'arena';
    if (ja.gameEndedInEarlySurrender || m.czas < 210) { pominiete.remake++; continue; }
    const team = (p) => (arena ? p.playerSubteamId : p.teamId);
    const cs = (p) => (p.totalMinionsKilled || 0) + (p.neutralMinionsKilled || 0), poz = (p) => (tr === 'aram' || arena ? '' : p.teamPosition || '');
    const g = (p) => { const i = os.dodaj(p.id, p.nick); if (p.profileIcon) ikony[i] = p.profileIcon; return [i, p.championName, poz(p), p.kills || 0, p.deaths || 0, p.assists || 0, p.totalDamageDealtToChampions || 0, cs(p), p.goldEarned || 0]; };
    const inni = m.gracze.filter((_, i) => i !== m.ja);
    const A = inni.filter((p) => team(p) === team(ja)), B = inni.filter((p) => team(p) !== team(ja));
    const kille = A.reduce((s, p) => s + (p.kills || 0), ja.kills || 0), dmg = A.reduce((s, p) => s + (p.totalDamageDealtToChampions || 0), ja.totalDamageDealtToChampions || 0);
    const rywal = poz(ja) ? B.findIndex((p) => p.teamPosition === ja.teamPosition) : -1;
    const c = ja.challenges || {}, moja = m.druzyny.find((d) => d.id === ja.teamId), obca = m.druzyny.find((d) => d.id !== ja.teamId);
    const cele = !arena && moja && obca ? Object.fromEntries(Object.entries(CELE).filter(([k]) => k !== 'champion').map(([k, s]) => [s, [moja.cele[k] || 0, obca.cele[k] || 0]])) : undefined;
    const rekord = {
      i: m.id, k: ki, t: m.t, c: m.czas, q: m.q, tr, p: m.patch, w: ja.win ? 1 : 0, o: rywal >= 0 ? rywal : undefined, pl: arena ? ja.placement : undefined,
      s: arena ? undefined : ja.teamId === 100 ? 'n' : 'c', ce: cele, f: moja?.pierwsze && !arena ? moja.pierwsze.map((x) => CELE[x] || '').join('') : undefined, pod: ja.gameEndedInSurrender ? 1 : undefined,
      ja: {
        ch: ja.championName, po: poz(ja), k: ja.kills || 0, d: ja.deaths || 0, a: ja.assists || 0, lv: ja.champLevel || 0,
        cs: cs(ja), g: ja.goldEarned || 0, dmg: ja.totalDamageDealtToChampions || 0, dt: dmg, tk: ja.totalDamageTaken || 0, v: ja.visionScore || 0,
        kt: kille, k2: ja.doubleKills || 0, k3: ja.tripleKills || 0, k4: ja.quadraKills || 0, k5: ja.pentaKills || 0, sk: c.soloKills || 0, fb: ja.firstBloodKill ? 1 : 0,
        cs10: c.laneMinionsFirst10Minutes || 0, tw: ja.turretTakedowns || 0, zy: arena ? 0 : ja.totalTimeSpentDead || 0,
        it: [0, 1, 2, 3, 4, 5, 6].map((n) => ja['item' + n] || 0), cz: [ja.summoner1Id || 0, ja.summoner2Id || 0], ru: ja.runa || ja.runy?.[0] || 0, ru2: ja.runa2 || 0,
      },
      A: A.map(g), B: B.map(g),
    };
    wyn.push(rekord);
    // Pełny zapis: każde liczbowe pole z meczu, osobny plik wczytywany dopiero w zakładce ze wszystkimi statystykami.
    const w = [];
    for (const [zr, pre] of [[ja, ''], [c, 'c.']]) for (const [k, v] of Object.entries(zr)) {
      const l = v === true ? 1 : v; if (NIE_STATY.test(k) || typeof l !== 'number') continue;
      if (arena && k === 'totalTimeSpentDead') continue; // na Arenie Riot podaje tu więcej, niż trwał cały mecz
      if (!pola.has(pre + k)) pola.set(pre + k, pola.size); w[pola.get(pre + k)] = Math.round(l * 1000) / 1000;
    }
    wiersze.push(w);
    szczegoly[m.id] = [A, B].map((x) => x.map((p) => [[0, 1, 2, 3, 4, 5, 6].map((n) => p['item' + n] || 0), [p.summoner1Id || 0, p.summoner2Id || 0], p.runa || 0, p.champLevel || 0, p.visionScore || 0, p.totalDamageTaken || 0, p.playerSubteamId || 0]));
  }
  for (const m of wyn) for (const k of ['A', 'B']) for (const p of m[k]) p[0] = os.korzen(p[0]);
  const ik = []; ikony.forEach((v, i) => { ik[os.korzen(i)] = v; });
  return { gracze: os.lista(), ikony: ik, mecze: wyn, pominiete, pelne: { pola: [...pola.keys()], wiersze }, szczegoly };
}

export async function buduj({ konta, baza, wyjscie, dd = {} }) {
  fs.mkdirSync(wyjscie, { recursive: true });
  const stan = czytajJson(path.join(baza, 'stan.json'), {});
  const zapisz = (n, o) => fs.writeFileSync(path.join(wyjscie, n), JSON.stringify(o));
  const kf = konta.faceit[0], ff = path.join(baza, 'faceit', kf.nick), pf = czytajJson(path.join(ff, 'profil.json'));
  const { pelne: pcs, ...df } = pf ? faceit(new Mecze(ff).lista(), pf, czytajJson(path.join(ff, 'znajomi.json'), {})) : { gracze: [], mecze: [], pelne: { pola: [], wiersze: [] } };
  zapisz('faceit-pelne.json', pcs);
  zapisz('faceit.json', { profil: { gry: kf.recznie ? { cs2: kf.recznie } : {}, ...pf, nick: pf?.nick || kf.nick, avatar: pf?.avatar || kf.avatar || '' }, stan: stan[`faceit/${kf.nick}`] || {}, elo: czytajLinie(path.join(ff, 'elo.jsonl')).map((e) => [e.t, e.elo, e.lvl, e.gra]), mapy: czytajJson(path.join(ff, 'mapy.json'), {}), ...df });
  const kl = konta.lol.map((k) => {
    const folder = path.join(baza, 'lol', folderLol(k));
    const p = czytajJson(path.join(folder, 'profil.json')) || { nick: k.nick, tag: k.tag, serwer: k.serwer, rangi: [], mistrzostwo: [] };
    return { profil: p, stan: stan[`lol/${folderLol(k)}`] || {}, rangi: czytajLinie(path.join(folder, 'rangi.jsonl')), mecze: new Mecze(folder).lista() };
  });
  const { pelne, szczegoly, ...dl } = lol(kl);
  zapisz('lol.json', { konta: kl.map(({ mecze, ...r }) => r), dd, ...dl });
  zapisz('lol-pelne.json', pelne); zapisz('lol-szczegoly.json', szczegoly);
  zapisz('info.json', { zbudowano: Date.now() });
  return { faceit: df.mecze.length, lol: dl.mecze.length };
}

// Nazwy championów, przedmiotów, czarów i run z oficjalnego Data Dragon. Bez sieci używamy ostatniej zapisanej wersji.
// Obrazek roku powstaje w przeglądarce, a serwer FACEIT nie pozwala użyć tam swoich zdjęć, więc kopiujemy je obok danych.
async function kopieMap(mapy, folder) {
  fs.mkdirSync(folder, { recursive: true });
  await Promise.all(Object.entries(mapy).filter(([k, m]) => /^\w+$/.test(k) && m.d).map(async ([k, m]) => {
    try { const o = await fetch(m.d, { signal: AbortSignal.timeout(10000) }), b = Buffer.from(await o.arrayBuffer()); if (o.ok && /^image\//.test(o.headers.get('content-type')) && b.length < 1e6) fs.writeFileSync(path.join(folder, `${k}.jpg`), b); } catch { /* bez zdjęcia obrazek ma gładkie tło */ }
  }));
}
async function slowniki(plik) {
  const mam = czytajJson(plik, {});
  try {
    const DD = 'https://ddragon.leagueoflegends.com', pob = async (u) => { const o = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!o.ok) throw new Error(`${o.status} ${u}`); return o.json(); };
    const w = (await pob(`${DD}/api/versions.json`))[0]; if (w === mam.w) return mam;
    const [ch, it, cz, ru] = await Promise.all(['champion', 'item', 'summoner', 'runesReforged'].map((n) => pob(`${DD}/cdn/${w}/data/pl_PL/${n}.json`)));
    const nowe = {
      w,
      ch: Object.fromEntries(Object.values(ch.data).map((c) => [c.id, [c.name, Number(c.key), c.title]])),
      it: Object.fromEntries(Object.entries(it.data).map(([id, i]) => [id, [i.name.replace(/<[^>]*>/g, ''), i.gold.total, i.into?.length ? 0 : 1, i.tags.includes('Boots') ? 1 : 0]])),
      cz: Object.fromEntries(Object.values(cz.data).map((c) => [c.key, [c.id, c.name]])),
      ru: Object.fromEntries(ru.flatMap((d) => [[d.id, [d.icon, d.name]], ...d.slots.flatMap((s) => s.runes.map((r) => [r.id, [r.icon, r.name]]))])),
    };
    fs.mkdirSync(path.dirname(plik), { recursive: true }); fs.writeFileSync(plik, JSON.stringify(nowe)); return nowe;
  } catch (e) { console.log('Data Dragon niedostępny:', e.message); return mam; }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const baza = process.env.BAZA || path.join(TU, 'baza');
  console.log('Zbudowane:', await buduj({ konta: czytajJson(path.join(TU, 'konta.json')), baza, wyjscie: path.join(TU, 'strona', 'dane'), dd: await slowniki(path.join(baza, 'ddragon.json')) }));
  await kopieMap(czytajJson(path.join(baza, 'faceit', czytajJson(path.join(TU, 'konta.json')).faceit[0].nick, 'mapy.json'), {}), path.join(TU, 'strona', 'dane', 'mapy'));
}
