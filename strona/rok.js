// Mój rok: podsumowanie obu gier z jednego roku i obrazek, który da się wkleić na Discorda.
import * as L from './licz.js';
import * as U from './ui.js';
import { kalendarz } from './widoki.js';
import { topChamp, topMapa } from './lobby.js';
const { D, e, l, pc, odm, mecze, wygr, por, wl, duza, mapa, champ, krotkiNick, url, iChamp, iMapa, nick, ikonaGracza, mala, poIlosci, barwa, POZ, fDzien, fDM, fMc, fKlucz, fH, fTyg } = U;
const { suma, bilans, grupuj } = L;

const rokM = (m) => fKlucz(m.t).slice(0, 4), godz = (s) => { const h = Math.round(s / 3600); return `${l(h)} ${odm(h, 'godzina', 'godziny', 'godzin')}`; };
export const lata = () => [...new Set([...D.lol.mecze, ...D.cs.mecze].map(rokM))].sort().reverse();
const zDaty = (d) => Date.parse(d + 'T12:00:00Z');
const kompan = (gra, ms) => L.gracze(ms, 'A').filter((x) => x.n >= L.PROG_STALY).sort((a, b) => b.n - a.n)[0];
const meczRoku = (ms) => ms.filter((m) => m.w && m.ja && m.tr !== 'arena' && m.tr !== 'aram').sort((a, b) => b.ja.k - a.ja.k || a.ja.d - b.ja.d)[0];

function rokGry(gra, r) {
  const ms = D[gra].mecze.filter((m) => rokM(m) === r), pop = D[gra].mecze.filter((m) => rokM(m) === String(r - 1)); if (!ms.length) return null;
  return { gra, ms, b: bilans(ms), s: gra === 'cs' ? L.statyCs(ms) : L.statyLol(ms), bp: pop.length >= 20 ? bilans(pop) : null, sek: suma(ms, (m) => m.c), top: gra === 'cs' ? topMapa(ms) : topChamp(ms), kompan: kompan(gra, ms), mecz: meczRoku(ms), serie: L.serie(ms) };
}
const nazwaTop = (g) => (g.gra === 'cs' ? mapa(g.top) : champ(g.top)), nazwaGry = (g) => (g.gra === 'cs' ? 'CS2 na FACEIT' : 'League of Legends');

