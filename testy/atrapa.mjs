// Udawane API FACEIT i Riot z wymyślonymi graczami. Służy tylko do testów i podglądu wyglądu.
import http from 'node:http';

export function los(ziarno) { let a = ziarno; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const NICKI = ['Kasztan', 'mgielka', 'Bober77', 'cichy_', 'Zaspany', 'tosterek', 'PanPieróg', 'wujek_Heniek', 'szybkiLopez', 'Nocny', 'kompocik', 'RybaPiła', 'dzwonek', 'Fasola', 'Trzmiel', 'gołąbPL', 'Lizak', 'ogorek99', 'StaryWilk', 'mrozek'];
const DZIEN = 864e5;
const MOJE = [['vvv', 'velio'], ['vvv', 'elio'], ['slodkakotka09', 'uwu']]; // te same konta co w konta.json
// Terminy meczów w sesjach po 1-5, zwykle wieczorem.
function terminy(ile, dni, teraz, r, trwa) { const t = []; let d = teraz - 5 * 36e5; while (t.length < ile) { const n = Math.min(ile - t.length, 1 + Math.floor(r() * 5)); for (let i = 0; i < n; i++) t.push(d - i * trwa); d -= (dni * DZIEN / ile) * n * (0.6 + r() * 0.8) + n * trwa; } return t.reverse(); }

export function swiat({ ziarno = 7, ileF = 315, ileL = [150, 420, 60], teraz = Date.now() } = {}) {
  const r = los(ziarno), z = (a, b) => a + Math.floor(r() * (b - a + 1)), w = (t) => t[Math.floor(r() * t.length)];
  const obcy = (p) => ({ id: `${p}-obcy-${z(1, 2500)}`, get nick() { return 'gracz' + this.id.split('-').pop(); } });
  const zestaw = (p, n, stali) => { const s = new Map(); while (s.size < n) { const i = z(0, 5); const x = stali && r() < 0.42 ? { id: `${p}-staly-${i}`, nick: NICKI[i] } : obcy(p); s.set(x.id, { id: x.id, nick: x.nick }); } return [...s.values()]; };

  // FACEIT
  const JA = 'f-ja', MAPY = ['de_mirage', 'de_nuke', 'de_ancient', 'de_anubis', 'de_cache', 'de_overpass', 'de_dust2', 'de_inferno'];
  const F = [], tF = terminy(ileF, 145, teraz, r, 30e5);
  for (let i = 0; i < ileF; i++) {
    const t = Math.floor(tF[i]), win = r() < 0.52, mapa = w(MAPY), my = zestaw('f', 4, true), oni = zestaw('f', 5, false);
    const sc = [13, z(3, 11)], wyn = win ? sc : [sc[1], sc[0]], ro = sc[0] + sc[1];
    const st = (dobry) => { const k = Math.max(2, z(8, 20) + (dobry ? 4 : 0)), d = z(9, 19), hs = Math.floor(k * (0.3 + r() * 0.35)), en = z(0, 5), c1 = z(0, 2); return { Kills: `${k}`, Deaths: `${d}`, Assists: `${z(1, 9)}`, ADR: (k * 85 / ro + 20 + r() * 18).toFixed(1), Headshots: `${hs}`, 'Headshots %': `${Math.round(100 * hs / k)}`, MVPs: `${z(0, 5)}`, 'Double Kills': `${z(0, 5)}`, 'Triple Kills': `${z(0, 2)}`, 'Quadro Kills': `${r() < 0.12 ? 1 : 0}`, 'Penta Kills': `${r() < 0.02 ? 1 : 0}`, 'First Kills': `${z(0, 4)}`, 'Entry Count': `${en}`, 'Entry Wins': `${z(0, en)}`, '1v1Count': `${c1}`, '1v1Wins': `${z(0, c1)}`, '1v2Count': '1', '1v2Wins': r() < 0.2 ? '1' : '0', 'Utility Damage': `${z(0, 160)}`, 'Flash Count': `${z(2, 16)}`, 'Enemies Flashed': `${z(0, 14)}`, 'Sniper Kills': `${z(0, 5)}`, 'Pistol Kills': `${z(0, 4)}`, 'Knife Kills': '0', 'Zeus Kills': '0', Result: win ? '1' : '0' }; };
    const f = r() < 0.5, moja = f ? 'faction1' : 'faction2', obca = f ? 'faction2' : 'faction1', sklad = (l) => l.map((p) => ({ player_id: p.id, nickname: p.nick, game_skill_level: z(4, 8) }));
    const ja = { id: JA, nick: 'vvvelio' }, pol = (l, d) => l.map((p) => ({ player_id: p.id, nickname: p.nick, player_stats: st(d) }));
    const bez = i === 3, id = `1-mecz-${String(i).padStart(5, '0')}`;
    F.push({
      id, t, win, my, oni, mapa, bez,
      h: { match_id: id, game_id: 'cs2', competition_name: 'CS2 5v5 Queue', competition_type: 'matchmaking', region: 'EU', status: i === 10 ? 'cancelled' : 'finished', started_at: Math.floor(t / 1000) - 2400, finished_at: Math.floor(t / 1000), faceit_url: `https://www.faceit.com/{lang}/cs2/room/${id}`, results: { winner: win ? moja : obca, score: { faction1: +(win === f), faction2: +(win !== f) } }, teams: { faction1: { team_id: 't1', players: [] }, faction2: { team_id: 't2', players: [] } } },
      d: { match_id: id, started_at: Math.floor(t / 1000) - 2400, finished_at: Math.floor(t / 1000), voting: { map: { pick: [mapa], entities: MAPY.slice(0, 7).map((n) => ({ class_name: n, name: n.slice(3), image_lg: `https://assets.faceit-cdn.net/${n}_lg.jpg`, image_sm: `https://assets.faceit-cdn.net/${n}_sm.jpg` })) } }, teams: { [moja]: { faction_id: 'tm', name: 'team_vvvelio', roster: sklad([ja, ...my]), stats: { rating: z(1200, 1500), winProbability: 0.5 } }, [obca]: { faction_id: 'to', name: 'team_x', roster: sklad(oni), stats: { rating: z(1200, 1500), winProbability: 0.5 } } } },
      s: bez ? null : { rounds: [{ round_stats: { Map: mapa, Rounds: `${ro}`, Score: `${wyn.join(' / ')}` }, teams: [{ team_id: 'to', team_stats: { 'Final Score': `${wyn[1]}`, 'Team Win': win ? '0' : '1' }, players: pol(oni, !win) }, { team_id: 'tm', team_stats: { 'Final Score': `${wyn[0]}`, 'Team Win': win ? '1' : '0' }, players: pol([ja, ...my], win) }] }] },
    });
  }

  // LoL
  const POZ = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
  const CH = { TOP: ['Garen', 'Darius', 'Camille', 'Kennen', 'Kayle', 'Aatrox', 'KSante'], JUNGLE: ['Kayn', 'LeeSin', 'Vi', 'Graves', 'Viego'], MIDDLE: ['Katarina', 'Ahri', 'Syndra', 'Yasuo', 'Zed', 'Viktor', 'Orianna'], BOTTOM: ['Kaisa', 'Yunara', 'Vayne', 'Jinx', 'Caitlyn', 'Ezreal'], UTILITY: ['Karma', 'Thresh', 'Nautilus', 'Lulu', 'Leona'] };
  const L = ileL.map((ile, ki) => {
    const glowna = ki ? ['BOTTOM', ['Kaisa', 'Yunara', 'Vayne']] : ['MIDDLE', ['Katarina', 'Ahri']], out = [], plat = ki ? 'EUN1' : 'EUW1', nr0 = ki === 2 ? 9000 : 1000, tL = terminy(ile, 400, teraz, r, 28e5);
    for (let i = 0; i < ile; i++) {
      const t = Math.floor(tL[i]), win = r() < (ki ? 0.49 : 0.53), poz = r() < 0.75 ? glowna[0] : w(POZ), q = r() < 0.7 ? 420 : w([440, 400, 450, 490, 0, 450]), aram = q === 450, remake = i === 5, czas = remake ? 190 : z(1100, 2500);
      const my = zestaw('l' + ki, 4, true), oni = zestaw('l' + ki, 5, false), zajete = new Set();
      const champ = (p) => { const pula = aram ? Object.values(CH).flat() : CH[p]; for (;;) { const c = w(pula); if (!zajete.has(c)) { zajete.add(c); return c; } } };
      const mch = !aram && poz === glowna[0] ? w(glowna[1]) : champ(poz); zajete.add(mch);
      const u = (o, p, tid, w2, ch) => ({ puuid: o.id + 'x'.repeat(20), riotIdGameName: o.nick, riotIdTagline: o.tag || 'EUNE', championName: ch || champ(p), championId: 1, teamPosition: aram ? '' : p, teamId: tid, win: w2, kills: z(0, 14), deaths: z(1, 11), assists: z(0, 16), champLevel: z(11, 18), totalMinionsKilled: p === 'UTILITY' ? z(10, 40) : z(90, 260), neutralMinionsKilled: p === 'JUNGLE' ? z(80, 160) : z(0, 20), goldEarned: z(7000, 17000), totalDamageDealtToChampions: z(7000, 38000), totalDamageTaken: z(9000, 35000), visionScore: z(8, 60), item0: 3006, item1: 6672, item2: 3031, item3: 0, item4: 0, item5: 0, item6: 3340, doubleKills: z(0, 2), tripleKills: r() < 0.1 ? 1 : 0, quadraKills: 0, pentaKills: r() < 0.01 ? 1 : 0, gameEndedInEarlySurrender: remake, challenges: { soloKills: z(0, 3), laneMinionsFirst10Minutes: z(40, 85) }, perks: { styles: [] } });
      const inne = POZ.filter((p) => p !== poz), ja = { id: `lja${ki}`, nick: MOJE[ki][0], tag: MOJE[ki][1] };
      const ps = [...my.map((o, n) => u(o, inne[n], 100, win)), u(ja, poz, 100, win, mch), ...oni.map((o, n) => u(o, POZ[n], 200, !win))];
      out.push({ id: `${plat}_${nr0 + i}`, t, win, q, my, oni, poz, mch, liczy: q !== 0 && !remake, aram, ps, m: { metadata: { matchId: `${plat}_${nr0 + i}` }, info: { gameCreation: t - czas * 1000 - 6e4, gameStartTimestamp: t - czas * 1000, gameEndTimestamp: t, gameDuration: czas, queueId: q, mapId: aram ? 12 : 11, gameMode: aram ? 'ARAM' : 'CLASSIC', gameType: q ? 'MATCHED_GAME' : 'CUSTOM_GAME', gameVersion: '16.24.1.1', participants: ps, teams: [{ teamId: 100, win, bans: [], objectives: { baron: { kills: 1 } } }, { teamId: 200, win: !win, bans: [], objectives: {} }] } } });
    }
    return out;
  });
  return { F, L };
}

export function serwer(s, opcje = {}) {
  const licznik = { razem: 0, r429: 0 };
  const srv = http.createServer(async (q, o) => {
    if (opcje.opoznienie) await new Promise((r) => setTimeout(r, opcje.opoznienie));
    const u = new URL(q.url, 'http://x'), p = u.pathname, g = (k, d) => Number(u.searchParams.get(k) ?? d);
    const daj = (kod, x, h = {}) => { o.writeHead(kod, { 'content-type': 'application/json', ...h }); o.end(JSON.stringify(x)); };
    licznik.razem++;
    if (opcje.r429 && licznik.razem % opcje.r429 === 0) { licznik.r429++; return daj(429, {}, { 'retry-after': '1' }); }
    if (opcje.r500 && licznik.razem % opcje.r500 === 0) return daj(500, {});
    const lolowe = p.startsWith('/lol') || p.startsWith('/riot');
    if (lolowe ? q.headers['x-riot-token'] !== 'riot-ok' : q.headers.authorization !== 'Bearer faceit-ok') return daj(lolowe ? 403 : 401, {});
    let m;
    if (p === '/players' || p === '/players/f-ja') return daj(200, { player_id: 'f-ja', nickname: 'vvvelio', country: 'pl', avatar: '', faceit_url: 'https://www.faceit.com/{lang}/players/vvvelio', games: { cs2: { faceit_elo: opcje.elo || 1348, skill_level: 6, region: 'EU' } } });
    if ((m = p.match(/^\/players\/(f-[^/]+)$/)) && m[1] !== 'f-ja') { const zly = /[13579]$/.test(m[1]); return daj(200, { player_id: m[1], nickname: m[1], avatar: zly ? 'https://zly.example/x.png' : `https://distribution.faceit-cdn.net/images/${m[1]}.jpg`, games: { cs2: { faceit_elo: 1600, skill_level: 8 } } }); }
    if (p === '/players/f-ja/stats/cs2') return daj(200, { lifetime: { Matches: '315' }, segments: [] });
    if (p === '/players/f-ja/history') { if (g('offset', 0) > 1000 || g('limit', 20) > 100) return daj(400, {}); const od = g('from', Date.now() / 1000 - 30 * 86400), l = s.F.map((x) => x.h).filter((h) => h.finished_at >= od && h.finished_at <= g('to', 1e12)).reverse(); return daj(200, { items: l.slice(g('offset', 0), g('offset', 0) + g('limit', 20)) }); }
    if ((m = p.match(/^\/matches\/([^/]+)(\/stats)?$/))) { const x = s.F.find((y) => y.id === m[1]); const w = x && (m[2] ? x.s : x.d); return w ? daj(200, w) : daj(404, {}); }
    if ((m = p.match(/by-riot-id\/(\w+)\/(\w+)$/))) { const i = MOJE.findIndex(([n, t]) => n === m[1] && t === m[2]); return i < 0 ? daj(404, {}) : daj(200, { puuid: `lja${i}` + 'x'.repeat(20), gameName: m[1], tagLine: m[2] }); }
    if (p.includes('/summoner/')) return daj(200, { profileIconId: 29, summonerLevel: p.includes('lja1') ? 672 : 180 });
    if (p.includes('/league/')) return daj(200, p.includes('lja1') ? [{ queueType: 'RANKED_SOLO_5x5', tier: 'EMERALD', rank: 'IV', leaguePoints: 0, wins: 167, losses: 176 }] : [{ queueType: 'RANKED_SOLO_5x5', tier: 'PLATINUM', rank: 'I', leaguePoints: 13, wins: 58, losses: 54 }]);
    if (p.includes('/champion-mastery/')) return daj(200, [{ championId: 55, championLevel: 30, championPoints: 312000, lastPlayTime: 1 }]);
    if ((m = p.match(/by-puuid\/lja(\d)x+\/ids$/))) return daj(200, s.L[+m[1]].map((x) => x.id).reverse().slice(g('start', 0), g('start', 0) + g('count', 20)), { 'x-app-rate-limit': '5000:1' });
    if ((m = p.match(/^\/lol\/match\/v5\/matches\/(\w+)$/))) { const x = s.L.flat().find((y) => y.id === m[1]); if (opcje.brak?.includes(m[1])) return daj(404, {}); return x ? daj(200, x.m) : daj(404, {}); }
    daj(404, {});
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}`, srv, licznik, opcje })));
}
