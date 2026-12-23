import path from 'node:path';
import { Mecze, czytajJson, zapiszJson, migawka } from './baza.mjs';
import { KoniecCzasu, poKolei } from './klient.mjs';

const WERSJA = 2; // podbij, gdy zapisujemy więcej pól: starsze mecze pobiorą się ponownie
export const SERWERY = { EUW: 'euw1', EUNE: 'eun1' };
const REGION = process.env.RIOT_API || 'https://europe.api.riotgames.com';
const platforma = (s) => process.env.RIOT_API || `https://${SERWERY[s]}.api.riotgames.com`;

export async function zbierzLol({ konto, folder, pobierz, teraz = Date.now(), log = console.log }) {
  const plikProfil = path.join(folder, 'profil.json');
  const stary = czytajJson(plikProfil, {});
  const P = platforma(konto.serwer);
  // Riot szyfruje PUUID osobno dla każdego klucza, dlatego zawsze pytamy o niego po nicku.
  const acc = await pobierz(`${REGION}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(konto.nick)}/${encodeURIComponent(konto.tag)}`);
  if (!acc) throw new Error(`nie ma konta ${konto.nick}#${konto.tag}; jeśli zmieniłeś nick, popraw konta.json`);
  const puuid = acc.puuid;
  const s = await pobierz(`${P}/lol/summoner/v4/summoners/by-puuid/${puuid}`);
  const rangi = (await pobierz(`${P}/lol/league/v4/entries/by-puuid/${puuid}`)) || [];
  const mistrzostwo = (await pobierz(`${P}/lol/champion-mastery/v4/champion-masteries/by-puuid/${puuid}`)) || [];
  const profil = {
    nick: acc.gameName || konto.nick, tag: acc.tagLine || konto.tag, serwer: konto.serwer, ikona: s?.profileIconId, poziom: s?.summonerLevel,
    pelna: (stary.pelna && stary.v === WERSJA) || false, v: WERSJA,
    rangi: rangi.map((r) => ({ kolejka: r.queueType, tier: r.tier, div: r.rank, lp: r.leaguePoints, w: r.wins, l: r.losses })),
    mistrzostwo: mistrzostwo.map((m) => ({ ch: m.championId, lvl: m.championLevel, pkt: m.championPoints, ost: m.lastPlayTime })),
  };
  for (const r of profil.rangi) if (r.tier) migawka(path.join(folder, 'rangi.jsonl'), { t: teraz, ...r }, 'kolejka');
  zapiszJson(plikProfil, profil);

  const baza = new Mecze(folder, WERSJA);
  let nowe = 0, pelna = true;
  try {
    const ids = [];
    for (let start = 0; ; start += 100) {
      const s100 = (await pobierz(`${REGION}/lol/match/v5/matches/by-puuid/${puuid}/ids?start=${start}&count=100`)) || [];
      const brak = s100.filter((id) => !baza.ma(id));
      ids.push(...brak);
      if (s100.length < 100 || (profil.pelna && !brak.length)) break;
    }
    log(`LoL ${profil.nick}#${profil.tag}: ${ids.length} nowych meczów do pobrania`);
    const bledy = await poKolei(ids, async (id) => { // od najnowszych, żeby strona od razu miała świeże mecze
      const m = await pobierz(`${REGION}/lol/match/v5/matches/${id}`);
      const rek = m?.info?.participants?.length ? przytnij(m, puuid) : null;
      if (!rek) { if (!baza.wszystkie.has(id)) baza.pomin(id); else baza.dodaj({ ...baza.wszystkie.get(id), v: WERSJA }); return; }
      baza.dodaj(rek);
      if (++nowe % 50 === 0) { baza.zapisz(); log(`  ${nowe}/${ids.length}`); }
    }, log);
    if (bledy) pelna = false;
  } catch (e) { if (!(e instanceof KoniecCzasu)) throw e; pelna = false; } finally { baza.zapisz(); }
  if (pelna && !profil.pelna) { profil.pelna = true; zapiszJson(plikProfil, profil); }
  return { nowe, razem: baza.wszystkie.size, pelna };
}

const POLA = ['championName', 'championId', 'teamPosition', 'teamId', 'win', 'kills', 'deaths', 'assists', 'champLevel', 'totalMinionsKilled', 'neutralMinionsKilled', 'goldEarned',
  'totalDamageDealtToChampions', 'totalDamageTaken', 'visionScore', 'wardsPlaced', 'wardsKilled', 'item0', 'item1', 'item2', 'item3', 'item4', 'item5', 'item6',
  'summoner1Id', 'summoner2Id', 'doubleKills', 'tripleKills', 'quadraKills', 'pentaKills', 'placement', 'playerSubteamId', 'subteamPlacement', 'profileIcon', 'summonerLevel'];
// Zera, false i puste teksty pomijamy, żeby baza była mała. Brak pola = 0.
const bezZer = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== 0 && v !== false && v !== '' && v != null)
  .map(([k, v]) => [k, typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1e4) / 1e4 : v]));

export function przytnij(m, puuid) {
  const i = m.info;
  const ja = i.participants.findIndex((p) => p.puuid === puuid);
  if (ja < 0) return null;
  const nick = (p) => (p.riotIdGameName ? `${p.riotIdGameName}#${p.riotIdTagline || ''}` : p.summonerName || '');
  const gracze = i.participants.map((p, n) => {
    const baz = { id: String(p.puuid).slice(0, 16), nick: nick(p), runa: p.perks?.styles?.[0]?.selections?.[0]?.perk, runa2: p.perks?.styles?.[1]?.style };
    if (n !== ja) return { ...baz, ...bezZer(Object.fromEntries(POLA.map((k) => [k, p[k]]))) };
    const { puuid: _, riotIdGameName, riotIdTagline, summonerName, summonerId, challenges, perks, missions, ...reszta } = p; // moje statystyki w całości
    return { ...baz, ...bezZer(reszta), challenges: bezZer(challenges || {}), runy: (perks?.styles || []).flatMap((st) => (st.selections || []).map((x) => x.perk)) };
  });
  const start = i.gameStartTimestamp || i.gameCreation;
  const czas = i.gameEndTimestamp ? i.gameDuration : Math.round(i.gameDuration / 1000); // przed patchem 11.20 czas był w ms
  return {
    v: WERSJA, id: m.metadata.matchId, t: i.gameEndTimestamp || start + czas * 1000, start, czas, q: i.queueId, mapa: i.mapId, tryb: i.gameMode, typ: i.gameType,
    patch: (i.gameVersion || '').split('.').slice(0, 2).join('.'), ja, gracze,
    druzyny: (i.teams || []).map((d) => ({ id: d.teamId, win: d.win, bany: (d.bans || []).map((b) => b.championId), cele: Object.fromEntries(Object.entries(d.objectives || {}).map(([k, v]) => [k, v.kills])), pierwsze: Object.entries(d.objectives || {}).filter(([, v]) => v.first).map(([k]) => k) })),
  };
}
