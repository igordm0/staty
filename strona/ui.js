// Wspólne klocki: formatowanie, ikony, pierścienie, paski, wykresy, tabela.
import * as L from './licz.js';

export const STALI = { cs: new Map(), lol: new Map() }; // znajomi: co najmniej kilka wspólnych meczów
export const D = { cs: null, lol: null, pelne: {}, szczegoly: null };
export const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const data = (o) => { const f = new Intl.DateTimeFormat('pl-PL', { timeZone: 'Europe/Warsaw', ...o }); return (t) => f.format(t); };
export const fDzien = data({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), fKrotko = data({ day: 'numeric', month: 'short', year: 'numeric' }), fGodz = data({ hour: '2-digit', minute: '2-digit' });
export const fMies = data({ month: 'long', year: 'numeric' }), fTyg = data({ weekday: 'long' }), fH = data({ hour: 'numeric', hourCycle: 'h23' }), fMc = data({ month: 'short' }), fDM = data({ day: 'numeric', month: 'short' });
export const fKlucz = (() => { const f = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' }); return (t) => f.format(t); })();
export const l = (v, m = 0) => (v == null ? '–' : v.toLocaleString('pl-PL', { minimumFractionDigits: m, maximumFractionDigits: m }));
export const pc = (v, m = 0) => (v == null ? '–' : l(v * 100, m) + '%');
export const odm = (n, a, b, c) => { const d = n % 10, s = n % 100; return n === 1 ? a : d >= 2 && d <= 4 && (s < 12 || s > 14) ? b : c; };
export const mecze = (n) => `${l(n)} ${odm(n, 'mecz', 'mecze', 'meczów')}`;
export const wygr = (n) => `${l(n)} ${odm(n, 'wygrana', 'wygrane', 'wygranych')}`;
export const por = (n) => `${l(n)} ${odm(n, 'porażka', 'porażki', 'porażek')}`;
export const czas = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, '0')}`;
export const duza = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const mapa = (m) => duza(String(m || 'nieznana').replace(/^(de|cs|ar)_/, '').replace(/^dust2$/, 'Dust 2').replace(/_/g, ' '));
export const wl = (b) => `${l(b.w)}–${l(b.l)}`;
export const barwa = (wr, m = 0) => { const x = wr == null ? 50 : +(wr * 100).toFixed(m); return x > 50 ? 'w' : x < 50 ? 'l' : ''; }; // liczy się to, co widać: „50%” jest zawsze neutralne
export const krotkiNick = (n) => String(n || '?').split('#')[0];

export const POZ = { TOP: 'Top', JUNGLE: 'Jungle', MIDDLE: 'Mid', BOTTOM: 'ADC', UTILITY: 'Support' };
export const TRYB = { solo: 'Solo/Duo', flex: 'Flex', piatki: 'Ranked 5s', norm: 'Normalne', aram: 'ARAM', arena: 'Arena', clash: 'Clash', urf: 'URF', inne: 'Inne' };
export const KOLEJKA = { RANKED_SOLO_5x5: 'Solo/Duo', RANKED_FLEX_SR: 'Flex' };

/* ---------- oficjalne grafiki Riota (Data Dragon) ---------- */
const DDR = 'https://ddragon.leagueoflegends.com/cdn', v = () => D.lol?.dd?.w;
const plik = (ch) => encodeURIComponent(ch === 'FiddleSticks' ? 'Fiddlesticks' : ch);
export const champ = (ch) => D.lol.dd.ch?.[ch]?.[0] || String(ch).replace(/([a-z])([A-Z])/g, '$1 $2');
export const url = {
  champ: (ch) => `${DDR}/${v()}/img/champion/${plik(ch)}.png`, splash: (ch) => `${DDR}/img/champion/splash/${plik(ch)}_0.jpg`, karta: (ch) => `${DDR}/img/champion/loading/${plik(ch)}_0.jpg`,
  mapa: (m, maly) => D.cs?.mapy?.[m]?.[maly ? 'm' : 'd'] || '', // zdjęcia map z pokoju meczu na FACEIT
  item: (i) => `${DDR}/${v()}/img/item/${+i}.png`, ikona: (i) => `${DDR}/${v()}/img/profileicon/${+i}.png`,
};
export const img = (src, kl = '', r = 32, tyt = '') => `<img class="${kl}" src="${e(src)}" width="${r}" height="${r}" loading="lazy" alt=""${tyt ? ` title="${e(tyt)}"` : ''}>`;
export const iChamp = (ch, r = 32, kl = 'ich') => img(url.champ(ch), kl, r, champ(ch));
export const iMapa = (m, kl = 'tl') => (url.mapa(m) ? `<img class="${kl}" src="${e(url.mapa(m))}" alt="" loading="lazy">` : '');
export const iItem = (i, r = 28) => (i ? img(url.item(i), 'iit', r, D.lol.dd.it?.[i]?.[0] || '') : `<i class="iit pusty" style="width:${r}px;height:${r}px"></i>`);
export const iCzar = (i, r = 20) => { const c = D.lol.dd.cz?.[i]; return c ? img(`${DDR}/${v()}/img/spell/${e(c[0])}.png`, 'icz', r, c[1]) : `<i class="icz pusty" style="width:${r}px;height:${r}px"></i>`; };
export const iRuna = (i, r = 22) => { const c = D.lol.dd.ru?.[i]; return c ? img(`${DDR}/img/${c[0]}`, 'iru', r, c[1]) : `<i class="iru pusty" style="width:${r}px;height:${r}px"></i>`; };
// Rola jako kawałek mapy: podświetlona linia, po której się gra.
const LINIE = { TOP: 'M4 17V4h13', MIDDLE: 'M4.5 15.500 15.500 4.500', BOTTOM: 'M3 16h13V3', JUNGLE: 'M5.500 7.500l3 3M11.500 9.500l3 3', UTILITY: 'M10 16.500c-4-2.500-5.500-5-5.500-8L10 5l5.500 3.500c0 3-1.500 5.500-5.500 8z' };
export const iRola = (p, r = 20) => `<svg class="irola" width="${r}" height="${r}" viewBox="0 0 20 20" aria-hidden="true"><rect x="1.500" y="1.500" width="17" height="17" rx="3"/><path d="${LINIE[p] || 'M4 17V4h13M4.500 15.500 15.500 4.500M3 16h13V3'}"/></svg>`;

const TIER = { IRON: '#8a7f7a', BRONZE: '#b87a4b', SILVER: '#a9bac4', GOLD: '#e0ad4a', PLATINUM: '#3fc1b0', EMERALD: '#34c776', DIAMOND: '#7b93ff', MASTER: '#b86bff', GRANDMASTER: '#ff5b5b', CHALLENGER: '#7fdcff' };
const LVL = ['#d8d8d8', '#d8d8d8', '#4fd05a', '#4fd05a', '#ffc72c', '#ffc72c', '#ffc72c', '#ffc72c', '#ff7a2f', '#ff7a2f', '#ff3d3d'];
export const odznaka = (lvl, r = 28) => (lvl > 0 && LVL[lvl] ? `<span class="odz" style="--k:${LVL[lvl]};width:${r}px;height:${r}px;font-size:${Math.round(r * 0.46)}px" title="Poziom ${lvl}">${lvl}</span>` : '–');
export const kolorTier = (t) => TIER[t] || '#9aa';
const RZYM = { IV: '4', III: '3', II: '2', I: '1' };

// Pierścień rangi: łuk 270 stopni z postępem, w środku tekst albo obrazek.
export function pierscien({ r = 110, proc = 0, kolor = '#888', tekst = '', obraz = '', gr = 9 }) {
  const c = 50, R = 50 - gr / 2 - 1, ob = 2 * Math.PI * R, luk = ob * 0.75;
  return `<span class="pier" style="width:${r}px;height:${r}px"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="tlo" cx="${c}" cy="${c}" r="${R}" stroke-width="${gr}" stroke-dasharray="${luk} ${ob}" transform="rotate(135 50 50)"/><circle cx="${c}" cy="${c}" r="${R}" stroke="${kolor}" stroke-width="${gr}" stroke-dasharray="${Math.max(0.01, luk * Math.min(1, proc))} ${ob}" transform="rotate(135 50 50)"/></svg>${obraz ? `<img src="${e(obraz)}" alt="" width="${r}" height="${r}">` : ''}${tekst ? `<b>${e(tekst)}</b>` : ''}</span>`;
}

/* ---------- konta ---------- */
export function konto(id) {
  if (id === 'cs') {
    const p = D.cs.profil, g = p.gry?.cs2 || p.gry?.csgo, lvl = g?.lvl || (g?.elo ? L.lvlZElo(g.elo) : 0), od = L.FACEIT_PROGI[lvl - 1], doo = L.FACEIT_PROGI[lvl];
    return { id, gra: 'cs', gn: 'CS2 na FACEIT', nazwa: 'FACEIT', nick: p.nick, avatar: p.avatar, ms: D.cs.mecze, stan: D.cs.stan, kolor: LVL[lvl] || '#888', znak: lvl ? String(lvl) : '?', proc: g?.elo && doo ? (g.elo - od) / (doo - od) : g?.elo ? 1 : 0,
      ranga: g?.elo ? `Poziom ${lvl}` : 'Bez rangi', punkty: g?.elo ? `${l(g.elo)} elo` : '', od: g?.elo ? l(od) : '', doo: doo ? l(doo) : '', brak: doo && g?.elo ? `${l(doo - g.elo)} do poziomu ${lvl + 1}` : '', recznie: g?.kiedy };
  }
  const i = id === 'lol' ? 0 : +id.slice(3), k = D.lol.konta[i], p = k.profil, naj = (x) => x.rangi.find((r) => r.kolejka === 'RANKED_SOLO_5x5' && r.tier) || x.rangi.find((r) => r.tier);
  if (id === 'lol') return { id, gra: 'lol', gn: 'League of Legends', nazwa: 'LoL razem', nick: 'LoL razem', avatar: '', ms: D.lol.mecze, stan: k.stan, kolor: '#c8a45c', znak: String(D.lol.konta.length), proc: 1, ranga: '', punkty: '', od: '', doo: '', brak: '' };
  const r = naj(p), wys = r && ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(r.tier), nast = r && !wys ? L.lpTekst(L.rangaLp({ ...r, lp: 0 }) + 100).replace(/, .*/, '').replace(/\+.*/, '') : '';
  return { id, gra: 'lol', nr: i, gn: `League of Legends ${p.serwer}`, nazwa: `${p.nick}#${p.tag}`, serwer: p.serwer, nick: p.nick, tag: p.tag, avatar: p.ikona ? url.ikona(p.ikona) : '', poziom: p.poziom, ms: D.lol.mecze.filter((m) => m.k === i), stan: k.stan, rangi: p.rangi,
    kolor: r ? kolorTier(r.tier) : '#777', znak: r ? L.rangaTekst(r).charAt(0) + (wys ? '' : RZYM[r.div]) : '?', proc: r ? r.lp / 100 : 0, ranga: r ? `${L.rangaTekst(r)}` : 'Bez rangi', punkty: r ? `${r.lp} LP` : '', kolejka: r ? KOLEJKA[r.kolejka] || '' : '',
    od: r ? L.rangaTekst(r) : '', doo: nast, brak: nast ? `${100 - r.lp} LP do awansu` : '' };
}
// Kolejność kart w lobby: konta LoL i FACEIT, a suma kont LoL na środku.
export const KONTA = () => { const k = [...D.lol.konta.map((_, i) => 'lol' + i), 'cs']; if (D.lol.konta.length > 1) k.splice(Math.floor(k.length / 2), 0, 'lol'); return k; };
export const nazwaKonta = (i) => { const p = D.lol.konta[i].profil; return `${p.nick}#${p.tag}`; };
export const graKonta = (id) => (id === 'cs' ? 'cs' : 'lol');
export const nick = (gra, id) => D[gra].gracze[id] || '?';
export const ikonaGracza = (gra, id, r = 34) => { const i = gra === 'lol' ? D.lol.ikony?.[id] : D.cs.znajomi?.[id]?.[0]; return i ? img(gra === 'lol' ? url.ikona(i) : i, 'ig', r) : `<span class="ig lit" style="width:${r}px;height:${r}px;font-size:${Math.round(r * 0.42)}px">${e(krotkiNick(nick(gra, id)).charAt(0).toUpperCase())}</span>`; };