function miesiace(lol, cs, r) { // słupki: ile meczów w miesiącu, LoL na dole, CS na górze
  const M = Array.from({ length: 12 }, (_, i) => { const k = `${r}-${String(i + 1).padStart(2, '0')}`, z = (g) => (g ? g.ms.filter((m) => fKlucz(m.t).startsWith(k)) : []); return { t: zDaty(k + '-15'), lol: z(lol), cs: z(cs) }; }), mx = Math.max(...M.map((x) => x.lol.length + x.cs.length));
  const cz = (x, kl, n) => (x.length ? `<i class="${kl}" style="height:${(100 * x.length / mx).toFixed(2)}%" data-dym="<b>${n}, ${duza(U.fMies(x[0].t))}</b>${mecze(x.length)}, ${wl(bilans(x))}"></i>` : '');
  return `${lol && cs ? '<p class="rk-leg"><span class="lol">LoL</span><span class="cs">CS2</span></p>' : ''}<div class="rk-mies" role="img" aria-label="Mecze w kolejnych miesiącach: ${M.map((x) => `${fMc(x.t)} ${x.lol.length + x.cs.length}`).join(', ')}">${M.map((x) => { const n = x.lol.length + x.cs.length; return `<div><div class="rk-sl"><b>${n || ''}</b>${cz(x.cs, 'cs', 'CS2')}${cz(x.lol, 'lol', 'LoL')}</div><span>${fMc(x.t)}</span></div>`; }).join('')}</div>`;
}
function kolumna(g, adres, r) {
  const cs = g.gra === 'cs', k = cs ? 'cs' : 'lol', { b, s, bp } = g, z = poIlosci(grupuj(g.ms, (m) => (cs ? m.m : m.ja.ch))), t = z[0], ts = cs ? L.statyCs(t.ms) : L.statyLol(t.ms), m = g.mecz, kp = g.kompan, serie = g.serie.wygranych;
  const wsp = kp && { ...kp, nk: krotkiNick(nick(g.gra, kp.id)) }, rola = cs ? null : poIlosci(grupuj(g.ms, (y) => y.ja.po)).find((y) => POZ[y.naz]);
  const dl = cs ? [['K/D', l(s.kd, 2)], ['ADR', l(s.adr, 1)], ['Headshoty', pc(s.hs)], ['Zabójstwa', l(suma(g.ms, (y) => y.ja?.k))], ['Asy', l(s.k5)], ['Wygrane 1 na 1', `${s.w1} z ${s.ile1}`]] : [['KDA', l(s.kda, 2)], ['Zabójstwa', l(suma(g.ms, (y) => y.ja.k))], ['Penta kille', l(s.k5)], ['Quadra kille', l(s.k4)], ['Najczęstsza rola', rola ? POZ[rola.naz] : '–'], ['CS na minutę', l(s.cs, 1)]];
  return `<section class="rk-gra" data-m="${k}"><header><h2>${nazwaGry(g)}</h2><p>${mecze(b.n)}, ${godz(g.sek)} w grze</p></header>
    <div class="rk-wr"><b class="${barwa(b.wr, 1)}">${pc(b.wr, 1)}</b><p>${wygr(b.w)}, ${por(b.l)}${bp ? `<br>W ${r - 1} było ${pc(bp.wr, 1)} w ${l(bp.n)} ${odm(bp.n, 'meczu', 'meczach', 'meczach')}` : `<br>Najdłuższa seria: ${wygr(serie)}`}</p></div>
    <a class="rk-top" href="${e(adres(k, cs ? 'mapa' : 'champion', t.naz))}">${cs ? iMapa(t.naz) : `<img class="tl" src="${e(url.splash(t.naz))}" alt="">`}<small>${cs ? 'Mapa' : 'Champion'} roku</small><b>${e(cs ? mapa(t.naz) : champ(t.naz))}</b><span>${mecze(t.n)}, ${pc(t.wr)} wygranych, ${cs ? `${l(ts.kd, 2)} K/D` : `${l(ts.kda, 2)} KDA`}</span></a>
    <div class="rk-lis">${mala({ f: {} }, cs ? 'Najczęstsze mapy' : 'Najczęstsi championi', z.slice(0, 5).map((y) => ({ ...y, naz: cs ? mapa(y.naz) : champ(y.naz), ik: cs ? iMapa(y.naz, 'mapki') : iChamp(y.naz, 34) })))}</div>
    <div class="rk-dwa">${wsp ? `<a class="rk-k" href="${e(adres(k, 'gracz', nick(g.gra, wsp.id)))}">${ikonaGracza(g.gra, wsp.id, 64)}<span><small>Kompan roku</small><b>${e(wsp.nk)}</b><span>${mecze(wsp.n)} razem, ${pc(wsp.wr)} wygranych</span></span></a>` : ''}
    ${m ? `<a class="rk-k" href="${e(adres(k, 'mecz', m.i))}">${cs ? iMapa(m.m, 'mapka') : iChamp(m.ja.ch, 64)}<span><small>Najwięcej zabójstw w wygranym meczu</small><b>${m.ja.k} / ${m.ja.d} / ${m.ja.a}</b><span>${e(cs ? mapa(m.m) : champ(m.ja.ch))}, ${fDM(m.t)}</span></span></a>` : ''}</div>
    <dl class="rk-dl">${dl.map(([a, v]) => `<div><dt>${a}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`;
}
function dniRoku(ms, r) {
  const x = L.dni(ms, fKlucz), dz = (y) => duza(fDzien(zDaty(y.d)).replace(` ${r}`, '')), b = (y) => `${wl(y)} w ${l(y.n)} ${odm(y.n, 'meczu', 'meczach', 'meczach')}`, hh = poIlosci(grupuj(ms, (m) => Math.floor(parseInt(fH(m.t), 10) / 2) * 2))[0], tyg = poIlosci(grupuj(ms, (m) => fTyg(m.t)))[0];
  const dzis = fKlucz(Date.now()), minelo = dzis.startsWith(r) ? Math.round((zDaty(dzis) - zDaty(`${r}-01-01`)) / 864e5) + 1 : r % 4 ? 365 : 366;
  const K = [['Dni z graniem', l(x.ile), `z ${l(minelo)} ${dzis.startsWith(r) ? 'dni, które minęły' : 'dni w roku'}`], ['Najwięcej w jeden dzień', mecze(x.najwiecej.n), `${dz(x.najwiecej)}, ${wl(x.najwiecej)}`], ['Najlepszy dzień', wl(x.najlepszy), dz(x.najlepszy), 'w'], ['Najgorszy dzień', wl(x.najgorszy), dz(x.najgorszy), 'l'],
    ['Najdłuższa przerwa', x.przerwa ? `${l(x.przerwa.n)} ${odm(x.przerwa.n, 'dzień', 'dni', 'dni')}` : 'brak', x.przerwa ? `${fDM(zDaty(x.przerwa.od))} – ${fDM(zDaty(x.przerwa.doo))}` : 'Grałem codziennie'], ['Najczęściej kończę mecze', `${hh.naz}:00–${hh.naz + 2}:00`, `Ulubiony dzień: ${tyg.naz}`]];
  return `<div class="rk-dni">${K.map(([t, v, o, k = '']) => `<div class="bl"><h3>${t}</h3><b class="${k}">${v}</b><p>${o}</p></div>`).join('')}</div>`;
}
export function rok(A, adres) {
  const r = A.id, lol = rokGry('lol', r), cs = rokGry('cs', r), G = [lol, cs].filter(Boolean), ms = G.flatMap((g) => g.ms).sort((a, b) => a.t - b.t), sek = suma(G, (g) => g.sek), L_ = lata();
  const pol = (g) => `<div class="rk-pol ${g.gra}" data-m="${g.gra}">${g.gra === 'cs' ? iMapa(g.top) : `<img class="tl" src="${e(url.splash(g.top))}" alt="">`}<div><b>${mecze(g.b.n)}</b><span>${nazwaGry(g)}</span></div></div>`;
  return `<nav class="rk-bar"><a class="wroc" href="#/">Lobby</a><div class="wybor" role="group" aria-label="Rok">${L_.map((x) => `<a href="#/rok/${x}"${x === r ? ' aria-current="page"' : ''}>${x}</a>`).join('')}</div><button class="szb" data-szukaj>Szukaj<kbd>Ctrl K</kbd></button></nav>
    <header class="rk-hero${G.length > 1 ? '' : ' jedna'}">${G.map(pol).join('')}<div class="rk-tyt"><h1>Mój ${r}</h1><p><b>${mecze(ms.length)}</b><b>${godz(sek)} w grze</b></p><button class="mbtn" data-obraz="pokaz">Obrazek na Discorda</button></div></header>
    <div class="rk-srod"><section class="sek"><header><div><h2>Miesiąc po miesiącu</h2><p>Liczba meczów od ${fDM(ms[0].t)} do ${fDM(ms.at(-1).t)}.</p></div></header>${miesiace(lol, cs, r)}</section>
    <div class="rk-gry${G.length > 1 ? '' : ' jedna'}">${G.map((g) => kolumna(g, adres, r)).join('')}</div>
    <section class="sek"><header><div><h2>Dni</h2><p>${G.length > 1 ? 'Obie gry razem. ' : ''}Zielony dzień był na plus, czerwony na minus.</p></div></header>${dniRoku(ms, r)}<div class="panel">${kalendarz(ms, r)}</div></section>
    <section class="sek" id="obraz"><header><div><h2>Obrazek na Discorda</h2><p>Skopiuj i wklej na czacie skrótem Ctrl V.</p></div><div class="rk-prz"><button class="mbtn gl" data-obraz="kopiuj">Kopiuj obrazek</button><button class="mbtn" data-obraz="pobierz">Pobierz PNG</button></div></header><canvas id="plakat" data-rok="${r}" width="1600" height="900" role="img" aria-label="Obrazek z podsumowaniem ${r} roku"></canvas></section></div>`;
}

/* ---------- obrazek ---------- */
const wczytaj = (src) => new Promise((ok) => { if (!src) return ok(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
export async function plakat(cv) {
  const r = cv.dataset.rok; if (cv.dataset.ok) return; cv.dataset.ok = '1';
  const lol = rokGry('lol', r), cs = rokGry('cs', r), G = [lol, cs].filter(Boolean), W = 1600, H = 900, c = cv.getContext('2d');
  const [obr] = await Promise.all([Promise.all(G.map((g) => wczytaj(g.gra === 'cs' ? url.mapa(g.top) && `dane/mapy/${encodeURIComponent(g.top)}.jpg` : url.splash(g.top)))), ...['800 90px Archivo', '600 30px Archivo', '700 90px Cinzel'].map((f) => document.fonts.load(f, 'Mój ąęłśżź 2026').catch(() => 0))]);
  c.fillStyle = '#07090d'; c.fillRect(0, 0, W, H); const dwa = G.length > 1;
  G.forEach((g, i) => { // połówki po skosie, tak jak karta „LoL razem” w lobby
    const lewa = i === 0, x0 = dwa && !lewa ? 690 : 0, x1 = dwa && lewa ? 910 : W, im = obr[i]; c.save(); c.beginPath();
    if (dwa) { const p = lewa ? [[0, 0], [905, 0], [685, H], [0, H]] : [[915, 0], [W, 0], [W, H], [695, H]]; p.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y))); } else c.rect(0, 0, W, H);
    c.clip(); c.fillStyle = g.gra === 'cs' ? '#1c130e' : '#0b1626'; c.fillRect(0, 0, W, H);
    if (im) { const sk = Math.max((x1 - x0) / im.width, H / im.height), sz = im.width * sk, wy = im.height * sk; c.drawImage(im, x0 + (x1 - x0 - sz) / 2, (H - wy) * 0.3, sz, wy); }
    const gr = c.createLinearGradient(0, 0, 0, H), k = g.gra === 'cs' ? '8,8,10' : '5,11,20'; [[0, 0.72], [0.28, 0.25], [0.5, 0.45], [0.74, 0.93], [1, 0.98]].forEach(([p, a]) => gr.addColorStop(p, `rgba(${k},${a})`)); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.restore();
  });
  if (dwa) { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f0cd84'); gr.addColorStop(1, '#ff7a3d'); c.strokeStyle = gr; c.lineWidth = 6; c.beginPath(); c.moveTo(910, -5); c.lineTo(690, H + 5); c.stroke(); }
  const t = (s, x, y, f, k = '#fff', wyr = 'left', mx) => { c.font = f; c.fillStyle = k; c.textAlign = wyr; c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 16; c.fillText(s, x, y, mx); c.shadowBlur = 0; };
  t(`Mój ${r}`, W / 2, 128, '800 104px Archivo', '#fff', 'center'); t(`${mecze(suma(G, (g) => g.b.n))}, ${godz(suma(G, (g) => g.sek))} w grze`, W / 2, 184, '600 34px Archivo', '#e6e3da', 'center');
  G.forEach((g, i) => {
    const pr = dwa && i === 1, x = pr ? W - 64 : 64, wy = pr ? 'right' : 'left', A = g.gra === 'cs', ty = A ? 'Archivo' : 'Cinzel', ak = A ? '#ffb08a' : '#f3e2b6', { s, b } = g, mx = dwa ? 560 : 1400;
    t(nazwaGry(g), x, 486, '600 30px Archivo', ak, wy); t(nazwaTop(g), x, 562, `${A ? 800 : 700} 78px ${ty}`, '#fff', wy, mx); t(`${A ? 'mapa' : 'champion'} roku`, x, 602, '600 28px Archivo', '#d5d2ca', wy);
    t(pc(b.wr, 1), x, 706, '800 92px Archivo', b.wr > 0.5 ? (A ? '#35d3aa' : '#6fb2fb') : b.wr < 0.5 ? '#ff7f7a' : '#fff', wy); t(`${wygr(b.w)}, ${por(b.l)}`, x, 750, '600 30px Archivo', '#fff', wy);
    t(A ? `${l(s.kd, 2)} K/D, ${l(s.adr)} ADR, ${pc(s.hs)} headshotów` : `${l(s.kda, 2)} KDA${s.k5 ? `, ${l(s.k5)} ${odm(s.k5, 'penta kill', 'penta kille', 'penta killi')}` : ''}`, x, 794, '500 28px Archivo', '#d5d2ca', wy, mx);
    if (g.kompan) t(`Kompan: ${krotkiNick(nick(g.gra, g.kompan.id))}, ${mecze(g.kompan.n)} razem`, x, 836, '500 28px Archivo', '#d5d2ca', wy, dwa ? 500 : 1400);
  });
  t('igordm0.github.io/staty', W - 64, 876, '500 22px Archivo', '#a7a39a', 'right');
}
