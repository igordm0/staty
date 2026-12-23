import * as L from './licz.js';

const $ = (s, o = document) => o.querySelector(s);
const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const TZ = 'Europe/Warsaw';
const data = (o) => { const f = new Intl.DateTimeFormat('pl-PL', { timeZone: TZ, ...o }); return (t) => f.format(t); };
const fDzien = data({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), fKrotko = data({ day: 'numeric', month: 'short', year: 'numeric' }), fGodz = data({ hour: '2-digit', minute: '2-digit' });
const fKlucz = data({ year: 'numeric', month: '2-digit', day: '2-digit' }), fMies = data({ month: 'long', year: 'numeric' }), fTyg = data({ weekday: 'long' }), fH = data({ hour: 'numeric', hourCycle: 'h23' });
const l = (v, m = 0) => (v == null ? '–' : v.toLocaleString('pl-PL', { minimumFractionDigits: m, maximumFractionDigits: m }));
const pc = (v, m = 0) => (v == null ? '–' : l(v * 100, m) + '%');
const odm = (n, a, b, c) => { const d = n % 10, s = n % 100; return n === 1 ? a : d >= 2 && d <= 4 && (s < 12 || s > 14) ? b : c; };
const mecze = (n) => `${l(n)} ${odm(n, 'mecz', 'mecze', 'meczów')}`;
const wygr = (n) => `${l(n)} ${odm(n, 'wygrana', 'wygrane', 'wygranych')}`;
const por = (n) => `${l(n)} ${odm(n, 'porażka', 'porażki', 'porażek')}`;
const czas = (s) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
const duza = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const mapa = (m) => duza(String(m || 'nieznana').replace(/^(de|cs|ar)_/, '').replace(/^dust2$/, 'Dust 2').replace(/_/g, ' '));

const D = { cs: null, lol: null };
const POZ = { TOP: 'Top', JUNGLE: 'Jungle', MIDDLE: 'Mid', BOTTOM: 'ADC', UTILITY: 'Support' };
const TRYB = { solo: 'Solo/Duo', flex: 'Flex', norm: 'Normalne', aram: 'ARAM', clash: 'Clash', arena: 'Arena', inne: 'Inne' };
const KOLEJKA = { RANKED_SOLO_5x5: 'Solo/Duo', RANKED_FLEX_SR: 'Flex' };
const ZAKL = {
  cs: [['', 'Ogólnie'], ['gracze', 'Gracze'], ['mapy', 'Mapy'], ['mecze', 'Mecze'], ['rekordy', 'Rekordy']],
  lol: [['', 'Ogólnie'], ['gracze', 'Gracze'], ['championi', 'Championi'], ['kontry', 'Kontry'], ['mecze', 'Mecze'], ['rekordy', 'Rekordy']],
};

/* ---------- adres i filtry: wszystko siedzi w linku, więc każdy widok da się wysłać ---------- */
function czytajAdres() {
  const [p, q] = location.hash.replace(/^#\/?/, '').split('?'), [gra = '', widok = '', ...id] = p.split('/');
  return { gra: gra === 'cs' || gra === 'lol' ? gra : '', widok, id: decodeURIComponent(id.join('/')), f: Object.fromEntries(new URLSearchParams(q || '')) };
}
let A = czytajAdres();
const DZIEDZICZ = ['okres', 'konto', 'tryb'];
function adres(gra, widok = '', id = '', f = {}) {
  const dz = gra === A.gra ? Object.fromEntries(DZIEDZICZ.filter((k) => A.f[k]).map((k) => [k, A.f[k]])) : {};
  const q = new URLSearchParams(Object.entries({ ...dz, ...f }).filter(([, v]) => v !== '' && v != null)).toString();
  return `#/${[gra, widok, id === '' ? '' : encodeURIComponent(id)].filter((x) => x !== '').join('/')}${q ? '?' + q : ''}`;
}
const zmien = (zm) => { const f = { ...A.f, ...zm }; history.replaceState(null, '', adres(A.gra, A.widok, A.id, f)); A = czytajAdres(); rysuj(false); };

function wybrane() {
  const od = { 7: 7, 30: 30, 90: 90, 365: 365 }[A.f.okres];
  const t0 = od ? Date.now() - od * 864e5 : 0;
  let ms = D[A.gra].mecze;
  if (t0) ms = ms.filter((m) => m.t >= t0);
  if (A.gra === 'lol') { if (A.f.konto) ms = ms.filter((m) => m.k === +A.f.konto); if (A.f.tryb) ms = ms.filter((m) => (A.f.tryb === 'rank' ? m.tr === 'solo' || m.tr === 'flex' : m.tr === A.f.tryb)); }
  return ms;
}
const wybor = (nazwa, opcje, domysl = '') => `<div class="wybor" role="group">${opcje.map(([v, n]) => `<button data-f="${nazwa}" data-v="${v}" aria-pressed="${(A.f[nazwa] || domysl) === String(v)}">${n}</button>`).join('')}</div>`;
const lista = (nazwa, opis, opcje, domysl = '') => `<select data-s="${nazwa}" aria-label="${opis}">${opcje.map(([v, n]) => `<option value="${v}"${(A.f[nazwa] || domysl) === String(v) ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
function filtry(dodatek = '') {
  const okres = wybor('okres', [['', 'Całość'], [90, '90 dni'], [30, '30 dni'], [7, '7 dni']]);
  if (A.gra === 'cs') return `<div class="filtry">${okres}${dodatek}</div>`;
  const s = new Set(D.lol.mecze.map((m) => m.tr));
  const tryby = [['', 'Wszystkie tryby'], ['rank', 'Tylko rankedy'], ...Object.entries(TRYB).filter(([k]) => s.has(k))];
  return `<div class="filtry">${okres}${wybor('konto', [['', 'Oba konta'], ...D.lol.konta.map((k, i) => [i, k.profil.serwer])])}${lista('tryb', 'Tryb gry', tryby)}${dodatek}</div>`;
}

/* ---------- klocki ---------- */
const ikona = (ch, kl = '') => { const w = D.lol.wersja; return w ? `<img ${kl} src="https://ddragon.leagueoflegends.com/cdn/${w}/img/champion/${encodeURIComponent(ch === 'FiddleSticks' ? 'Fiddlesticks' : ch)}.png" alt="" loading="lazy" width="32" height="32">` : ''; };
const champ = (ch) => D.lol.championi[ch]?.n || String(ch).replace(/([a-z])([A-Z])/g, '$1 $2');
const nick = (gra, id) => D[gra].gracze[id] || '?';
const nickHtml = (gra, id) => { const [n, ...t] = nick(gra, id).split('#'); return `<a class="nz" href="${e(adres(gra, 'gracz', nick(gra, id)))}">${e(n)}</a>${gra === 'lol' && t.length ? ` <small style="display:inline">#${e(t.join('#'))}</small>` : ''}`; };
const MALO = 5;
function pasek(b) { // długość paska to winrate, kolor mówi, po której stronie 50% jest
  if (b.wr == null) return '<td class="pas"></td>';
  return `<td class="pas" aria-hidden="true"><div class="tor"><i class="${b.wr > 0.5 ? 'w' : b.wr < 0.5 ? 'l' : 'r'}${b.n < MALO ? ' malo' : ''}" style="width:${(b.wr * 100).toFixed(1)}%"></i></div></td>`;
}
// Ostatnie 12 wyników: kreska w górę to wygrana, w dół porażka.
const mini = (ms) => { const c = ms.slice(-12); return `<svg class="mini" width="${c.length * 6}" height="22" role="img" aria-label="Ostatnie ${c.length}: ${c.map((m) => (m.w ? 'W' : 'P')).join(' ')}">${c.map((m, i) => `<rect class="${m.w ? 'w' : 'l'}" x="${i * 6}" y="${m.w ? 0 : 12}" width="4" height="10" rx="1"/>`).join('')}</svg>`; };
const wl = (b) => `${l(b.w)}–${l(b.l)}`;

// Tabela z sortowaniem. kol: {k, n, v: wartość do sortowania, h: html, kl}. Kolumna {pas:true} to pasek winrate.
function tabela({ id, kol, wiersze, sort, ile = 0, kl = '' }) {
  const [sk, kier] = (A.f['s' + id] || sort).split('.');
  const po = kol.find((k) => k.k === sk) || kol.find((k) => k.v);
  const por = [...wiersze].sort((a, b) => { const x = po.v(a), y = po.v(b); if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y, 'pl') : x - y) * (kier === 'r' ? 1 : -1) || (b.n || 0) - (a.n || 0); });
  const lim = ile && !A.f['w' + id] ? ile : Infinity;
  const gl = kol.map((k) => k.pas ? '<th class="pas" scope="col">50%</th>' : `<th scope="col" class="${k.kl || ''}"${k.k === po.k ? ` aria-sort="${kier === 'r' ? 'ascending' : 'descending'}"` : ''}>${k.v && sort !== '-' ? `<button data-sort="${id}" data-k="${k.k}" data-t="${k.txt ? 'r' : 'm'}">${k.n}</button>` : k.n}</th>`).join('');
  const cialo = por.slice(0, lim).map((w) => `<tr>${kol.map((k) => (k.pas ? pasek(w) : `<td class="${k.kl || ''}">${k.h(w)}</td>`)).join('')}</tr>`).join('');
  return `<div class="przew"><table class="${kl}"><thead><tr>${gl}</tr></thead><tbody>${cialo}</tbody></table></div>${por.length > lim ? `<button class="wiecej" data-wiecej="w${id}">Pokaż wszystkie (${l(por.length)})</button>` : ''}`;
}
const KOL = {
  naz: (n, h, v) => ({ k: 'naz', n, txt: 1, v: v || ((w) => String(w.naz)), h }),
  pas: { pas: 1 },
  wr: { k: 'wr', n: 'Winrate', v: (w) => w.wr, h: (w) => `<b>${pc(w.wr)}</b>` },
  wl: { k: 'wl', n: 'Bilans', v: (w) => w.w - w.l, h: wl },
  n: { k: 'n', n: 'Mecze', v: (w) => w.n, h: (w) => l(w.n) },
  forma: { k: 'fo', n: 'Ostatnie 12', kl: 'sz s2', v: (w) => L.suma(w.ms.slice(-12), (m) => m.w) / Math.min(12, w.ms.length), h: (w) => mini(w.ms) },
  ost: { k: 'ost', n: 'Ostatnio', kl: 'sz s3', v: (w) => w.ost, h: (w) => fKrotko(w.ost) },
};
const zBilansem = (g) => [...g].map(([naz, ms]) => ({ naz, ms, ...L.bilans(ms), ost: ms.at(-1).t }));
// Prosta tabela winrate w stałej kolejności (np. dni tygodnia).
const stala = (n, wiersze, link) => tabela({ id: 'x', sort: '-', kol: [{ k: 'k', n, v: (w) => -w.kol, h: (w) => (link ? `<a class="nz" href="${e(link(w))}">${e(w.naz)}</a>` : `<span class="nz">${e(w.naz)}</span>`) }, KOL.pas, KOL.wr, KOL.wl], wiersze: wiersze.filter((w) => w.n).map((w, i) => ({ kol: i, ...w })) });

function pasmo(ms, klucz) { return `<div class="pasmo" data-pasmo="${klucz}" role="img" aria-label="Historia wyników: ${wygr(L.bilans(ms).w)}, ${por(L.bilans(ms).l)}. Pełna lista jest w zakładce Mecze."></div>`; }
const PASMA = {};
function rysujPasma() {
  for (const el of document.querySelectorAll('[data-pasmo]')) {
    const { ms } = PASMA[el.dataset.pasmo], W = el.clientWidth, H = el.clientHeight;
    const krok = Math.min(10, Math.max(4, W / ms.length)), ile = Math.min(ms.length, Math.floor(W / krok)), cz = ms.slice(-ile), g = krok > 5 ? 2 : 1;
    el._cz = cz; el._krok = krok;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${cz.map((m, i) => `<rect class="${m.w ? 'w' : 'l'}" x="${(i * krok).toFixed(2)}" y="${m.w ? 2 : H / 2 + 1}" width="${(krok - g).toFixed(2)}" height="${H / 2 - 3}" rx="${Math.min(2, (krok - g) / 2)}"/>`).join('')}<line x1="0" x2="${Math.min(W, ile * krok)}" y1="${H / 2}" y2="${H / 2}"/></svg>`;
    const op = el.parentElement.querySelector('[data-opis]');
    if (op) op.textContent = (ile < ms.length ? `Ostatnie ${mecze(ile)}, ` : 'Wszystkie mecze ') + 'od najstarszego. Kreska w górę to wygrana, w dół porażka. Kliknij, żeby otworzyć mecz.';
  }
}

const WYK = {};
function wykres(klucz, { punkty, os, prog, dym, opis }) { WYK[klucz] = { punkty, os, prog, dym }; return `<div class="wyk" data-wyk="${klucz}" role="img" aria-label="${e(opis)}"></div>`; }
function rysujWykresy() {
  for (const el of document.querySelectorAll('[data-wyk]')) {
    const { punkty: P, os, prog } = WYK[el.dataset.wyk], W = el.clientWidth, H = 220, y0 = 12, y1 = H - 26;
    let mn = Math.min(...P.map((p) => p.y), prog ?? Infinity), mx = Math.max(...P.map((p) => p.y), prog ?? -Infinity);
    const kr = os.kroki.find((k) => (mx - mn) / k <= 4) || os.kroki.at(-1);
    mn = Math.floor(mn / kr) * kr; mx = Math.ceil(mx / kr) * kr; if (mn === mx) { mn -= kr; mx += kr; }
    const kreski = []; for (let v = mn; v <= mx + kr / 1e3; v += kr) kreski.push(v);
    const et = kreski.map(os.f), x0 = Math.max(...et.map((t) => t.length)) * 7.3 + 10, x1 = W - 52;
    const X = (i) => (P.length > 1 ? x0 + (i / (P.length - 1)) * (x1 - x0) : (x0 + x1) / 2), Y = (v) => y1 - ((v - mn) / (mx - mn)) * (y1 - y0);
    el._x = { x0, x1, X, Y, H };
    const o = P.at(-1);
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${kreski.map((v, i) => `<line class="siatka" x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${x0 - 9}" y="${Y(v) + 4.5}" text-anchor="end">${et[i]}</text>`).join('')}
      ${prog != null ? `<line class="prog" x1="${x0}" x2="${x1}" y1="${Y(prog)}" y2="${Y(prog)}"/>` : ''}
      <polyline class="linia" points="${P.map((p, i) => `${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ')}"/>
      <circle cx="${X(P.length - 1)}" cy="${Y(o.y)}" r="4.5"/><text class="koniec" x="${X(P.length - 1) + 9}" y="${Y(o.y) + 4.5}">${os.f(o.y)}</text>
      <text x="${x0}" y="${H - 6}">${fKrotko(P[0].t)}</text><text x="${x1}" y="${H - 6}" text-anchor="end">${fKrotko(o.t)}</text>
      <g class="ruch" visibility="hidden"><line class="kursor" y1="${y0}" y2="${y1}"/><circle r="4.5"/></g></svg>`;
  }
}

/* ---------- mecze ---------- */
const wynikCs = (m) => (m.s ? `${m.s[0]}:${m.s[1]}` : '');
const opisDymka = (m) => m.k === undefined
  ? `<b>${m.w ? 'Wygrana' : 'Porażka'} ${wynikCs(m)}</b>${e(mapa(m.m))}${m.ja ? `, ${m.ja.k}/${m.ja.d}/${m.ja.a}` : ''}<br>${fKrotko(m.t)}, ${fGodz(m.t)}`
  : `<b>${m.w ? 'Wygrana' : 'Porażka'}</b>${e(champ(m.ja.ch))}, ${m.ja.k}/${m.ja.d}/${m.ja.a}<br>${fKrotko(m.t)}, ${fGodz(m.t)}`;
const zKim = (m) => { const g = m.k === undefined ? 'cs' : 'lol', st = STALI[g]; return m.A.filter((p) => st.has(p[0])).sort((a, b) => st.get(b[0]) - st.get(a[0])).map((p) => `<a href="${e(adres(g, 'gracz', nick(g, p[0])))}">${e(nick(g, p[0]).split('#')[0])}</a>`).join(', '); };
const kto = (v, n, kl = '') => `<td class="${kl}">${v}${n ? ` <span class="jedn">${n}</span>` : ''}</td>`;
function wierszMeczu(m, uklad) {
  const cs = m.k === undefined, j = m.ja, link = e(adres(cs ? 'cs' : 'lol', 'mecz', m.i)), kd = (a, b) => l(b ? a / b : a, 2);
  const po = `<td class="wyn"><span class="wl ${m.w ? 'w' : 'l'}" aria-hidden="true">${m.w ? 'W' : 'P'}</span></td><td class="godz">${fGodz(m.t)}</td>`;
  const opis = `aria-label="${m.w ? 'Wygrana' : 'Porażka'}, ${e(cs ? mapa(m.m) : champ(j.ch))}"`;
  if (uklad === 'mix') return `<tr data-href="${link}">${po}<td class="lewo">${cs ? 'FACEIT' : 'LoL ' + e(D.lol.konta[m.k].profil.serwer)}</td><td class="lewo"><a class="nz zi" ${opis} href="${link}">${cs ? '' : ikona(j.ch)}${e(cs ? mapa(m.m) : champ(j.ch))}</a></td>${kto(cs ? wynikCs(m) : TRYB[m.tr], '', 'lewo sz')}${j ? kto(`<b>${j.k}/${j.d}/${j.a}</b>`) + kto(cs ? kd(j.k, j.d) : kd(j.k + j.a, j.d), cs ? 'K/D' : 'KDA', 'sz') + (cs ? kto(l(j.adr, 0), 'ADR', 'sz s3') : kto(l(j.cs / (m.c / 60), 1), 'CS/min', 'sz s3')) : '<td colspan="3">brak statystyk</td>'}<td class="lewo zkim sz">${zKim(m)}</td></tr>`;
  if (cs) return `<tr data-href="${link}">${po}<td class="lewo"><a class="nz" ${opis} href="${link}">${e(mapa(m.m))}</a></td><td>${wynikCs(m)}</td>${j ? `<td><b>${j.k}/${j.d}/${j.a}</b></td>${kto(kd(j.k, j.d), '', 'sz')}${kto(l(j.adr, 0), '', 'sz')}${kto(pc(L.dziel(j.hs, j.k)), '', 'sz')}${kto(l(j.k / m.ro, 2), '', 'sz s2')}${kto(j.mvp, '', 'sz s2')}${kto(`${j.ew} z ${j.en}`, '', 'sz s2')}${kto(l(j.ud), '', 'sz s2')}` : '<td colspan="8">brak statystyk</td>'}<td class="lewo zkim sz">${zKim(m)}</td></tr>`;
  return `<tr data-href="${link}">${po}<td class="lewo"><a class="nz zi" ${opis} href="${link}">${ikona(j.ch)}${e(champ(j.ch))}</a></td><td class="lewo sz">${m.o !== undefined ? `<span class="zi">${ikona(m.B[m.o][1])}${e(champ(m.B[m.o][1]))}</span>` : ''}</td><td><b>${j.k}/${j.d}/${j.a}</b></td>${kto(j.d ? kd(j.k + j.a, j.d) : 'bez śmierci', '', 'sz')}${kto(l(j.cs / (m.c / 60), 1), '', 'sz')}${kto(pc(L.dziel(j.k + j.a, j.kt)), '', 'sz')}${kto(l(j.dmg), '', 'sz s2')}${kto(l(j.v), '', 'sz s2')}${kto(TRYB[m.tr], '', 'lewo sz')}${kto(e(D.lol.konta[m.k].profil.serwer), '', 'lewo sz s2')}${kto(czas(m.c), '', 'sz')}<td class="lewo zkim sz">${zKim(m)}</td></tr>`;
}
const GLOWKI = {
  cs: [['', ''], ['Godzina', 'lewo'], ['Mapa', 'lewo'], ['Wynik', ''], ['K/D/A', ''], ['K/D', 'sz'], ['ADR', 'sz'], ['HS', 'sz'], ['K na rundę', 'sz s2'], ['MVP', 'sz s2'], ['Entry', 'sz s2'], ['Granaty', 'sz s2'], ['Znajomi w drużynie', 'lewo zkim sz']],
  lol: [['', ''], ['Godzina', 'lewo'], ['Champion', 'lewo'], ['Przeciwko', 'lewo sz'], ['K/D/A', ''], ['KDA', 'sz'], ['CS/min', 'sz'], ['Udział', 'sz'], ['Obrażenia', 'sz s2'], ['Wizja', 'sz s2'], ['Tryb', 'lewo sz'], ['Serwer', 'lewo sz s2'], ['Czas', 'sz'], ['Znajomi w drużynie', 'lewo zkim sz']],
  mix: [['', ''], ['Godzina', 'lewo'], ['Gra', 'lewo'], ['Mapa albo champion', 'lewo'], ['Wynik albo tryb', 'lewo sz'], ['K/D/A', ''], ['', 'sz'], ['', 'sz s3'], ['Znajomi w drużynie', 'lewo zkim sz']],
};
function listaMeczow(ms, { ile = 40, uklad = A.gra } = {}) {
  const pok = Number(A.f.pok) || ile, cz = ms.slice(-pok).reverse(), dni = L.grupuj(ms, (m) => fKlucz(m.t)), gl = GLOWKI[uklad];
  let dz = '', out = '';
  for (const m of cz) {
    const k = fKlucz(m.t);
    if (k !== dz) { dz = k; out += `<tr class="dzien"><th scope="rowgroup" colspan="${gl.length}">${duza(fDzien(m.t))}<span>${wl(L.bilans(dni.get(k)))}</span></th></tr>`; }
    out += wierszMeczu(m, uklad);
  }
  return `<div class="przew"><table class="lista"><thead><tr>${gl.map(([n, k]) => `<th scope="col" class="${k}">${n}</th>`).join('')}</tr></thead><tbody>${out}</tbody></table></div>${ms.length > cz.length ? `<button class="wiecej" data-pok="${pok + 60}">Pokaż starsze (zostało ${l(ms.length - cz.length)})</button>` : ''}`;
}

/* ---------- porównanie: wszystko / ostatnie 20 / wygrane / porażki ---------- */
const WIERSZE = {
  cs: [['K/D', (s) => l(s.kd, 2)], ['ADR', (s) => l(s.adr, 1)], ['Zabójstwa na rundę', (s) => l(s.kr, 2)], ['Headshoty', (s) => pc(s.hs)], ['Zabójstwa', (s) => l(s.k, 1)], ['Śmierci', (s) => l(s.d, 1)], ['Asysty', (s) => l(s.a, 1)], ['MVP', (s) => l(s.mvp, 1)],
    ['Pierwsze zabójstwa', (s) => l(s.fk, 1)], ['Wygrane entry', (s) => pc(s.wejscia)], ['Wygrane 1 na 1', (s) => pc(s.c1)], ['Wygrane 1 na 2', (s) => pc(s.c2)], ['Obrażenia z granatów', (s) => l(s.ud, 0)], ['Oślepieni wrogowie', (s) => l(s.ef, 1)], ['Wygrane rundy', (s) => pc(s.runda)]],
  lol: [['KDA', (s) => l(s.kda, 2)], ['Zabójstwa', (s) => l(s.k, 1)], ['Śmierci', (s) => l(s.d, 1)], ['Asysty', (s) => l(s.a, 1)], ['Udział w killach', (s) => pc(s.kp)], ['CS na minutę', (s) => l(s.cs, 1)], ['Złoto na minutę', (s) => l(s.g, 0)], ['Obrażenia na minutę', (s) => l(s.dmg, 0)], ['Wizja na minutę', (s) => l(s.v, 2)], ['Solo kille', (s) => l(s.sk, 1)], ['Pierwsza krew', (s) => pc(s.fb)], ['Czas meczu', (s) => (s.c ? czas(s.c) : '–')]],
};
function porownanie(ms, kolumny) {
  const st = A.gra === 'cs' ? L.statyCs : L.statyLol;
  const K = (kolumny || [['Całość', ms], ['Ostatnie 20', ms.slice(-20)], ['Wygrane', ms.filter((m) => m.w)], ['Porażki', ms.filter((m) => !m.w)]]).map(([n, x]) => [n, x, st(x)]);
  return `<div class="przew"><table class="por"><thead><tr><th scope="col">Średnio</th>${K.map(([n]) => `<th scope="col">${e(n)}</th>`).join('')}</tr></thead><tbody>
    ${kolumny ? `<tr><td>Winrate</td>${K.map(([, x]) => `<td><b>${pc(L.bilans(x).wr, 1)}</b></td>`).join('')}</tr>` : ''}
    ${WIERSZE[A.gra].map(([n, f]) => `<tr><td>${n}</td>${K.map(([, , s], i) => `<td>${i ? f(s) : `<b>${f(s)}</b>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/* ---------- widoki ---------- */
const PUSTE = 'Brak meczów dla tych filtrów. Wybierz dłuższy okres albo inny tryb.';
function czolo(ms, { tytul, pod = '', przed = '', wstep = 'Winrate' }) {
  const b = L.bilans(ms); PASMA.g = { ms };
  return `<div class="czolo">${przed}<h1>${tytul || `${wygr(b.w)}, ${por(b.l)}`}</h1><p class="pod">${wstep} <b>${pc(b.wr, 1)}</b> z ${l(b.n)} ${odm(b.n, 'meczu', 'meczów', 'meczów')}.${pod}</p>${pasmo(ms, 'g')}<p class="opis" data-opis></p></div>`;
}
function seriaTxt(ms) {
  const s = L.serie(ms), n = Math.abs(s.teraz);
  return n > 1 ? ` Teraz ${n} ${s.teraz > 0 ? odm(n, 'wygrana', 'wygrane', 'wygranych') : odm(n, 'porażka', 'porażki', 'porażek')} z rzędu.` : '';
}
const sek = (tyt, opis, tresc) => `<section><h2>${tyt}</h2>${opis ? `<p class="opis">${opis}</p>` : ''}${tresc}</section>`;

function rangaSekcja() {
  if (A.gra === 'cs') {
    const p = D.cs.elo.filter((x) => x[3] === 'cs2').map(([t, y]) => ({ t, y }));
    if (p.length < 2) return sek('Elo', '', `<p class="pusto">${p.length ? `Teraz ${l(p[0].y)}. ` : ''}FACEIT nie udostępnia starych wartości elo, więc wykres rośnie od dnia uruchomienia strony.</p>`);
    return sek('Elo', 'Zapisywane po każdym sprawdzeniu, w którym się zmieniło.', wykres('elo', { punkty: p, os: { kroki: [25, 50, 100, 200, 500], f: (v) => l(v) }, dym: (x) => `<b>${l(x.y)} elo</b>${fKrotko(x.t)}, ${fGodz(x.t)}`, opis: `Elo od ${p[0].y} do ${p.at(-1).y}` }));
  }
  return D.lol.konta.map((k, i) => {
    if (A.f.konto && +A.f.konto !== i) return '';
    const kol = A.f.tryb === 'flex' ? 'RANKED_FLEX_SR' : 'RANKED_SOLO_5x5', p = k.rangi.filter((r) => r.kolejka === kol).map((r) => ({ t: r.t, y: L.rangaLp(r) })), tyt = `Ranga ${KOLEJKA[kol]}, ${e(k.profil.serwer)}`;
    if (!p.length) return '';
    if (p.length < 2) return sek(tyt, '', `<p class="pusto">Teraz ${L.lpTekst(p[0].y)}. Riot nie udostępnia starych rang, więc wykres rośnie od dnia uruchomienia strony.</p>`);
    return sek(tyt, `Teraz ${L.lpTekst(p.at(-1).y)}.`, wykres('lp' + i, { punkty: p, os: { kroki: [25, 50, 100, 200, 400], f: (v) => (v >= 2800 ? `M+${v - 2800}` : ['Żel', 'Brąz', 'Sreb', 'Złoto', 'Plat', 'Szmar', 'Diam'][Math.floor(v / 400)] + ' ' + (v % 100 ? `${4 - Math.floor((v % 400) / 100)}+${Math.round(v % 100)}` : ['IV', 'III', 'II', 'I'][(v % 400) / 100])) }, dym: (x) => `<b>${L.lpTekst(x.y)}</b>${fKrotko(x.t)}, ${fGodz(x.t)}`, opis: tyt }));
  }).join('');
}
const forma = (ms) => {
  const k = L.kroczaca(ms); if (k.length < 5) return '';
  return sek('Forma', 'Winrate z 20 meczów poprzedzających każdy punkt. Linia przerywana to 50%.', wykres('forma', { punkty: k.map((x) => ({ y: x.wr * 100, t: x.m.t })), prog: 50, os: { kroki: [5, 10, 20], f: (v) => l(v) + '%' }, dym: (x) => `<b>${l(x.y)}%</b>w 20 meczach do ${fKrotko(x.t)}`, opis: 'Winrate z 20 kolejnych meczów w czasie' }));
};
const topGracze = (ms) => {
  const g = L.gracze(ms, 'A').filter((x) => x.n >= 3).sort((a, b) => b.n - a.n).slice(0, 8);
  return g.length ? sek('Najczęściej gram z', '', stala('Gracz', g.map((x) => ({ ...x, naz: nick(A.gra, x.id).split('#')[0], pelny: nick(A.gra, x.id) })), (w) => adres(A.gra, 'gracz', w.pelny)) + `<a class="wiecej" href="${e(adres(A.gra, 'gracze'))}">Wszyscy gracze</a>`) : '';
};
function kiedy(ms) {
  const dni = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'], g = L.grupuj(ms, (m) => fTyg(m.t));
  const pory = [['Rano, 6–12', 6, 12], ['Dzień, 12–18', 12, 18], ['Wieczór, 18–24', 18, 24], ['Noc, 0–6', 0, 6]], h = (m) => parseInt(fH(m.t), 10);
  const s = L.sesje(ms), nr = [['1. mecz', (x) => x.nr === 1], ['2. mecz', (x) => x.nr === 2], ['3. mecz', (x) => x.nr === 3], ['4. i kolejne', (x) => x.nr > 3], ['Po wygranej', (x) => x.po === 1], ['Po porażce', (x) => x.po === 0]];
  const st = STALI[A.gra], ile = (m) => m.A.filter((p) => st.has(p[0])).length, sk = [['Bez znajomych', 0], ['Z 1 znajomym', 1], ['Z 2 znajomymi', 2], ['Z 3 lub więcej', 3]];
  const w = (naz, x) => ({ naz, ...L.bilans(x) });
  return `<div class="kol4">
    ${sek('Mecz po meczu', 'Kolejne mecze bez przerwy dłuższej niż 3 godziny.', stala('Który mecz', nr.map(([n, f]) => w(n, s.filter(f).map((x) => x.m)))))}
    ${sek('Ze znajomymi', `Znajomy to ktoś z co najmniej ${L.PROG_STALY} wspólnymi meczami.`, stala('Skład', sk.map(([n, i]) => w(n, ms.filter((m) => (i === 3 ? ile(m) >= 3 : ile(m) === i))))))}
    ${sek('Dzień tygodnia', 'Według daty zakończenia meczu.', stala('Dzień', dni.map((d) => w(duza(d), g.get(d) || []))))}
    ${sek('Pora dnia', 'Według godziny zakończenia meczu.', stala('Pora', pory.map(([n, a, b]) => w(n, ms.filter((m) => h(m) >= a && h(m) < b)))))}
  </div>`;
}
function miesiace(ms) {
  const g = zBilansem(L.grupuj(ms, (m) => fMies(m.t))).reverse().map((x) => ({ ...x, naz: duza(x.naz) }));
  return g.length > 1 ? sek('Miesiące', '', stala('Miesiąc', g.slice(0, 8))) : '';
}

const V = {
  '': () => {
    const ms = wybrane(); if (!ms.length) return filtry() + `<p class="pusto">${PUSTE}</p>`;
    const srodek = A.gra === 'cs'
      ? sek('Mapy', '', stala('Mapa', zBilansem(L.grupuj(ms, (m) => m.m)).sort((a, b) => b.n - a.n).slice(0, 8).map((x) => ({ ...x, id: x.naz, naz: mapa(x.naz) })), (w) => adres('cs', 'mapa', w.id)) + `<a class="wiecej" href="${e(adres('cs', 'mapy'))}">Wszystkie mapy</a>`)
      : sek('Championi', '', stala('Champion', zBilansem(L.grupuj(ms, (m) => m.ja.ch)).sort((a, b) => b.n - a.n).slice(0, 8).map((x) => ({ ...x, id: x.naz, naz: champ(x.naz) })), (w) => adres('lol', 'champion', w.id)) + `<a class="wiecej" href="${e(adres('lol', 'championi'))}">Wszyscy championi</a>`);
    const tryby = A.gra === 'lol' && !A.f.tryb ? sek('Tryby', '', stala('Tryb', zBilansem(L.grupuj(ms, (m) => TRYB[m.tr])).sort((a, b) => b.n - a.n))) : '';
    const role = A.gra === 'lol' ? sek('Role', '', stala('Rola', Object.entries(POZ).map(([k, n]) => ({ naz: n, ...L.bilans(ms.filter((m) => m.ja.po === k)) })))) : '';
    const kw = A.gra === 'cs' ? D.cs.profil.gry?.cs2 : null;
    return `${filtry()}${czolo(ms, { pod: `${kw?.elo ? ` Poziom ${kw.lvl}, ${l(kw.elo)} elo.` : ''}${seriaTxt(ms)}` })}
      <div class="kol3">${topGracze(ms)}${srodek}${miesiace(ms)}</div>
      <div class="kol">${sek('Statystyki', 'Średnie z jednego meczu.', porownanie(ms))}<div class="slup">${forma(ms)}${rangaSekcja()}</div></div>
      ${kiedy(ms)}${role || tryby ? `<div class="kol4">${role}${tryby}</div>` : ''}`;
  },
  gracze: () => {
    const ms = wybrane(), przeciw = A.f.str === 'B', min = Number(A.f.min) || (przeciw ? 2 : 3), q = (A.f.q || '').toLowerCase();
    const w = L.gracze(ms, przeciw ? 'B' : 'A').filter((x) => (q ? nick(A.gra, x.id).toLowerCase().includes(q) : x.n >= min));
    const ich = (x, i) => L.suma(x.on, (p) => p[i]), cs = A.gra === 'cs', st = cs ? (x) => L.statyCs(x.ms).kd : (x) => L.statyLol(x.ms).kda;
    const kol = [KOL.naz('Gracz', (x) => `${nickHtml(A.gra, x.id)}<small>${mecze(x.n)}</small>`, (x) => nick(A.gra, x.id)), KOL.pas, KOL.wr, KOL.wl, { ...KOL.n, kl: 'sz' },
      { k: 'ja', n: cs ? 'Moje K/D' : 'Moje KDA', kl: 'sz', v: st, h: (x) => l(st(x), 2) },
      { k: 'on', n: cs ? 'Jego K/D' : 'Jego KDA', kl: 'sz', v: (x) => (cs ? L.dziel(ich(x, 2), ich(x, 3)) : L.dziel(ich(x, 3) + ich(x, 5), ich(x, 4) || 1)), h(x) { return l(this.v(x), 2); } }, ...(cs ? [{ k: 'adr', n: 'Jego ADR', kl: 'sz s2', v: (x) => L.dziel(ich(x, 5), x.n), h(x) { return l(this.v(x), 0); } }] : []), KOL.forma, KOL.ost];
    const minim = `<label class="lp">Od ilu meczów ${lista('min', 'Minimalna liczba meczów', [[1, '1'], [2, '2'], [3, '3'], [5, '5'], [10, '10'], [20, '20']], String(min))}</label>`;
    return `${filtry()}<div class="filtry">${wybor('str', [['', 'W mojej drużynie'], ['B', 'Przeciwko mnie']])}<input type="search" data-q placeholder="Szukaj nicku" aria-label="Szukaj nicku" value="${e(A.f.q || '')}">${minim}</div>
      <p class="opis" style="margin-bottom:12px">${przeciw ? 'Winrate to moje wygrane w meczach, w których ten gracz był po drugiej stronie.' : 'Winrate to nasze wspólne wygrane.'} Niebieski pasek to ponad 50%, czerwony poniżej, a blady to mniej niż ${MALO} meczów, więc jeszcze niewiele znaczy.</p>
      ${w.length ? tabela({ id: 'g', kol, wiersze: w, sort: 'n.m', ile: 60 }) : `<p class="pusto">${q ? `Nie grałem z nikim o nicku „${e(A.f.q)}”.` : 'Nikt nie ma tylu wspólnych meczów. Zmniejsz próg albo wydłuż okres.'}</p>`}`;
  },
  mapy: () => {
    const w = zBilansem(L.grupuj(wybrane(), (m) => m.m)).map((x) => ({ ...x, s: L.statyCs(x.ms) }));
    const k = (k, n, f, m, p) => ({ k, n, kl: 'sz', v: (x) => x.s[f], h: (x) => (p ? pc(x.s[f]) : l(x.s[f], m)) });
    return filtry() + (w.length ? tabela({ id: 'm', sort: 'n.m', wiersze: w, kol: [KOL.naz('Mapa', (x) => `<a class="nz" href="${e(adres('cs', 'mapa', x.naz))}">${e(mapa(x.naz))}</a><small>${mecze(x.n)}</small>`, (x) => mapa(x.naz)), KOL.pas, KOL.wr, KOL.wl, { ...KOL.n, kl: 'sz' }, k('kd', 'K/D', 'kd', 2), k('adr', 'ADR', 'adr', 1), k('hs', 'Headshoty', 'hs', 0, 1), k('ru', 'Wygrane rundy', 'runda', 0, 1), { ...k('en', 'Wygrane entry', 'wejscia', 0, 1), kl: 'sz s2' }, KOL.forma, KOL.ost] }) : `<p class="pusto">${PUSTE}</p>`);
  },
  championi: () => {
    const w = zBilansem(L.grupuj(wybrane(), (m) => m.ja.ch)).map((x) => ({ ...x, s: L.statyLol(x.ms) }));
    const k = (k, n, m) => ({ k, n, kl: 'sz', v: (x) => x.s[k], h: (x) => l(x.s[k], m) });
    return filtry() + (w.length ? tabela({ id: 'c', sort: 'n.m', ile: 40, wiersze: w, kol: [KOL.naz('Champion', (x) => `<div class="zi">${ikona(x.naz)}<div><a class="nz" href="${e(adres('lol', 'champion', x.naz))}">${e(champ(x.naz))}</a><small>${mecze(x.n)}</small></div></div>`, (x) => champ(x.naz)), KOL.pas, KOL.wr, KOL.wl, { ...KOL.n, kl: 'sz' }, k('kda', 'KDA', 2), k('cs', 'CS/min', 1), k('dmg', 'Obrażenia/min', 0), { k: 'kp', n: 'Udział w killach', kl: 'sz', v: (x) => x.s.kp, h: (x) => pc(x.s.kp) }, KOL.forma, KOL.ost] }) : `<p class="pusto">${PUSTE}</p>`);
  },
  kontry: () => {
    const min = Number(A.f.min) || 3, minim = `<label class="lp">Od ilu meczów ${lista('min', 'Minimalna liczba meczów', [[1, '1'], [2, '2'], [3, '3'], [5, '5'], [10, '10']], String(min))}</label>`;
    return `${filtry(minim)}<p class="opis" style="margin-bottom:12px">Champion przeciwnika z mojej linii i mój winrate przeciwko niemu. Na górze ci, z którymi idzie mi najgorzej.</p>${kontryTab(wybrane(), min)}`;
  },
  mecze: () => { const ms = wybrane(); return filtry() + (ms.length ? listaMeczow(ms) : `<p class="pusto">${PUSTE}</p>`); },
  rekordy: () => {
    const ms = wybrane(), z = A.gra === 'cs' ? ms.filter((m) => m.ja) : ms; if (!z.length) return filtry() + `<p class="pusto">${PUSTE}</p>`;
    const s = L.serie(ms), naj = (n, f, h) => { const m = z.reduce((a, b) => (f(b) > f(a) ? b : a)); return f(m) > 0 ? `<a href="${e(adres(A.gra, 'mecz', m.i))}"><span>${n}<small>${A.gra === 'cs' ? e(mapa(m.m)) : e(champ(m.ja.ch))}, ${fKrotko(m.t)}</small></span><b>${h.length > 1 ? h(f(m), m) : h(f(m))}</b></a>` : ''; };
    const st = A.gra === 'cs' ? L.statyCs(ms) : L.statyLol(ms), licz = (n, v) => `<div><span>${n}</span><b>${l(v)}</b></div>`;
    const R = A.gra === 'cs'
      ? [['Najwięcej zabójstw', (m) => m.ja.k, l], ['Najwyższe K/D', (m) => m.ja.k / Math.max(1, m.ja.d), (v) => l(v, 2)], ['Najwyższy ADR', (m) => m.ja.adr, (v) => l(v, 1)], ['Najwięcej headshotów', (m) => m.ja.hs, l], ['Najwięcej MVP', (m) => m.ja.mvp, l], ['Najwięcej asyst', (m) => m.ja.a, l], ['Najwięcej pierwszych zabójstw', (m) => m.ja.fk, l], ['Najwięcej obrażeń z granatów', (m) => m.ja.ud, l], ['Najwięcej oślepionych', (m) => m.ja.ef, l], ['Zabójstwa ze snajperki', (m) => m.ja.sn, l], ['Najwyższa wygrana', (m) => (m.w ? m.s[0] - m.s[1] : 0), (_, m) => wynikCs(m)], ['Najdłuższy mecz', (m) => m.ro, (v) => `${v} rund`]]
      : [['Najwięcej zabójstw', (m) => m.ja.k, l], ['Najlepsze KDA', (m) => (m.ja.k + m.ja.a) / Math.max(1, m.ja.d), (v) => l(v, 1)], ['Najwięcej asyst', (m) => m.ja.a, l], ['Najwięcej CS', (m) => m.ja.cs, l], ['Najwyższy CS na minutę', (m) => m.ja.cs / (m.c / 60), (v) => l(v, 1)], ['Najwięcej obrażeń', (m) => m.ja.dmg, l], ['Najwięcej złota', (m) => m.ja.g, l], ['Najwyższa wizja', (m) => m.ja.v, l], ['Najwięcej solo killi', (m) => m.ja.sk, l], ['Najdłuższy mecz', (m) => m.c, czas], ['Najszybsza wygrana', (m) => (m.w ? 1e5 - m.c : 0), (v) => czas(1e5 - v)]];
    return `${filtry()}${sek('Najlepsze mecze', '', `<div class="pary">${R.map((r) => naj(...r)).join('')}</div>`).replace('<section>', '<section style="margin-top:0">')}
      ${sek('Serie i multikille', '', `<div class="pary">${licz('Najdłuższa seria wygranych', s.wygranych)}${licz('Najdłuższa seria porażek', s.porazek)}${licz(A.gra === 'cs' ? 'Trzy zabójstwa w rundzie' : 'Triple kille', st.k3)}${licz(A.gra === 'cs' ? 'Cztery zabójstwa w rundzie' : 'Quadra kille', st.k4)}${licz(A.gra === 'cs' ? 'Asy (5 zabójstw)' : 'Penta kille', st.k5)}${A.gra === 'cs' ? `<div><span>Wygrane 1 na 1</span><b>${st.w1} z ${st.ile1}</b></div><div><span>Wygrane 1 na 2</span><b>${st.w2} z ${st.ile2}</b></div>` : ''}</div>`)}`;
  },
  mapa: () => podstrona(wybrane().filter((m) => m.m === A.id), mapa(A.id), 'mapy', 'Wszystkie mapy'),
  champion: () => podstrona(wybrane().filter((m) => m.ja.ch === A.id), champ(A.id), 'championi', 'Wszyscy championi', (ms) => sek('Kontry', 'Przeciwnicy z mojej linii.', kontryTab(ms, 1, 10)), ikona(A.id, 'class="znak"')),
  gracz: () => {
    const ms = wybrane(), id = D[A.gra].gracze.reduce((z, n, i) => (n.toLowerCase() === A.id.toLowerCase() ? i : z), -1), ma = (s) => ms.filter((m) => m[s].some((p) => p[0] === id)), z = ma('A'), p = ma('B'), nk = e(A.id.split('#')[0]);
    const wroc = `<a class="wroc" href="${e(adres(A.gra, 'gracze'))}">Wszyscy gracze</a>`;
    if (!z.length && !p.length) return filtry() + wroc + `<p class="pusto">Brak wspólnych meczów z ${nk} dla tych filtrów.</p>`;
    const cs = A.gra === 'cs', jego = (x, s) => { const r = x.map((m) => m[s].find((q) => q[0] === id)), S = (i) => L.suma(r, (q) => q[i]); return cs ? `K/D ${l(L.dziel(S(2), S(3)), 2)}` : `KDA ${l(L.dziel(S(3) + S(5), S(4) || 1), 2)}`; };
    const bp = L.bilans(p), przeciw = p.length ? ` Przeciwko sobie: ${wl(bp)} dla mnie.` : '';
    if (!z.length) return filtry() + czolo(p, { tytul: nk, wstep: 'Zawsze po drugiej stronie, mój winrate to', przed: wroc, pod: ` ${nk} miał w nich ${jego(p, 'B')}.` }) + sek('Mecze', '', listaMeczow(p));
    const bez = ms.filter((m) => !z.includes(m));
    return `${filtry()}${czolo(z, { tytul: nk, wstep: 'W jednej drużynie mamy winrate', przed: wroc, pod: ` ${nk} miał w nich ${jego(z, 'A')}.${przeciw}` })}
      <div class="kol waskie">
        <div class="slup">${sek('Ja z nim i bez niego', '', porownanie(ms, [['Razem', z], ['Bez niego', bez]]))}
        ${cs ? sek('Wspólne mapy', '', stala('Mapa', zBilansem(L.grupuj(z, (m) => m.m)).sort((a, b) => b.n - a.n).map((x) => ({ ...x, naz: mapa(x.naz) })))) : sek('Jego championi', '', stala('Champion', zBilansem(L.grupuj(z, (m) => m.A.find((q) => q[0] === id)[1])).sort((a, b) => b.n - a.n).slice(0, 10).map((x) => ({ ...x, naz: champ(x.naz) }))))}</div>
        <div class="slup">${sek('Wspólne mecze', '', listaMeczow(z))}${p.length ? sek('Mecze przeciwko sobie', '', listaMeczow(p)) : ''}</div></div>`;
  },
  mecz: () => {
    const m = D[A.gra].mecze.find((x) => x.i === A.id); if (!m) return '<p class="pusto">Nie ma takiego meczu w bazie.</p>';
    return A.gra === 'cs' ? meczCs(m) : meczLol(m);
  },
};
function kontryTab(ms, min, ile = 40) {
  const w = zBilansem(L.grupuj(ms.filter((m) => m.o !== undefined), (m) => m.B[m.o][1])).filter((x) => x.n >= min).map((x) => ({ ...x, kda: L.statyLol(x.ms).kda, cs: L.suma(x.ms, (m) => m.ja.cs - m.B[m.o][7]) / x.n, zl: L.suma(x.ms, (m) => m.ja.g - m.B[m.o][8]) / x.n }));
  const zn = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + l(Math.abs(Math.round(v)));
  return w.length ? tabela({ id: 'k', sort: 'wr.r', ile, wiersze: w, kol: [KOL.naz('Przeciwnik', (x) => `<div class="zi">${ikona(x.naz)}<div><span class="nz">${e(champ(x.naz))}</span><small>${mecze(x.n)}</small></div></div>`, (x) => champ(x.naz)), KOL.pas, KOL.wr, KOL.wl, { ...KOL.n, kl: 'sz' }, { k: 'kda', n: 'Moje KDA', kl: 'sz', v: (x) => x.kda, h: (x) => l(x.kda, 2) }, { k: 'cs', n: 'Różnica CS', kl: 'sz', v: (x) => x.cs, h: (x) => zn(x.cs) }, { k: 'zl', n: 'Różnica złota', kl: 'sz', v: (x) => x.zl, h: (x) => zn(x.zl) }, ...(ile > 10 ? [KOL.forma, KOL.ost] : [])] }) : '<p class="pusto">Za mało meczów na linii. Zmniejsz próg albo wydłuż okres.</p>';
}
function podstrona(ms, tytul, wr, wrTxt, dod = () => '', ik = '') {
  const przed = `<a class="wroc" href="${e(adres(A.gra, wr))}">${wrTxt}</a>${ik}`;
  if (!ms.length) return filtry() + przed + `<p class="pusto">${PUSTE}</p>`;
  return `${filtry()}${czolo(ms, { tytul: e(tytul), przed, pod: seriaTxt(ms) })}<div class="kol waskie"><div class="slup">${sek('Statystyki', '', porownanie(ms))}${topGracze(ms)}</div><div class="slup">${dod(ms)}${sek('Mecze', '', listaMeczow(ms, { ile: 30 }))}</div></div>`;
}
const naglMeczu = (m, tytul, pod, link) => `<div class="czolo"><a class="wroc" href="${e(adres(A.gra, 'mecze'))}">Wszystkie mecze</a><h1>${tytul}</h1><p class="pod">${pod}</p>${link || ''}</div>`;
function meczCs(m) {
  const j = m.ja, w = (p) => ({ h: nickHtml('cs', p[0]), lv: p[1], k: p[2], d: p[3], a: p[4], adr: p[5], hs: p[6], mvp: p[7] }), ja = j && { h: `<span class="nz">${e(D.cs.profil.nick)}</span>`, lv: m.l, ...j, ja: 1 };
  const t = (n, g, r) => `<section><h2>${n}</h2>${r ? `<p class="opis">Średnie elo drużyny ${l(r)}.</p>` : ''}<div class="przew"><table><thead><tr><th>Gracz</th><th class="sz">Poziom</th><th>K</th><th>D</th><th>A</th><th>K/D</th><th>ADR</th><th class="sz">HS</th><th class="sz">MVP</th></tr></thead><tbody>${g.sort((a, b) => (b.k || 0) - (a.k || 0)).map((p) => `<tr class="${p.ja ? 'ja' : ''}"><td>${p.h}</td><td class="sz">${p.lv || '–'}</td>${p.k === undefined ? '<td colspan="7">brak statystyk</td>' : `<td><b>${p.k}</b></td><td>${p.d}</td><td>${p.a}</td><td>${l(p.d ? p.k / p.d : p.k, 2)}</td><td>${l(p.adr, 0)}</td><td class="sz">${pc(L.dziel(p.hs, p.k))}</td><td class="sz">${p.mvp}</td>`}</tr>`).join('')}</tbody></table></div></section>`;
  const moje = j ? sek('Moja gra', '', `<div class="pary">${[['Pierwsze zabójstwa', j.fk], ['Wygrane entry', `${j.ew} z ${j.en}`], ['Wygrane 1 na 1', `${j.w1} z ${j.c1}`], ['Wygrane 1 na 2', `${j.w2} z ${j.c2}`], ['Rundy z 2 / 3 / 4 / 5 zabójstwami', `${j.k2} / ${j.k3} / ${j.k4} / ${j.k5}`], ['Obrażenia z granatów', l(j.ud)], ['Oślepieni wrogowie', j.ef], ['Zabójstwa ze snajperki', j.sn], ['Zabójstwa z pistoletu', j.pi]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>`) : '';
  return naglMeczu(m, `${m.w ? 'Wygrana' : 'Porażka'} ${wynikCs(m)}`, `${e(mapa(m.m))}, ${fDzien(m.t)}, ${fGodz(m.t)}. ${e(m.n || '')}`, m.u && /^https:\/\/www\.faceit\.com\//.test(m.u) ? `<a class="wiecej" href="${e(m.u)}" target="_blank" rel="noopener">Otwórz na FACEIT</a>` : '')
    + `<div class="kol">${t('Moja drużyna', [...m.A.map(w), ja || { h: `<span class="nz">${e(D.cs.profil.nick)}</span>`, ja: 1 }], m.r[0])}${t('Przeciwnicy', m.B.map(w), m.r[1])}</div>` + moje;
}
function meczLol(m) {
  const j = m.ja, k = D.lol.konta[m.k].profil, w = (p) => ({ h: nickHtml('lol', p[0]), ch: p[1], po: p[2], k: p[3], d: p[4], a: p[5], dmg: p[6], cs: p[7], g: p[8] }), KOLEJ = Object.keys(POZ);
  const t = (n, g) => `<section><h2>${n}</h2><div class="przew" style="margin-top:8px"><table><thead><tr><th>Gracz</th><th>K/D/A</th><th class="sz">KDA</th><th>CS</th><th>Obrażenia</th><th class="sz">Złoto</th></tr></thead><tbody>${g.sort((a, b) => KOLEJ.indexOf(a.po) - KOLEJ.indexOf(b.po)).map((p) => `<tr class="${p.ja ? 'ja' : ''}"><td><div class="zi">${ikona(p.ch)}<div>${p.h}<small>${e(champ(p.ch))}${POZ[p.po] ? `, ${POZ[p.po]}` : ''}</small></div></div></td><td><b>${p.k}/${p.d}/${p.a}</b></td><td class="sz">${l((p.k + p.a) / (p.d || 1), 2)}</td><td>${p.cs}</td><td>${l(p.dmg)}</td><td class="sz">${l(p.g)}</td></tr>`).join('')}</tbody></table></div></section>`;
  const it = (j.it || []).filter(Boolean).map((i) => `<img src="https://ddragon.leagueoflegends.com/cdn/${D.lol.wersja}/img/item/${Number(i)}.png" alt="" width="34" height="34" style="border-radius:6px">`).join('');
  return naglMeczu(m, `${m.w ? 'Wygrana' : 'Porażka'}, ${e(champ(j.ch))}`, `${TRYB[m.tr]} na ${e(k.serwer)}, ${fDzien(m.t)}, ${fGodz(m.t)}. Czas gry ${czas(m.c)}.`, it && D.lol.wersja ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:14px" aria-hidden="true">${it}</div>` : '')
    + `<div class="kol">${t('Moja drużyna', [...m.A.map(w), { h: `<span class="nz">${e(k.nick)}</span>`, ...j, ja: 1 }])}${t('Przeciwnicy', m.B.map(w))}</div>`;
}

function start() {
  const bl = (id, tyt, ranga, ms, link) => { PASMA[id] = { ms }; const b = L.bilans(ms), o = L.bilans(ms.slice(-20)), s = L.serie(ms).teraz;
    return `<article class="konto"><div class="gl"><h2><a href="${e(link)}">${tyt}</a></h2><span class="ranga">${ranga}</span></div>${ms.length ? `${pasmo(ms, id)}<div class="rz"><span>Winrate <b>${pc(b.wr, 1)}</b></span><span>Bilans <b>${wl(b)}</b></span><span>Ostatnie 20 <b>${wl(o)}</b></span><span>Seria <b>${Math.abs(s)} ${s > 0 ? odm(s, 'wygrana', 'wygrane', 'wygranych') : odm(-s, 'porażka', 'porażki', 'porażek')}</b></span><span>Ostatni mecz <b>${fKrotko(ms.at(-1).t)}</b></span></div>` : '<p class="pusto">Czekam na pierwsze mecze.</p>'}</article>`; };
  const c = D.cs.profil.gry?.cs2, razem = [...D.cs.mecze, ...D.lol.mecze].sort((a, b) => a.t - b.t);
  return bl('cs', 'FACEIT', c?.elo ? `poziom ${c.lvl}, ${l(c.elo)} elo` : 'CS2', D.cs.mecze, '#/cs')
    + D.lol.konta.map((k, i) => { const r = k.profil.rangi.filter((x) => x.tier).sort((a, b) => (b.kolejka === 'RANKED_SOLO_5x5') - (a.kolejka === 'RANKED_SOLO_5x5')); return bl('l' + i, `LoL ${e(k.profil.serwer)}`, `${e(k.profil.nick)}#${e(k.profil.tag)}${r.map((x) => `, ${KOLEJKA[x.kolejka] || e(x.kolejka.replace(/^RANKED_|_SR$/g, '').replace(/_/g, ' '))}: ${L.rangaTekst(x)} ${x.lp} LP`).join('')}`, D.lol.mecze.filter((m) => m.k === i), `#/lol?konto=${i}`); }).join('')
    + (razem.length ? sek('Ostatnie mecze', '', listaMeczow(razem, { ile: 15, uklad: 'mix' })) : '');
}

/* ---------- rama ---------- */
const stany = () => [['FACEIT', D.cs.stan], ...D.lol.konta.map((k) => [`LoL ${k.profil.serwer}`, k.stan])];
const STALI = { cs: new Map(), lol: new Map() };
function rama() {
  const gl = { mapa: 'mapy', champion: 'championi', gracz: 'gracze', mecz: 'mecze' }[A.widok] ?? A.widok;
  const ok = stany().map(([, s]) => Date.parse(s.ok)).filter(Boolean), t = ok.length ? Math.max(...ok) : 0, dzis = t && fKlucz(t) === fKlucz(Date.now()), kiedy = t ? `Sprawdzone ${dzis ? fGodz(t) : fKrotko(t)}` : '';
  const tu = (x) => (x ? ' aria-current="page"' : ''), widoki = (g) => ZAKL[g].map(([k, n]) => `<a href="${e(adres(g, k))}"${tu(A.gra === g && gl === k)}>${n}</a>`).join('');
  const c = D.cs.profil.gry?.cs2, rangi = D.lol.konta.map((k) => { const r = k.profil.rangi.find((x) => x.kolejka === 'RANKED_SOLO_5x5' && x.tier); return `${e(k.profil.serwer)} ${r ? `${L.rangaTekst(r)}, ${r.lp} LP` : 'bez rangi'}`; }).join('<br>');
  $('#gora').innerHTML = `<div class="boczny"><a class="marka" href="#/">Staty vvvelio</a><nav aria-label="Menu"><a class="osob" href="#/"${tu(!A.gra)}>Wszystko</a>
      <h2>FACEIT</h2>${c?.elo ? `<p>Poziom ${c.lvl}, ${l(c.elo)} elo</p>` : ''}${widoki('cs')}
      <h2>League of Legends</h2>${D.lol.konta.some((k) => k.profil.rangi.length) ? `<p>${rangi}</p>` : ''}${widoki('lol')}</nav><p class="kiedy">${kiedy}<a href="https://igordm0.github.io">Mój hub</a></p></div>
    <div class="gorny"><div class="wiersz1"><a class="marka" href="#/">Staty vvvelio</a><nav class="gry" aria-label="Gra">${[['', 'Wszystko'], ['cs', 'FACEIT'], ['lol', 'LoL']].map(([k, n]) => `<a href="#/${k}"${tu(A.gra === k)}>${n}</a>`).join('')}</nav><span class="kiedy">${kiedy}</span></div>${A.gra ? `<nav class="zakl" aria-label="Widok">${widoki(A.gra)}</nav>` : ''}</div>`;
  if (innerWidth < 1000) $('.zakl [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function uwagi() {
  const zle = stany().filter(([, s]) => s.blad && (A.gra === '' || (A.gra === 'cs') === (s === D.cs.stan)));
  const g = new Map(); for (const [n, s] of zle) { const k = s.blad; g.set(k, [...(g.get(k) || []), [n, s]]); }
  const t = [...g].map(([k, x]) => { const kto = x.map(([n]) => n).join(', '), od = x[0][1].ok; return k === 'brak klucza' ? `${kto}: czekam na klucz API. Mecze pojawią się po jego dodaniu.` : k === 'zły klucz' ? `${kto}: klucz API wygasł albo jest błędny.${od ? ` Widać mecze pobrane do ${fKrotko(Date.parse(od))}.` : ''}` : `${kto}: ostatnie pobieranie się nie udało, kolejna próba za około 2 godziny.`; });
  const niep = stany().filter(([, s]) => s.pelna === false && !s.blad).map(([n]) => n);
  if (niep.length) t.push(`${niep.join(', ')}: starsze mecze jeszcze się pobierają, liczby będą rosły.`);
  return t.length ? `<div class="uwaga">${t.map((x) => `<p>${x}</p>`).join('')}</div>` : '';
}
let ostatni = '';
function rysuj(doGory = true) {
  const akt = document.activeElement?.matches?.('[data-q]') ? document.activeElement.selectionStart : null;
  rama();
  const tr = $('#tresc'), pusta = A.gra && !D[A.gra].mecze.length;
  try { tr.innerHTML = uwagi() + (pusta ? '<p class="pusto">Nie ma jeszcze żadnych meczów w bazie.</p>' : A.gra ? (V[A.widok] || V[''])() : start()); } catch (x) { console.error(x); tr.innerHTML = '<p class="pusto">Nie udało się pokazać tego widoku. Wróć na stronę główną albo odśwież.</p>'; }
  const wl0 = D.lol.pominiete;
  $('#dol').innerHTML = `<p>Wszystkie mecze zapisują się w mojej bazie i nie znikają, gdy gry je usuną. Do LoL-a nie liczę gier własnych, meczów z botami i remake’ów${wl0 && wl0.wlasne + wl0.remake ? ` (pominięte: ${l(wl0.wlasne + wl0.remake)})` : ''}. Dane: FACEIT Data API i Riot Games API.</p><p lang="en">Staty is not endorsed by Riot Games and does not reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.</p>`;
  rysujPasma(); rysujWykresy(); $('#dymek').hidden = true;
  if (akt !== null) { const q = $('[data-q]'); q?.focus(); q?.setSelectionRange(akt, akt); }
  if (doGory) { scrollTo(0, 0); if (ostatni) $('#tresc').focus({ preventScroll: true }); }
  document.title = `${$('#tresc h1')?.textContent || (ZAKL[A.gra]?.find(([k]) => k === A.widok)?.[1]) || 'Staty'} | Staty vvvelio`;
  ostatni = location.hash;
}

/* ---------- zdarzenia ---------- */
addEventListener('hashchange', () => { A = czytajAdres(); rysuj(); });
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('button'), p = ev.target.closest('[data-pasmo]');
  if (b?.dataset.f) zmien({ [b.dataset.f]: b.dataset.v, pok: '' });
  else if (b?.dataset.sort) { const k = 's' + b.dataset.sort, th = b.closest('th').getAttribute('aria-sort'); zmien({ [k]: `${b.dataset.k}.${th ? (th === 'descending' ? 'r' : 'm') : b.dataset.t}` }); }
  else if (b?.dataset.wiecej) zmien({ [b.dataset.wiecej]: 1 });
  else if (b?.dataset.pok) zmien({ pok: b.dataset.pok });
  else if (!b && !ev.target.closest('a') && ev.target.closest('[data-href]') && !getSelection().toString()) location.hash = ev.target.closest('[data-href]').dataset.href;
  else if (p) { const m = zPasma(p, ev); if (m) location.hash = adres(m.k === undefined ? 'cs' : 'lol', 'mecz', m.i); }
});
document.addEventListener('change', (ev) => { if (ev.target.dataset.s) zmien({ [ev.target.dataset.s]: ev.target.value, pok: '' }); });
let zeg; document.addEventListener('input', (ev) => { if ('q' in ev.target.dataset) { clearTimeout(zeg); const v = ev.target.value; zeg = setTimeout(() => zmien({ q: v }), 160); } });
const zPasma = (el, ev) => el._cz?.[Math.floor((ev.clientX - el.getBoundingClientRect().left) / el._krok)];
function dymek(html, x, y) { const d = $('#dymek'); if (!html) { d.hidden = true; return; } d.innerHTML = html; d.hidden = false; const r = d.getBoundingClientRect(); d.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2)) + 'px'; d.style.top = (y - r.height - 12 < 8 ? y + 18 : y - r.height - 12) + 'px'; }
function ruch(ev) {
  const p = ev.target.closest?.('[data-pasmo]'), w = ev.target.closest?.('[data-wyk]');
  document.querySelectorAll('.ruch').forEach((g) => g.setAttribute('visibility', 'hidden')); document.querySelectorAll('rect.na').forEach((r) => r.classList.remove('na'));
  if (p) { const m = zPasma(p, ev); if (!m) return dymek(); p.querySelectorAll('rect')[p._cz.indexOf(m)]?.classList.add('na'); return dymek(opisDymka(m), ev.clientX, p.getBoundingClientRect().top + 6); }
  if (w) { const { x0, x1, X, Y } = w._x, P = WYK[w.dataset.wyk].punkty, r = w.getBoundingClientRect(), i = Math.max(0, Math.min(P.length - 1, Math.round(((ev.clientX - r.left - x0) / (x1 - x0)) * (P.length - 1)))), g = $('.ruch', w); g.setAttribute('visibility', 'visible'); const [li, c] = g.children; li.setAttribute('x1', X(i)); li.setAttribute('x2', X(i)); c.setAttribute('cx', X(i)); c.setAttribute('cy', Y(P[i].y)); return dymek(WYK[w.dataset.wyk].dym(P[i]), r.left + X(i), r.top + Y(P[i].y)); }
  dymek();
}
document.addEventListener('pointermove', ruch); document.addEventListener('pointerdown', ruch); addEventListener('scroll', () => dymek(), { passive: true });
let szer = innerWidth; addEventListener('resize', () => { if (innerWidth !== szer) { szer = innerWidth; rysujPasma(); rysujWykresy(); } });

/* ---------- dane ---------- */
let wersja = 0;
async function wczytaj() {
  const p = async (n) => { const o = await fetch(`dane/${n}.json`, { cache: 'no-cache' }); if (!o.ok) throw new Error(n); return o.json(); };
  const [info, cs, lol] = await Promise.all([p('info'), p('faceit'), p('lol')]);
  wersja = info.zbudowano; D.cs = cs; D.lol = lol;
  for (const g of ['cs', 'lol']) STALI[g] = new Map(L.gracze(D[g].mecze, 'A').filter((x) => x.n >= L.PROG_STALY).map((x) => [x.id, x.n]));
}
try { await wczytaj(); rysuj(false); } catch (x) { console.error(x); $('#tresc').innerHTML = '<p class="pusto">Nie udało się wczytać danych. Sprawdź internet i odśwież stronę.</p>'; }
// Otwarta karta sama bierze nowe mecze po powrocie do niej.
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return;
  try { const i = await (await fetch('dane/info.json', { cache: 'no-cache' })).json(); if (i.zbudowano !== wersja) { await wczytaj(); rysuj(false); } } catch { /* bez sieci zostają stare dane */ }
});