/* ---------- paski i kreski ---------- */
export const MALO = 5;
export const pasek = (b) => (b.wr == null ? '' : `<div class="tor"><i class="${barwa(b.wr) || 'r'}${b.n < MALO ? ' malo' : ''}" style="width:${(b.wr * 100).toFixed(1)}%"></i></div>`);
export const mini = (ms, ile = 12) => { const c = ms.slice(-ile); return `<svg class="mini" width="${c.length * 6}" height="22" role="img" aria-label="Ostatnie ${c.length}: ${c.map((m) => (m.w ? 'W' : 'P')).join(' ')}">${c.map((m, i) => `<rect class="${m.w ? 'w' : 'l'}" x="${i * 6}" y="${m.w ? 0 : 12}" width="4" height="10" rx="1"/>`).join('')}</svg>`; };
export const PASMA = {}, WYK = {};
export function pasmo(ms, klucz, opis = true) { PASMA[klucz] = { ms }; const b = L.bilans(ms); return `<div class="pasmo-ob"><div class="pasmo" data-pasmo="${klucz}" role="img" aria-label="Historia wyników: ${wygr(b.w)}, ${por(b.l)}"></div>${opis ? '<p class="opis" data-opis></p>' : ''}</div>`; }
export function rysujPasma() {
  for (const el of document.querySelectorAll('[data-pasmo]')) {
    const { ms } = PASMA[el.dataset.pasmo], W = el.clientWidth, H = el.clientHeight; if (!W || !ms.length) continue;
    const krok = Math.min(ms.length > 20 ? 12 : 20, Math.max(4, W / ms.length)), ile = Math.min(ms.length, Math.floor(W / krok)), cz = ms.slice(-ile), g = krok > 5 ? 2 : 1;
    el._cz = cz; el._krok = krok;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${cz.map((m, i) => `<rect class="${m.w ? 'w' : 'l'}" x="${(i * krok).toFixed(2)}" y="${m.w ? 1 : H / 2 + 1}" width="${(krok - g).toFixed(2)}" height="${H / 2 - 2}" rx="1"/>`).join('')}</svg>`;
    const op = el.parentElement.querySelector('[data-opis]'); if (op) op.textContent = (ile < ms.length ? `Ostatnie ${mecze(ile)}, ` : 'Wszystkie mecze ') + 'od najstarszego. W górę wygrana, w dół porażka. Kliknij, żeby otworzyć mecz.';
  }
}
export function wykres(klucz, { punkty, os, prog, dym, opis, h = 210 }) { WYK[klucz] = { punkty, os, prog, dym, h }; return `<div class="wyk" data-wyk="${klucz}" style="height:${h}px" role="img" aria-label="${e(opis)}"></div>`; }
export function rysujWykresy() {
  for (const el of document.querySelectorAll('[data-wyk]')) {
    const { punkty: P, os, prog, h: H } = WYK[el.dataset.wyk], W = el.clientWidth, y0 = 12, y1 = H - 26; if (!W) continue;
    let mn = Math.min(...P.map((p) => p.y), prog ?? Infinity), mx = Math.max(...P.map((p) => p.y), prog ?? -Infinity);
    const kr = os.kroki.find((k) => (mx - mn) / k <= 4) || os.kroki.at(-1);
    mn = Math.floor(mn / kr) * kr; mx = Math.ceil(mx / kr) * kr; if (mn === mx) { mn -= kr; mx += kr; }
    const kreski = []; for (let x = mn; x <= mx + kr / 1e3; x += kr) kreski.push(x);
    const et = kreski.map(os.f), x0 = Math.max(...et.map((t) => t.length)) * 7.4 + 12, x1 = W - 58, X = (i) => (P.length > 1 ? x0 + (i / (P.length - 1)) * (x1 - x0) : (x0 + x1) / 2), Y = (x) => y1 - ((x - mn) / (mx - mn)) * (y1 - y0);
    el._x = { x0, x1, X, Y }; const o = P.at(-1), pkt = P.map((p, i) => `${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${kreski.map((x, i) => `<line class="siatka" x1="${x0}" x2="${x1}" y1="${Y(x)}" y2="${Y(x)}"/><text x="${x0 - 9}" y="${Y(x) + 4.5}" text-anchor="end">${et[i]}</text>`).join('')}
      <polygon class="pole" points="${X(0)},${y1} ${pkt} ${X(P.length - 1)},${y1}"/>${prog != null ? `<line class="prog" x1="${x0}" x2="${x1}" y1="${Y(prog)}" y2="${Y(prog)}"/>` : ''}<polyline class="linia" points="${pkt}"/>
      <circle cx="${X(P.length - 1)}" cy="${Y(o.y)}" r="4.5"/><text class="koniec" x="${X(P.length - 1) + 9}" y="${Y(o.y) + 4.5}">${(os.fk || os.f)(o.y)}</text>
      <text x="${x0}" y="${H - 6}">${fKrotko(P[0].t)}</text><text x="${x1}" y="${H - 6}" text-anchor="end">${fKrotko(o.t)}</text><g class="ruch" visibility="hidden"><line class="kursor" y1="${y0}" y2="${y1}"/><circle r="4.5"/></g></svg>`;
  }
}

/* ---------- tabela z sortowaniem ---------- */
export function tabela(A, { id, kol, wiersze, sort, ile = 0, kl = '' }) {
  const stala = sort === '-', [sk, kier] = (A.f['s' + id] || sort).split('.'), po = !stala && (kol.find((k) => k.k === sk) || kol.find((k) => k.v));
  const w = stala ? wiersze : [...wiersze].sort((a, b) => { const x = po.v(a), y = po.v(b); if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y, 'pl') : x - y) * (kier === 'r' ? 1 : -1) || (b.n || 0) - (a.n || 0); });
  const lim = ile && !A.f['w' + id] ? ile : Infinity;
  const gl = kol.map((k) => (k.pas ? '<th class="pas" scope="col"><span>50%</span></th>' : `<th scope="col" class="${k.kl || ''}"${!stala && k.k === po.k ? ` aria-sort="${kier === 'r' ? 'ascending' : 'descending'}"` : ''}>${k.v && !stala ? `<button data-sort="${id}" data-k="${k.k}" data-t="${k.txt || k.rosn ? 'r' : 'm'}">${k.n}</button>` : k.n}</th>`)).join('');
  const cialo = w.slice(0, lim).map((x) => `<tr${x.href ? ` data-href="${e(x.href)}"` : ''}>${kol.map((k) => (k.pas ? `<td class="pas" aria-hidden="true">${pasek(x)}</td>` : `<td class="${k.kl || ''}">${k.h(x)}</td>`)).join('')}</tr>`).join('');
  return `<div class="przew"><table class="${kl}"><thead><tr>${gl}</tr></thead><tbody>${cialo}</tbody></table></div>${w.length > lim ? `<button class="wiecej" data-wiecej="w${id}">Pokaż wszystkie (${l(w.length)})</button>` : ''}`;
}
export const KOL = {
  naz: (n, h, v) => ({ k: 'naz', n, txt: 1, v: v || ((w) => String(w.naz)), h }), pas: { pas: 1 },
  wr: { k: 'wr', n: 'Winrate', v: (w) => w.wr, h: (w) => `<b class="${w.n < MALO ? '' : barwa(w.wr)}">${pc(w.wr)}</b>` }, wl: { k: 'wl', n: 'Bilans', v: (w) => w.w - w.l, h: wl }, n: { k: 'n', n: 'Mecze', v: (w) => w.n, h: (w) => l(w.n) },
  forma: { k: 'fo', n: 'Ostatnie 12', kl: 's2', v: (w) => L.suma(w.ms.slice(-12), (m) => m.w) / Math.min(12, w.ms.length), h: (w) => mini(w.ms) }, ost: { k: 'ost', n: 'Ostatnio', kl: 's3', v: (w) => w.ost, h: (w) => fKrotko(w.ost) },
};
export const zBilansem = (g) => [...g].map(([naz, ms]) => ({ naz, ms, ...L.bilans(ms), ost: ms.at(-1).t }));
export const poIlosci = (g) => zBilansem(g).sort((a, b) => b.n - a.n);
export const mala = (A, n, wiersze) => tabela(A, { id: 'x', sort: '-', kl: 'mala', kol: [{ k: 'k', n, h: (w) => `<span class="nz">${w.ik || ''}<span>${e(w.naz)}</span></span>` }, KOL.pas, KOL.wr, KOL.wl], wiersze: wiersze.filter((w) => w.n) });
