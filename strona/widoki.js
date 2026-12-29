// Widoki statystyk. Każdy dostaje A (adres), ms (mecze po filtrach) i K (konto).
import * as L from './licz.js';
import { LOL, LOL_POMIN, CS } from './pola.js';
import * as U from './ui.js';
import { ekipa, trybyKonta } from './lobby.js';
const { D, e, l, pc, odm, mecze, wygr, por, wl, czas, duza, mapa, champ, krotkiNick, POZ, TRYB, url, iChamp, iItem, iCzar, iRuna, iRola, nick, ikonaGracza, pasek, pasmo, wykres, tabela, KOL, zBilansem, poIlosci, mala, MALO, fDzien, fKrotko, fGodz, fKlucz, fMies, fTyg, fH, fMc, fDM, barwa, iMapa, odznaka } = U;
const { suma, dziel, bilans, grupuj } = L;

let adres; export const ustawAdres = (f) => { adres = f; };
export const ZAKL = {
  cs: [['ogolnie', 'Ogólnie'], ['mecze', 'Mecze'], ['gracze', 'Gracze'], ['mapy', 'Mapy'], ['kiedy', 'Kiedy wygrywam'], ['wszystko', 'Wszystkie staty'], ['rekordy', 'Rekordy']],
  lol: [['ogolnie', 'Ogólnie'], ['mecze', 'Mecze'], ['championi', 'Championi'], ['kontry', 'Kontry'], ['gracze', 'Gracze'], ['buildy', 'Buildy'], ['kiedy', 'Kiedy wygrywam'], ['wszystko', 'Wszystkie staty'], ['rekordy', 'Rekordy'], ['mistrzostwo', 'Mistrzostwo']],
};
const panel = (tyt, tresc, { opis = '', link = '', kl = '' } = {}) => (tresc ? `<section class="panel ${kl}"><header><h2>${tyt}</h2>${link}</header>${opis ? `<p class="opis">${opis}</p>` : ''}${tresc}</section>` : '');
const wiec = (A, w, t) => `<a class="wl-link" href="${e(adres(A.k, w))}">${t}</a>`;
const kda = (k, d, a) => l((k + a) / (d || 1), 2);
const godz = (s) => { const h = s / 3600; return h >= 100 ? `${l(h)} godz.` : `${l(h, 1)} godz.`; };
const gLink = (A, id) => adres(A.k, 'gracz', nick(A.gra, id));
const jego = (gra, on) => { const S = (i) => suma(on, (p) => p[i]); return gra === 'cs' ? dziel(S(2), S(3)) : dziel(S(3) + S(5), S(4) || 1); };
const moje = (gra, ms) => (gra === 'cs' ? L.statyCs(ms).kd : L.statyLol(ms).kda);

/* ---------- karty, kalendarz, wykresy ---------- */
const kartyChamp = (A, ms, ile = 6) => `<div class="kchamp">${poIlosci(grupuj(ms, (m) => m.ja.ch)).slice(0, ile).map((x) => { const s = L.statyLol(x.ms); return `<a class="kch" href="${e(adres(A.k, 'champion', x.naz))}"><img src="${e(url.karta(x.naz))}" alt="" loading="lazy"><div><b>${e(champ(x.naz))}</b><span>${mecze(x.n)}</span><p><strong class="${barwa(x.wr)}">${pc(x.wr)}</strong><span>${l(s.kda, 2)} KDA</span></p>${pasek(x)}</div></a>`; }).join('')}</div>`;
const kartyMap = (A, ms) => { const g = poIlosci(grupuj(ms, (m) => m.m)); return `<div class="kmap" style="--ile:${g.length > 5 ? Math.ceil(g.length / 2) : Math.max(3, g.length)}">${g.map((x) => { const s = L.statyCs(x.ms); return `<a class="km" href="${e(adres(A.k, 'mapa', x.naz))}">${iMapa(x.naz)}<b>${e(mapa(x.naz))}</b><span>${mecze(x.n)}, ${wl(x)}</span><p><strong class="${barwa(x.wr)}">${pc(x.wr)}</strong><span>${l(s.kd, 2)} K/D, ${l(s.adr)} ADR</span></p>${pasek(x)}</a>`; }).join('')}</div>`; };
export function kalendarz(ms, rok) { // ostatnie 12 miesięcy albo wybrany rok od stycznia do grudnia
  const dni = grupuj(ms, (m) => fKlucz(m.t)), dzis = Date.parse(rok ? `${rok}-12-31T12:00:00Z` : fKlucz(Date.now()) + 'T12:00:00Z'), st = Date.parse(`${rok}-01-01T12:00:00Z`), dow = (x) => (new Date(x).getUTCDay() + 6) % 7, pocz = rok ? st - dow(st) * 864e5 : dzis - (364 + dow(dzis)) * 864e5, R = 15, out = []; let mc = '', gl = '';
  for (let i = 0, t = pocz; t <= dzis; i++, t += 864e5) {
    const k = new Date(t).toISOString().slice(0, 10), x = dni.get(k), kol = Math.floor(i / 7), b = x && bilans(x), r = x ? b.w - b.l : 0, op = x ? 0.35 + 0.65 * Math.min(1, Math.abs(r) / 4) : 1;
    if (t < st) continue; // koniec poprzedniego roku w pierwszym tygodniu
    if (i % 7 === 0 || t === st) { const m = fMc(t); if (m !== mc) { if (kol < 51) gl += `<text x="${kol * R}" y="10">${m}</text>`; mc = m; } }
    out.push(`<rect x="${kol * R}" y="${16 + (i % 7) * R}" width="${R - 3}" height="${R - 3}" rx="2.500" class="${!x ? 'z' : r > 0 ? 'w' : r < 0 ? 'l' : 'r'}"${x ? ` opacity="${op.toFixed(2)}" data-dym="<b>${fKrotko(t)}</b>${mecze(b.n)}, ${wl(b)}"` : ''}/>`);
  }
  return `<div class="przew"><svg class="kal" viewBox="0 0 ${Math.ceil(((dzis - pocz) / 864e5 + 1) / 7) * R} ${16 + 7 * R}" role="img" aria-label="Kalendarz gier${rok ? ` z ${rok} roku` : ' z ostatniego roku'}">${gl}${out.join('')}</svg></div>`;
}
const forma = (ms) => { const k = L.kroczaca(ms); return k.length < 5 ? '' : wykres('forma', { h: 270, punkty: k.map((x) => ({ y: x.wr * 100, t: x.m.t })), prog: 50, os: { kroki: [5, 10, 20], f: (v) => l(v) + '%' }, dym: (x) => `<b>${l(x.y)}%</b>w 20 meczach do ${fKrotko(x.t)}`, opis: 'Winrate z 20 kolejnych meczów w czasie' }); };
function rangaWykres(A, K) {
  if (A.gra === 'cs') { const p = D.cs.elo.filter((x) => x[3] === 'cs2').map(([t, y]) => ({ t, y })); return p.length < 2 ? '' : panel('Elo', wykres('elo', { h: 240, punkty: p, os: { kroki: [25, 50, 100, 200, 500], f: (v) => l(v) }, dym: (x) => `<b>${l(x.y)} elo</b>${fKrotko(x.t)}, ${fGodz(x.t)}`, opis: 'Elo w czasie' })); }
  return D.lol.konta.map((k, i) => { if (K.nr !== undefined && K.nr !== i) return ''; const p = k.rangi.filter((r) => r.kolejka === 'RANKED_SOLO_5x5').map((r) => ({ t: r.t, y: L.rangaLp(r) })); return p.length < 2 ? '' : panel(`Ranga, ${e(U.nazwaKonta(i))}`, wykres('lp' + i, { h: 240, punkty: p, os: { kroki: [25, 50, 100, 200, 400], f: (v) => (v % 100 ? `${l(v % 100)} LP` : L.lpTekst(v).replace(/, .*/, '')), fk: (v) => `${v % 100} LP` }, dym: (x) => `<b>${L.lpTekst(x.y)}</b>${fKrotko(x.t)}, ${fGodz(x.t)}`, opis: 'Ranga w czasie' })); }).join('');
}
// Średnie z meczu: [nazwa, wartość, zapis, wyjaśnienie, kierunek]. Kierunek 1: im więcej, tym lepiej, -1: im mniej, tym lepiej, 0: bez oceny.
const d0 = (v) => l(v), d1 = (v) => l(v, 1), d2 = (v) => l(v, 2), cz0 = (v) => (v == null ? '–' : czas(v));
const JAK = {
  cs: [['Strzelanie', [['K/D', (s) => s.kd, d2, 'zabójstwa na jedną śmierć', 1], ['ADR', (s) => s.adr, d1, 'obrażenia na rundę', 1], ['Zabójstwa na rundę', (s) => s.kr, d2, '', 1], ['Headshoty', (s) => s.hs, pc, 'część zabójstw w głowę', 1], ['Zabójstwa', (s) => s.k, d1, '', 1], ['Śmierci', (s) => s.d, d1, '', -1], ['Asysty', (s) => s.a, d1, '', 1], ['MVP', (s) => s.mvp, d1, 'gwiazdki za rundę', 1]]],
    ['Wejścia i clutche', [['Pierwsze zabójstwa', (s) => s.fk, d1, 'pierwszy kill w rundzie', 1], ['Wygrane entry', (s) => s.wejscia, pc, 'wygrane pierwsze pojedynki', 1], ['Wygrane 1 na 1', (s) => s.c1, pc, '', 1], ['Wygrane 1 na 2', (s) => s.c2, pc, '', 1]]],
    ['Granaty i rundy', [['Obrażenia z granatów', (s) => s.ud, d0, '', 1], ['Oślepieni wrogowie', (s) => s.ef, d1, '', 1], ['Wygrane rundy', (s) => s.runda, pc, '', 1]]]],
  lol: [['Walka', [['KDA', (s) => s.kda, d2, 'zabójstwa i asysty na jedną śmierć', 1], ['Zabójstwa', (s) => s.k, d1, '', 1], ['Śmierci', (s) => s.d, d1, '', -1], ['Asysty', (s) => s.a, d1, '', 1], ['Udział w killach', (s) => s.kp, pc, 'przy ilu killach drużyny byłem', 1], ['Solo kille', (s) => s.sk, d1, 'zabójstwa bez pomocy', 1], ['Pierwsza krew', (s) => s.fb, pc, 'w ilu meczach jest moja', 1], ['Czas na szaro', (s) => s.zy, cz0, 'ile czekam na odrodzenie', -1]]],
    ['Farma i złoto', [['CS na minutę', (s) => s.cs, d1, 'miniony i potwory', 1], ['CS do 10. minuty', (s) => s.cs10, d1, 'same miniony', 1], ['Złoto na minutę', (s) => s.g, d0, '', 1]]],
    ['Obrażenia, wieże i wizja', [['Obrażenia na minutę', (s) => s.dmg, d0, 'tylko w championów', 1], ['Udział w obrażeniach', (s) => s.dp, pc, 'moja część obrażeń drużyny', 1], ['Udział w wieżach', (s) => s.tw, d1, 'zniszczone ze mną', 1], ['Wizja na minutę', (s) => s.v, d2, 'wardy i ich niszczenie', 1]]]],
};
const CZAS_M = ['Czas meczu', (s) => s.c, cz0];
function porownanie(A, ms, kolumny) {
  const st = A.gra === 'cs' ? L.statyCs : L.statyLol, K = (kolumny || [['Całość', ms], ['Ostatnie 20', ms.slice(-20)], ['Wygrane', ms.filter((m) => m.w)], ['Porażki', ms.filter((m) => !m.w)]]).map(([n, x]) => [n, x, st(x)]);
  const W = [...JAK[A.gra].flatMap((g) => g[1]), ...(A.gra === 'lol' ? [CZAS_M] : [])];
  return `<div class="przew"><table class="por"><thead><tr><th scope="col">Średnio w meczu</th>${K.map(([n]) => `<th scope="col">${e(n)}</th>`).join('')}</tr></thead><tbody>${kolumny ? `<tr><td>Winrate</td>${K.map(([, x]) => `<td><b>${pc(bilans(x).wr, 1)}</b></td>`).join('')}</tr>` : ''}${W.map(([n, v, f]) => `<tr><td>${n}</td>${K.map(([, , s], i) => `<td>${i ? f(v(s)) : `<b>${f(v(s))}</b>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const topGracze = (A, ms, ile = 8) => { const w = L.gracze(ms, 'A').filter((x) => x.n >= 3).sort((a, b) => b.n - a.n).slice(0, ile); return w.length ? tabela(A, { id: 'x', sort: '-', kl: 'mala', kol: [{ k: 'k', n: 'Gracz', h: (x) => `<a class="nz" href="${e(gLink(A, x.id))}">${ikonaGracza(A.gra, x.id, 28)}<span>${e(krotkiNick(nick(A.gra, x.id)))}</span></a>` }, KOL.pas, KOL.wr, KOL.wl], wiersze: w.map((x) => ({ ...x, href: gLink(A, x.id) })) }) : ''; };

/* ---------- lista meczów ---------- */
const nazwiska = (A, m, s) => m[s].map((p) => `<a class="os${U.STALI[A.gra].has(p[0]) ? ' zn' : ''}" href="${e(gLink(A, p[0]))}">${A.gra === 'lol' ? iChamp(p[1], 18, 'ich ms') : ''}<span>${e(krotkiNick(nick(A.gra, p[0])))}</span></a>`).join('');
const multi = (j) => (j.k5 ? 'Penta kill' : j.k4 ? 'Quadra kill' : j.k3 ? 'Triple kill' : '');
function rzadLol(A, m) {
  const j = m.ja, link = e(adres(A.k, 'mecz', m.i)), ar = m.tr === 'arena', vs = m.o !== undefined ? m.B[m.o] : null;
  return `<article class="rzad ${m.w ? 'w' : 'l'}" data-href="${link}"><div class="r-wyn"><b>${ar && m.pl ? `${m.pl}. miejsce` : m.w ? 'Wygrana' : 'Porażka'}</b><span>${TRYB[m.tr]}</span>${A.k === 'lol' ? `<span class="kto-k">${e(U.nazwaKonta(m.k))}</span>` : ''}<span>${fDM(m.t)}, ${fGodz(m.t)}</span></div>
    <a class="r-ch" href="${link}" aria-label="Mecz: ${e(champ(j.ch))}">${iChamp(j.ch, 58)}<i>${j.lv}</i></a><div class="r-cr">${iCzar(j.cz[0], 24)}${iRuna(j.ru, 24)}${iCzar(j.cz[1], 24)}${iRuna(j.ru2, 24)}</div>
    <div class="r-kda"><b>${j.k} / <em>${j.d}</em> / ${j.a}</b><span>${j.d ? kda(j.k, j.d, j.a) + ' KDA' : 'bez śmierci'}</span>${multi(j) ? `<span class="multi">${multi(j)}</span>` : ''}</div>
    <div class="r-st">${ar ? '' : `<span><b>${j.cs}</b> CS (${l(j.cs / (m.c / 60), 1)})</span>`}<span><b>${pc(dziel(j.k + j.a, j.kt))}</b> udziału</span><span><b>${czas(m.c)}</b> czas gry</span></div><div class="r-st s2"><span><b>${l(j.dmg)}</b> obrażeń</span>${ar ? `<span><b>${l(j.tk)}</b> przyjętych</span>` : `<span><b>${j.v}</b> wizji</span>`}</div>
    <div class="r-it">${j.it.slice(0, 6).map((i) => iItem(i, 30)).join('')}${iItem(j.it[6], 30)}</div>
    <div class="r-vs s3">${vs ? `<small>przeciwko</small>${iChamp(vs[1], 34)}<span>${e(champ(vs[1]))}<small>${vs[3]}/${vs[4]}/${vs[5]}</small></span>` : ''}</div>
    <div class="r-dr${ar ? ' ar' : ''}"><div><span class="os ty">${iChamp(j.ch, 18, 'ich ms')}<span>${e(D.lol.konta[m.k].profil.nick)}</span></span>${nazwiska(A, m, 'A')}</div>${ar ? '' : `<div class="s2">${nazwiska(A, m, 'B')}</div>`}</div></article>`;
}
function rzadCs(A, m) {
  const j = m.ja, link = e(adres(A.k, 'mecz', m.i));
  return `<article class="rzad cs ${m.w ? 'w' : 'l'}" data-href="${link}"><div class="r-wyn"><b>${m.w ? 'Wygrana' : 'Porażka'}</b><span>${e(m.n || 'FACEIT')}</span><span>${fDM(m.t)}, ${fGodz(m.t)}</span></div><a class="r-map" href="${link}">${iMapa(m.m)}<b>${e(mapa(m.m))}</b></a><div class="r-sc">${m.s ? `${m.s[0]} : ${m.s[1]}` : ''}</div>
    ${j ? `<div class="r-kda"><b>${j.k} / <em>${j.d}</em> / ${j.a}</b><span>${l(j.d ? j.k / j.d : j.k, 2)} K/D</span></div><div class="r-st"><span><b>${l(j.adr)}</b> ADR</span><span><b>${pc(dziel(j.hs, j.k))}</b> headshotów</span></div><div class="r-st"><span><b>${l(j.k / m.ro, 2)}</b> na rundę</span><span><b>${j.mvp}</b> MVP</span></div><div class="r-st s2"><span><b>${j.ew} z ${j.en}</b> entry</span><span><b>${l(j.ud)}</b> z granatów</span></div>` : '<div class="r-st">brak statystyk</div>'}
    <div class="r-dr"><div><span class="os ty"><span>${e(D.cs.profil.nick)}</span></span>${nazwiska(A, m, 'A')}</div><div class="s2">${nazwiska(A, m, 'B')}</div></div></article>`;
}
function lista(A, ms, ile = 25, zDniami = true) {
  const pok = Number(A.f.pok) || ile, cz = ms.slice(-pok).reverse(), dni = grupuj(ms, (m) => fKlucz(m.t)); let dz = '', out = '';
  for (const m of cz) { const k = fKlucz(m.t); if (zDniami && k !== dz) { dz = k; const b = bilans(dni.get(k)); out += `<h3 class="dzien">${duza(fDzien(m.t))}<span class="${b.w > b.l ? 'w' : b.w < b.l ? 'l' : ''}">${wl(b)}</span></h3>`; } out += A.gra === 'cs' ? rzadCs(A, m) : rzadLol(A, m); }
  return `<div class="listam">${out}</div>${ms.length > cz.length ? `<button class="wiecej" data-pok="${pok + 50}">Pokaż starsze (zostało ${l(ms.length - cz.length)})</button>` : ''}`;
}

/* ---------- warunki ---------- */
const w = (naz, x, ik) => ({ naz, ik, ...bilans(x) });
function warunki(A, ms) {
  const dni = ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'], g = grupuj(ms, (m) => fTyg(m.t)), h = (m) => parseInt(fH(m.t), 10), s = L.sesje(ms), st = U.STALI[A.gra], ile = (m) => m.A.filter((p) => st.has(p[0])).length;
  const P = [];
  if (A.gra === 'lol') {
    const c = (a, b) => ms.filter((m) => m.tr !== 'arena' && m.c >= a * 60 && m.c < b * 60), z = ms.filter((m) => m.f !== undefined && m.tr !== 'aram');
    P.push(['Czas meczu', 'Jak długo trwał', [['do 20 min', 0, 20], ['20–25 min', 20, 25], ['25–30 min', 25, 30], ['30–35 min', 30, 35], ['35–40 min', 35, 40], ['ponad 40 min', 40, 999]].map(([n, a, b]) => w(n, c(a, b)))]);
    P.push(['Gdy jesteśmy pierwsi', 'Cel', [['k', 'Nasza pierwsza krew'], ['t', 'Nasza pierwsza wieża'], ['g', 'Nasze pierwsze larwy'], ['d', 'Nasz pierwszy smok'], ['h', 'Nasz pierwszy Herold'], ['b', 'Nasz pierwszy Baron'], ['i', 'Nasz pierwszy inhibitor']].map(([k, n]) => w(n, z.filter((m) => m.f.includes(k)))), 'Winrate, gdy to moja drużyna zdobyła cel jako pierwsza.']);
    P.push(['Gdy tracimy pierwsi', 'Cel', [['k', 'Ich pierwsza krew'], ['t', 'Ich pierwsza wieża'], ['g', 'Ich pierwsze larwy'], ['d', 'Ich pierwszy smok'], ['h', 'Ich pierwszy Herold'], ['b', 'Ich pierwszy Baron']].map(([k, n]) => w(n, z.filter((m) => !m.f.includes(k) && (k === 'k' || m.ce?.[k]?.[1] > 0)))), 'Winrate, gdy cel jako pierwsi zdobyli przeciwnicy.']);
    P.push(['Strona mapy', 'Strona', [w('Niebieska', ms.filter((m) => m.s === 'n')), w('Czerwona', ms.filter((m) => m.s === 'c'))]]);
    P.push(['Role', 'Rola', Object.entries(POZ).map(([k, n]) => w(n, ms.filter((m) => m.ja.po === k), iRola(k, 22)))]);
    P.push(['Tryby', 'Tryb', poIlosci(grupuj(ms, (m) => TRYB[m.tr]))]);
    P.push(['Moje śmierci', 'Ile razy ginę', [['0–2', 0, 2], ['3–5', 3, 5], ['6–8', 6, 8], ['9–11', 9, 11], ['12 i więcej', 12, 99]].map(([n, a, b]) => w(n, ms.filter((m) => m.ja.d >= a && m.ja.d <= b)))]);
    P.push(['Patche', 'Patch', zBilansem(grupuj(ms, (m) => m.p)).sort((a, b) => b.ost - a.ost).slice(0, 10)]);
  } else {
    P.push(['Mapy', 'Mapa', poIlosci(grupuj(ms, (m) => mapa(m.m)))]);
    P.push(['Jak wyrównany mecz', 'Różnica rund', [['1–2 rundy', 1, 2], ['3–5 rund', 3, 5], ['6–8 rund', 6, 8], ['9 i więcej', 9, 99]].map(([n, a, b]) => w(n, ms.filter((m) => m.s && Math.abs(m.s[0] - m.s[1]) >= a && Math.abs(m.s[0] - m.s[1]) <= b)))]);
    const ro = ms.filter((m) => m.r?.[0] && m.r[1]).map((m) => [m, m.r[1] - m.r[0]]);
    P.push(['Siła przeciwników', 'Średnie elo rywali', [['Ponad 30 wyższe', 30, 1e4], ['10–30 wyższe', 10, 30], ['Prawie równe', -10, 10], ['10–30 niższe', -30, -10], ['Ponad 30 niższe', -1e4, -30]].map(([n, a, b]) => w(n, ro.filter(([, r]) => (a >= 10 ? r > a : r >= a) && (b <= -10 ? r < b : r <= b)).map(([m]) => m))), 'Średnie elo ich drużyny w porównaniu z naszą.']);
    P.push(['Czas meczu', 'Jak długo trwał', [['do 25 min', 0, 25], ['25–35 min', 25, 35], ['35–45 min', 35, 45], ['ponad 45 min', 45, 999]].map(([n, a, b]) => w(n, ms.filter((m) => m.c && m.c >= a * 60 && m.c < b * 60)))]);
    P.push(['Moje K/D w meczu', 'K/D', [['poniżej 0,7', 0, 0.7], ['0,7–1', 0.7, 1], ['1–1,3', 1, 1.3], ['1,3–1,7', 1.3, 1.7], ['1,7 i więcej', 1.7, 99]].map(([n, a, b]) => w(n, ms.filter((m) => { if (!m.ja) return false; const k = m.ja.k / (m.ja.d || 1); return k >= a && k < b; })))]);
  }
  P.push(['Mecz po meczu', 'Który mecz', [['1. mecz', (x) => x.nr === 1], ['2. mecz', (x) => x.nr === 2], ['3. mecz', (x) => x.nr === 3], ['4. mecz', (x) => x.nr === 4], ['5. i kolejne', (x) => x.nr > 4], ['Po wygranej', (x) => x.po === 1], ['Po porażce', (x) => x.po === 0]].map(([n, f]) => w(n, s.filter(f).map((x) => x.m))), 'Kolejne mecze bez przerwy dłuższej niż 3 godziny.']);
  P.push(['Ze znajomymi', 'Skład', [['Bez znajomych', 0], ['Z 1 znajomym', 1], ['Z 2 znajomymi', 2], ['Z 3 znajomymi', 3], ['Z 4 znajomymi', 4]].map(([n, i]) => w(n, ms.filter((m) => ile(m) === i))), `Znajomy to ktoś z co najmniej ${L.PROG_STALY} wspólnymi meczami.`]);
  P.push(['Dzień tygodnia', 'Dzień', dni.map((d) => w(duza(d), g.get(d) || []))]);
  P.push(['Godzina', 'Pora', [['0–6', 0, 6], ['6–10', 6, 10], ['10–14', 10, 14], ['14–18', 14, 18], ['18–21', 18, 21], ['21–24', 21, 24]].map(([n, a, b]) => w(n, ms.filter((m) => h(m) >= a && h(m) < b))), 'Według końca meczu.']);
  P.push(['Miesiące', 'Miesiąc', zBilansem(grupuj(ms, (m) => fMies(m.t))).reverse().slice(0, 14).map((x) => ({ ...x, naz: duza(x.naz) }))]);
  return P;
}
const warPanel = (A, [t, n, x, o]) => panel(t, x.some((y) => y.n) ? mala(A, n, x) : '', { opis: o });

/* ---------- mecz ---------- */
function meczLol(A, m) {
  const j = m.ja, p0 = D.lol.konta[m.k].profil, sz = D.szczegoly?.[m.i], KOLEJ = Object.keys(POZ), ar = m.tr === 'arena';
  const os = (s) => m[s].map((p, i) => ({ h: `<a class="nz" href="${e(gLink(A, p[0]))}">${e(krotkiNick(nick('lol', p[0])))}</a>`, ch: p[1], po: p[2], k: p[3], d: p[4], a: p[5], dmg: p[6], cs: p[7], g: p[8], x: sz?.[s === 'A' ? 0 : 1]?.[i] }));
  const ja = { h: `<span class="nz">${e(p0.nick)}</span>`, ...j, x: [j.it, j.cz, j.ru, j.lv, j.v, j.tk], ja: 1 }, wsz = [...os('A'), ja, ...os('B')], mx = Math.max(...wsz.map((p) => p.dmg));
  const t = (n, g, kl) => { const kt = suma(g, (p) => p.k); return panel(n, `<div class="przew"><table class="sklady"><thead><tr><th>Gracz</th><th></th><th>K/D/A</th><th>KDA</th><th>Udział</th><th>CS</th><th class="lewo">Obrażenia</th><th>Złoto</th><th>Wizja</th><th class="lewo">Przedmioty</th></tr></thead><tbody>${g.sort((a, b) => KOLEJ.indexOf(a.po) - KOLEJ.indexOf(b.po)).map((p) => `<tr class="${p.ja ? 'ja' : ''}"><td><div class="zi">${iChamp(p.ch, 40)}<div>${p.h}<small>${e(champ(p.ch))}${POZ[p.po] ? `, ${POZ[p.po]}` : ''}${p.x ? `, poziom ${p.x[3]}` : ''}</small></div></div></td><td>${p.x ? `<span class="r-cr">${iCzar(p.x[1][0], 20)}${iRuna(p.x[2], 20)}${iCzar(p.x[1][1], 20)}</span>` : ''}</td><td><b>${p.k} / ${p.d} / ${p.a}</b></td><td>${kda(p.k, p.d, p.a)}</td><td>${pc(dziel(p.k + p.a, kt))}</td><td>${p.cs}</td><td class="lewo"><span class="dmg"><b>${l(p.dmg)}</b><i style="width:${(100 * p.dmg / mx).toFixed(1)}%"></i></span></td><td>${l(p.g)}</td><td>${p.x ? p.x[4] : ''}</td><td class="lewo"><span class="itk">${p.x ? p.x[0].map((i) => iItem(i, 28)).join('') : ''}</span></td></tr>`).join('')}</tbody></table></div>`, { kl }); };
  const C = { t: 'Wieże', d: 'Smoki', b: 'Barony', h: 'Heroldy', g: 'Larwy', i: 'Inhibitory' };
  const cele = m.ce ? `<div class="cele">${Object.entries(C).map(([k, n]) => `<div><span>${n}</span><b>${m.ce[k][0]} : ${m.ce[k][1]}</b></div>`).join('')}</div>` : '';
  let ekipy = '';
  if (ar) { const g = new Map(); os('B').forEach((p) => { const k = p.x?.[6] || 0; g.set(k, [...(g.get(k) || []), p]); }); ekipy = [...g.values()].map((x, i) => t(`Przeciwna ekipa ${i + 1}`, x, 'l')).join(''); } else ekipy = t('Przeciwnicy', os('B'), 'l');
  return `<div class="hero maly"><div class="kto">${iChamp(j.ch, 96)}<div><h1>${ar && m.pl ? `${m.pl}. miejsce` : m.w ? 'Wygrana' : 'Porażka'}<small>${e(champ(j.ch))}</small></h1><p class="rangi">${TRYB[m.tr]}, ${e(U.nazwaKonta(m.k))} (${e(p0.serwer)}), ${fDzien(m.t)}, ${fGodz(m.t)}. Czas gry ${czas(m.c)}, patch ${e(m.p)}${m.pod ? ', koniec przez poddanie' : ''}.</p></div></div>${cele}</div><div class="uk1">${t('Moja drużyna', [...os('A'), ja], 'w')}${ekipy}</div>${wszystkoMeczu(A, m)}`;
}
function meczCs(A, m) {
  const j = m.ja, os = (s) => m[s].map((p) => ({ h: `<a class="nz" href="${e(gLink(A, p[0]))}">${ikonaGracza('cs', p[0], 32)}<span>${e(nick('cs', p[0]))}</span></a>`, lv: p[1], k: p[2], d: p[3], a: p[4], adr: p[5], hs: p[6], mvp: p[7] })), ja = { h: `<span class="nz">${D.cs.profil.avatar ? U.img(D.cs.profil.avatar, 'ig', 32) : ''}<span>${e(D.cs.profil.nick)}</span></span>`, lv: m.l, ...j, ja: 1 };
  const t = (n, g, r, kl) => panel(n, `<div class="przew"><table class="sklady"><thead><tr><th>Gracz</th><th>Poziom</th><th>K</th><th>D</th><th>A</th><th>K/D</th><th>ADR</th><th>HS</th><th>MVP</th></tr></thead><tbody>${g.sort((a, b) => (b.k || 0) - (a.k || 0)).map((p) => `<tr class="${p.ja ? 'ja' : ''}"><td>${p.h}</td><td>${odznaka(p.lv)}</td>${p.k === undefined ? '<td colspan="7">brak statystyk</td>' : `<td><b>${p.k}</b></td><td>${p.d}</td><td>${p.a}</td><td>${l(p.d ? p.k / p.d : p.k, 2)}</td><td>${l(p.adr)}</td><td>${pc(dziel(p.hs, p.k))}</td><td>${p.mvp}</td>`}</tr>`).join('')}</tbody></table></div>`, { opis: r ? `Średnie elo ${l(r)}.` : '', kl });
  return `<div class="hero maly"><div class="kto">${iMapa(m.m, 'mapka')}<div><h1>${m.w ? 'Wygrana' : 'Porażka'} ${m.s ? `${m.s[0]}:${m.s[1]}` : ''}<small>${e(mapa(m.m))}</small></h1><p class="rangi">${e(m.n || 'FACEIT')}, ${fDzien(m.t)}, ${fGodz(m.t)}.${m.c ? ` Trwał ${czas(m.c)}.` : ''}${/^https:\/\/www\.faceit\.com\//.test(m.u || '') ? ` <a href="${e(m.u)}" target="_blank" rel="noopener">Otwórz na FACEIT</a>` : ''}</p></div></div></div><div class="uk2">${t('Moja drużyna', [...os('A'), ja], m.r[0], 'w')}${t('Przeciwnicy', os('B'), m.r[1], 'l')}</div>${wszystkoMeczu(A, m)}`;
}

/* ---------- wszystkie statystyki ---------- */
const F = {
  sr: { i: (v) => l(v, v < 1 ? 2 : 1), l: (v) => l(v), u: (v) => pc(v, 1), pp: (v) => l(v, 1) + '%', b: (v) => pc(v, 1), s: czas, m: czas }, rek: { i: (v) => l(v, Number.isInteger(v) ? 0 : 2), l: (v) => l(v), u: (v) => pc(v), pp: (v) => l(v) + '%', b: () => '', s: czas, m: czas },
  suma: { i: (v) => l(v), l: (v) => l(v), b: (v) => `${l(v)} ${odm(v, 'raz', 'razy', 'razy')}`, s: godz },
};
const SREDNIE = /longest|kda|Ratio|Rate|per Round|PerMinute|Advantage|largest|Largest|max|earliest|shortest|ADR|champLevel|highest/;
function wszystko(A, ms) {
  const P = D.pelne[A.gra]; if (!P) return '<p class="pusto">Wczytuję wszystkie statystyki…</p>';
  const nr = new Map(P.pola.map((p, i) => [p, i])), slow = A.gra === 'cs' ? CS : LOL, opis = new Set(slow.flatMap((g) => g[1].map((x) => x[0])));
  const resztki = P.pola.filter((p) => !opis.has(p) && !LOL_POMIN.has(p)).map((p) => [p, p.replace(/^c\./, '')]), q = (A.f.q || '').toLowerCase(); let ileP = 0;
  const bezAreny = ms.filter((m) => m.tr !== 'arena'), licz = (k, t) => { const z = k === 'totalTimeSpentDead' ? bezAreny : ms; return L.pelne(nr.get(k), P.wiersze, z.map((m) => m.ix), z, t, t === 'm' || k === 'longestTimeSpentLiving'); };
  // Dwie kolumny układane po całych grupach, zawsze do tej krótszej, żeby tabela nie urywała się w połowie.
  const kol = [['', 0], ['', 0]];
  for (const [naz, pola] of [...slow, ...(resztki.length ? [['Pozostałe', resztki]] : [])]) {
    const w = pola.filter(([k, n]) => nr.has(k) && (!q || n.toLowerCase().includes(q) || naz.toLowerCase().includes(q))).map(([k, n, t = 'i']) => ({ k, n, t, s: licz(k, t) })).filter((x) => x.s.suma); ileP += w.length;
    if (!w.length) continue;
    const c = kol[0][1] <= kol[1][1] ? kol[0] : kol[1]; c[1] += w.length + 4;
    c[0] += panel(naz, `<div class="przew"><table class="staty"><thead><tr><th>Statystyka</th><th>Średnio</th><th>Wygrane</th><th>Porażki</th><th>Rekord</th><th>Razem</th></tr></thead><tbody>${w.map(({ k, n, t, s }) => `<tr><td>${e(n)}</td><td><b>${F.sr[t](s.sr)}</b></td><td>${s.w == null ? '–' : F.sr[t](s.w)}</td><td>${s.p == null ? '–' : F.sr[t](s.p)}</td><td>${s.ktory && t !== 'b' ? `<a href="${e(adres(A.k, 'mecz', s.ktory.i))}">${F.rek[t](s.rek)}</a>` : ''}</td><td>${F.suma[t] && !SREDNIE.test(k) ? F.suma[t](s.suma) : ''}</td></tr>`).join('')}</tbody></table></div>`);
  }
  return `<div class="nadtab"><p class="opis">${l(ileP)} ${odm(ileP, 'statystyka', 'statystyki', 'statystyk')} policzonych z ${l(ms.length)} ${odm(ms.length, 'meczu', 'meczów', 'meczów')}. Kliknij rekord, żeby otworzyć ten mecz.</p><input type="search" data-q placeholder="Szukaj statystyki" aria-label="Szukaj statystyki" value="${e(A.f.q || '')}"></div>${ileP ? `<div class="uk2 staty2">${kol.map((x) => `<div class="slup">${x[0]}</div>`).join('')}</div>` : '<p class="pusto">Nie ma takiej statystyki.</p>'}`;
}
function wszystkoMeczu(A, m) {
  const P = D.pelne[A.gra]; if (!P || !P.wiersze[m.ix]?.length) return ''; const w = P.wiersze[m.ix], nr = new Map(P.pola.map((p, i) => [p, i]));
  return `<h2 class="tytsek">Wszystkie moje statystyki z tego meczu</h2><div class="kolumny">${(A.gra === 'cs' ? CS : LOL).map(([naz, pola]) => { const x = pola.map(([k, n, t = 'i']) => [n, t, w[nr.get(k)]]).filter(([, , v]) => v); return x.length ? panel(naz, `<dl class="pary">${x.map(([n, t, v]) => `<div><dt>${n.replace(', średnia z meczów', '')}</dt><dd>${t === 'b' ? 'tak' : F.rek[t](v)}</dd></div>`).join('')}</dl>`) : ''; }).join('')}</div>`;
}

/* ---------- buildy ---------- */
function buildy(A, ms) {
  const z = ms.filter((m) => m.tr !== 'arena'), dd = D.lol.dd, g = (f) => { const x = new Map(); for (const m of z) for (const k of new Set(f(m))) { if (!k) continue; if (!x.has(k)) x.set(k, []); x.get(k).push(m); } return poIlosci(x).filter((y) => y.n > 1); };
  const tab = (id, n, w, h) => tabela(A, { id, sort: 'n.m', ile: 15, kl: 'mala', kol: [KOL.naz(n, (x) => `<span class="nz">${h(x.naz)}</span>`), KOL.pas, KOL.wr, KOL.wl, KOL.n], wiersze: w });
  const it = (k) => `${iItem(k, 30)}<span>${e(dd.it?.[k]?.[0] || k)}</span>`, ru = (k) => `${iRuna(k, 30)}<span>${e(dd.ru?.[k]?.[1] || k)}</span>`;
  return `<p class="opis nadopis">Bez Areny. Przedmioty liczą się, gdy mam je na koniec meczu.</p><div class="uk2">${panel('Gotowe przedmioty', tab('bi', 'Przedmiot', g((m) => m.ja.it.slice(0, 6).filter((i) => dd.it?.[i]?.[2] && !dd.it[i][3] && dd.it[i][1] >= 1600)), it))}<div class="slup">${panel('Główna runa', tab('br', 'Runa', g((m) => [m.ja.ru]), ru))}${panel('Drugie drzewko', tab('b2', 'Drzewko', g((m) => [m.ja.ru2]), ru))}${panel('Buty', tab('bb', 'Buty', g((m) => m.ja.it.slice(0, 6).filter((i) => dd.it?.[i]?.[3] && dd.it[i][1] > 300)), it))}${panel('Czary', tab('bc', 'Czary', g((m) => [[...m.ja.cz].sort((a, b) => a - b).join('-')]), (k) => `${k.split('-').map((c) => iCzar(+c, 28)).join('')}<span>${k.split('-').map((c) => e(dd.cz?.[c]?.[1] || c)).join(' + ')}</span>`))}</div></div>`;
}
function kontry(A, ms, min, ile = 60) {
  const x = zBilansem(grupuj(ms.filter((m) => m.o !== undefined), (m) => m.B[m.o][1])).filter((y) => y.n >= min).map((y) => ({ ...y, kda: L.statyLol(y.ms).kda, cs: suma(y.ms, (m) => m.ja.cs - m.B[m.o][7]) / y.n, zl: suma(y.ms, (m) => m.ja.g - m.B[m.o][8]) / y.n, dm: suma(y.ms, (m) => m.ja.dmg - m.B[m.o][6]) / y.n }));
  const zn = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + l(Math.abs(Math.round(v)));
  return x.length ? tabela(A, { id: 'k', sort: 'wr.r', ile, wiersze: x, kol: [KOL.naz('Przeciwnik', (y) => `<span class="nz">${iChamp(y.naz, 36)}<span>${e(champ(y.naz))}</span></span>`, (y) => champ(y.naz)), KOL.pas, KOL.wr, KOL.wl, KOL.n, { k: 'kda', n: 'Moje KDA', v: (y) => y.kda, h: (y) => l(y.kda, 2) }, { k: 'cs', n: 'Różnica CS', kl: 's3', v: (y) => y.cs, h: (y) => zn(y.cs) }, ...(ile < 20 ? [] : [{ k: 'zl', n: 'Różnica złota', kl: 's2', v: (y) => y.zl, h: (y) => zn(y.zl) }, { k: 'dm', n: 'Różnica obrażeń', kl: 's2', v: (y) => y.dm, h: (y) => zn(y.dm) }])] }) : '';
}
const minim = (A, d, op) => `<label class="lp">Od ilu meczów <select data-s="min">${op.map((v) => `<option${String(A.f.min || d) === String(v) ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`;

/* ---------- ogólnie ---------- */
const kolor = barwa;
const sek = (tyt, opis, tresc, link = '') => (tresc ? `<section class="sek"><header><div><h2>${tyt}</h2>${opis ? `<p>${opis}</p>` : ''}</div>${link}</header>${tresc}</section>` : '');
// Skrajne wyniki: mała próba ciągnie do 50%, więc 3–0 nie wygrywa z 40–20.
const ocena = (x) => (x.w + 5) / (x.n + 10);
const skrajne = (x, min) => { const y = x.filter((z) => z.n >= min).sort((a, b) => ocena(b) - ocena(a)); return y.length > 1 ? [y[0], y.at(-1)] : [null, null]; };
function najNaj(A, ms, W) { // dwa rzędy: co idzie najlepiej i co najgorzej, w tych samych kolumnach
  const cs = A.gra === 'cs', min = ms.length >= 300 ? 10 : ms.length >= 80 ? 5 : 3, war = (t) => (W.find((x) => x[0] === t) || ['', '', []])[2], kiedy = adres(A.k, 'kiedy'), tlo = (ch) => `<img class="tl" src="${e(url.splash(ch))}" alt="" loading="lazy">`;
  const gr = L.gracze(ms, 'A').map((x) => ({ ...x, naz: krotkiNick(nick(A.gra, x.id)), ik: ikonaGracza(A.gra, x.id, 58), href: gLink(A, x.id) })), pora = ['Pora dnia', war('Godzina').map((x) => ({ ...x, naz: `${x.naz.replace('–', ':00–')}:00`, href: kiedy }))];
  const kol = cs ? [['Mapa', poIlosci(grupuj(ms, (m) => m.m)).map((x) => ({ ...x, tl: iMapa(x.naz), href: adres(A.k, 'mapa', x.naz), naz: mapa(x.naz) }))], ['Z kim', gr], ['Skład', war('Ze znajomymi').map((x) => ({ ...x, href: kiedy }))], ['Dzień', war('Dzień tygodnia').map((x) => ({ ...x, href: kiedy }))], pora]
    : [['Champion', poIlosci(grupuj(ms, (m) => m.ja.ch)).map((x) => ({ ...x, tl: tlo(x.naz), href: adres(A.k, 'champion', x.naz), naz: champ(x.naz) }))], ['Rola', Object.entries(POZ).map(([k, n]) => ({ ...w(n, ms.filter((m) => m.ja.po === k)), ik: iRola(k, 50), href: adres(A.k, 'ogolnie', '', { rola: k }) }))], ['Z kim', gr], ['Przeciwko komu', zBilansem(grupuj(ms.filter((m) => m.o !== undefined), (m) => m.B[m.o][1])).map((x) => ({ ...x, tl: tlo(x.naz), href: adres(A.k, 'kontry'), naz: champ(x.naz) }))], pora];
  const S = kol.map(([t, x]) => [t, ...skrajne(x, min)]), kaf = (t, x, kl) => (x ? `<a class="fk ${kl}" href="${e(x.href)}">${x.tl || ''}<small>${t}</small>${x.ik ? `<span class="fi">${x.ik}</span>` : ''}<b>${e(x.naz)}</b><strong>${pc(x.wr)}</strong><span>${wl(x)} w ${l(x.n)} ${odm(x.n, 'meczu', 'meczach', 'meczach')}</span></a>` : `<div class="fk"><small>${t}</small><span>za mało meczów</span></div>`);
  return S.some((x) => x[1]) ? sek('Co mi idzie, a co nie', `Najlepszy i najgorszy wynik w każdej kategorii, licząc od ${min} meczów. Im więcej meczów, tym pewniejszy wynik.`, `<div class="naj"><h3 class="w">Najlepiej</h3>${S.map(([t, x]) => kaf(t, x, 'w')).join('')}<h3 class="l">Najgorzej</h3>${S.map(([t, , x]) => kaf(t, x, 'l')).join('')}</div>`) : '';
}
function jakGram(A, ms) {
  const st = A.gra === 'cs' ? L.statyCs : L.statyLol, s = st(ms), wy = st(ms.filter((m) => m.w)), pr = st(ms.filter((m) => !m.w)), os = ms.length >= 40 ? st(ms.slice(-20)) : null;
  const slupek = (v, mx, kl, f) => `<td class="po"><span>${f(v)}</span><i class="${kl}" style="width:${v && mx ? (100 * v / mx).toFixed(0) : 0}%"></i></td>`;
  const tab = ([tyt, pola]) => panel(tyt, `<table class="jak"><thead><tr><th scope="col">Średnio w meczu</th><th scope="col">Zawsze</th>${os ? '<th scope="col">Ostatnie 20</th>' : ''}<th scope="col">Gdy wygrywam</th><th scope="col">Gdy przegrywam</th></tr></thead><tbody>${pola.map(([n, v, f, opis, kier]) => {
    const a = v(s), o = os && v(os), zm = a && o != null ? (o - a) / a : 0, lepiej = Math.abs(zm) < 0.04 ? '' : zm * kier > 0 ? 'w' : 'l', mx = Math.max(v(wy) || 0, v(pr) || 0);
    return `<tr><th scope="row">${n}${opis ? `<small>${opis}</small>` : ''}</th><td><b>${f(a)}</b></td>${os ? `<td class="${lepiej}">${lepiej ? `<i class="strz" aria-label="${lepiej === 'w' ? 'lepiej' : 'gorzej'} niż zwykle">${zm > 0 ? '▲' : '▼'}</i>` : ''}${f(o)}</td>` : ''}${slupek(v(wy), mx, 'w', f)}${slupek(v(pr), mx, 'l', f)}</tr>`;
  }).join('')}</tbody></table>`);
  const [g1, ...rest] = JAK[A.gra];
  return `<div class="uk2">${tab(g1)}<div class="slup">${rest.map(tab).join('')}</div></div>`;
}
function kontaObok(A, ms) { // tylko przy sumie: te same liczby dla każdego konta osobno
  const x = D.lol.konta.map((_, i) => ({ K: U.konto('lol' + i), ms: ms.filter((m) => m.k === i) })).filter((y) => y.ms.length).map((y) => ({ ...y, ...bilans(y.ms), s: L.statyLol(y.ms), ch: poIlosci(grupuj(y.ms, (m) => m.ja.ch))[0].naz, href: adres('lol' + y.K.nr, 'ogolnie') }));
  return x.length < 2 ? '' : panel('Konta obok siebie', tabela(A, { id: 'x', sort: '-', kl: 'obok', wiersze: x, kol: [{ n: 'Konto', h: (y) => `<a class="nz" href="${e(y.href)}">${y.K.avatar ? U.img(y.K.avatar, 'ig', 40) : ''}<span>${e(y.K.nazwa)}</span></a>` }, { n: 'Ranga', kl: 'lewo', h: (y) => `${e(y.K.ranga)}${y.K.punkty ? ', ' + e(y.K.punkty) : ''}` }, KOL.pas, KOL.wr, KOL.wl, KOL.n, { n: 'KDA', h: (y) => l(y.s.kda, 2) }, { n: 'CS na minutę', kl: 's3', h: (y) => l(y.s.cs, 1) }, { n: 'Obrażenia na minutę', kl: 's3', h: (y) => l(y.s.dmg) }, { n: 'Najczęściej gram', kl: 'lewo s2', h: (y) => `<span class="nz">${iChamp(y.ch, 34)}<span>${e(champ(y.ch))}</span></span>` }] }));
}
// Ostatnie granie: mecze od ostatniej przerwy dłuższej niż 3 godziny, w porównaniu z tym, jak gram zwykle.
function ostatnieGranie(A, ms, K) {
  const S = []; for (const y of L.sesje(ms)) if (y.nr === 1) S.push([y.m]); else S.at(-1).push(y.m);
  const z = S.at(-1), cs = A.gra === 'cs', b = bilans(z), g = cs ? L.statyCs(z) : L.statyLol(z), zw = cs ? L.statyCs(ms) : L.statyLol(ms), p = (m) => m.t - (m.c || 0) * 1000, te = z.slice(-10);
  const ra = cs ? D.cs.elo.filter((y) => y[3] === 'cs2').map((y) => [y[0], y[1]]) : K.nr === undefined ? [] : D.lol.konta[K.nr].rangi.filter((r) => r.kolejka === 'RANKED_SOLO_5x5').map((r) => [r.t, L.rangaLp(r)]);
  const przed = ra.filter(([t]) => t <= p(z[0])).at(-1), po = ra.at(-1), zm = przed && po[0] > przed[0] ? po[1] - przed[1] : null;
  const liczby = [[cs ? 'K/D' : 'KDA', cs ? g.kd : g.kda, cs ? zw.kd : zw.kda, 2], cs ? ['ADR', g.adr, zw.adr, 0] : ['CS na minutę', g.cs, zw.cs, 1], cs ? ['Headshoty', g.hs, zw.hs, '%'] : ['Udział w killach', g.kp, zw.kp, '%']].filter((y) => y[1] != null), f = (v, d) => (d === '%' ? pc(v) : l(v, d));
  const kaf = te.map((m) => `<a class="og ${m.w ? 'w' : 'l'}" href="${e(adres(A.k, 'mecz', m.i))}">${cs ? iMapa(m.m) : `<img class="tl" src="${e(url.splash(m.ja.ch))}" alt="" loading="lazy">`}<small>${fGodz(m.t)}</small><b>${e(cs ? mapa(m.m) : champ(m.ja.ch))}</b><strong>${cs && m.s ? `${m.s[0]}:${m.s[1]}` : m.w ? 'Wygrana' : 'Porażka'}</strong><span>${m.ja ? `${m.ja.k} / ${m.ja.d} / ${m.ja.a}` : ''}</span></a>`).join('');
  const wcz = S.slice(-7, -1).reverse().map((y) => { const q = bilans(y), v = cs ? L.statyCs(y).kd : L.statyLol(y).kda; return `<li><span>${fDM(p(y[0]))}<small>${fGodz(p(y[0]))}–${fGodz(y.at(-1).t)}</small></span>${U.mini(y, 14)}<b class="${kolor(q.wr)}">${wl(q)}</b><span>${l(v, 2)} ${cs ? 'K/D' : 'KDA'}</span></li>`; }).join('');
  return sek('Ostatnie granie', `${duza(fDzien(p(z[0])))}, od ${fGodz(p(z[0]))} do ${fGodz(z.at(-1).t)}.${z.length > te.length ? ` Poniżej ostatnie ${te.length} z ${z.length} meczów.` : ''}`, `<div class="ogr"><div class="ogl"><b class="${kolor(b.wr)}">${wl(b)}</b>${zm === null ? '' : `<p class="ogz ${zm > 0 ? 'w' : zm < 0 ? 'l' : ''}">${zm > 0 ? '+' : zm < 0 ? '−' : ''}${l(Math.abs(zm))} ${cs ? 'elo' : 'LP'}</p>`}<dl>${liczby.map(([n, v, y, d]) => `<div><dt>${n}</dt><dd>${f(v, d)}<small>zwykle ${f(y, d)}</small></dd></div>`).join('')}</dl></div><div class="ogk" style="--ile:${te.length > 5 ? Math.ceil(te.length / 2) : te.length};--sz:${te.length === 1 ? 420 : te.length === 2 ? 290 : te.length === 3 ? 240 : 200}px">${kaf}</div>${wcz ? `<div class="ogw"><h3>Wcześniej</h3><ul>${wcz}</ul></div>` : ''}</div>`, wiec(A, 'mecze', 'Wszystkie mecze'));
}
function ogolnie(A, ms, K) {
  const cs = A.gra === 'cs', b = bilans(ms), s = cs ? L.statyCs(ms) : L.statyLol(ms), W = warunki(A, ms), war = (t) => warPanel(A, W.find((x) => x[0] === t) || ['', '', []]), ost = ms.slice(-20), bo = bilans(ost), rozn = Math.round((bo.wr - b.wr) * 100), sek_ = suma(ms, (m) => m.c), f = A.f;
  const opisF = [cs ? (f.mapa ? mapa(f.mapa) : 'wszystkie mapy') : (trybyKonta(K.ms).find(([k]) => k === (f.tryb || '')) || ['', ''])[1].replace('Wszystkie', 'wszystkie tryby'), !cs && f.rola ? POZ[f.rola] : '', ekipa(f).length ? 'razem z ' + ekipa(f).map(krotkiNick).join(', ') : ''].filter(Boolean).join(', ');
  const kafel = (t, duze, pod, kl = '', dod = '') => `<div class="bl"><h3>${t}</h3><b class="${kl}">${duze}</b>${dod}<p>${pod}</p></div>`;
  const bil = [
    kafel('Winrate', pc(b.wr, 1), `${wygr(b.w)}, ${por(b.l)}`, kolor(b.wr, 1), pasek(b)),
    cs ? kafel('K/D', l(s.kd, 2), `${l(s.adr, 1)} ADR, ${pc(s.hs)} headshotów`) : kafel('KDA', l(s.kda, 2), `Średnio ${l(s.k, 1)} / ${l(s.d, 1)} / ${l(s.a, 1)}`),
    ms.length > 20 ? kafel('Forma, ostatnie 20', pc(bo.wr), rozn ? `O ${Math.abs(rozn)} ${odm(Math.abs(rozn), 'punkt', 'punkty', 'punktów')} ${rozn > 0 ? 'lepiej' : 'gorzej'} niż zwykle` : 'Tak samo jak zwykle', kolor(bo.wr), pasek(bo)) : '',
    kafel('Czas w grze', godz(sek_), `${mecze(b.n)}${cs ? ` i ${l(suma(ms, (m) => m.ro))} rund` : ''}, średnio ${czas(sek_ / b.n)}`),
  ].join('');
  const rywale = cs ? [] : zBilansem(grupuj(ms.filter((m) => m.o !== undefined), (m) => m.B[m.o][1])).filter((y) => y.n >= 4).map((y) => ({ ...y, naz: champ(y.naz), ik: iChamp(y.naz, 34) })), por10 = (z) => rywale.filter((y) => (0.5 - y.wr) * z > 0).sort((x, y) => z * (ocena(x) - ocena(y))).slice(0, 10);
  return `<header class="tyt"><h1>${e(K.nazwa)}</h1><p>${mecze(b.n)} od ${fKrotko(ms[0].t)} do ${fKrotko(ms.at(-1).t)}, ${e(opisF)}</p></header>
    <div class="bilans">${bil}</div>${pasmo(ms, 'g')}${A.k === 'lol' ? kontaObok(A, ms) : ''}
    ${ostatnieGranie(A, ms, K)}
    ${najNaj(A, ms, W)}
    ${sek('Jak gram', 'Średnie z meczu. Strzałka mówi, czy ostatnie 20 meczów jest lepsze, czy gorsze niż zwykle.', jakGram(A, ms), wiec(A, 'wszystko', 'Wszystkie staty'))}
    ${cs ? sek('Mapy', '', kartyMap(A, ms), wiec(A, 'mapy', 'Wszystkie mapy')) : sek('Najczęściej grani championi', '', kartyChamp(A, ms), wiec(A, 'championi', 'Wszyscy championi'))}
    ${sek(cs ? 'Z kim gram' : 'Z kim i przeciwko komu', cs ? 'Winrate, gdy gramy w jednej drużynie.' : 'Rywale to championi z mojej linii, co najmniej 4 mecze.', `<div class="uk3">${panel('Najczęściej gram z', topGracze(A, ms, 10), { link: wiec(A, 'gracze', 'Wszyscy') })}${cs ? war('Ze znajomymi') + war('Jak wyrównany mecz') : panel('Najtrudniejsi rywale', por10(1).length ? mala(A, 'Champion', por10(1)) : '', { link: wiec(A, 'kontry', 'Wszyscy') }) + panel('Najłatwiejsi rywale', por10(-1).length ? mala(A, 'Champion', por10(-1)) : '')}</div>`)}
    ${sek('Kiedy wygrywam', 'Kreska na środku paska to 50%.', `<div class="uk3">${cs ? war('Moje K/D w meczu') + war('Siła przeciwników') : war('Role') + war('Tryby')}${war('Czas meczu')}${war('Godzina')}${war('Dzień tygodnia')}${war('Mecz po meczu')}</div>`, wiec(A, 'kiedy', 'Więcej warunków'))}
    ${sek('Jak to szło w czasie', '', `<div class="czasw"><div class="slup">${panel('Forma', forma(ms), { opis: 'Winrate z 20 meczów przed każdym punktem.' })}${rangaWykres(A, K)}${panel('Rok gier', kalendarz(ms), { opis: 'Niebieski dzień był na plus, czerwony na minus. Im mocniejszy kolor, tym bardziej.'.replace('Niebieski', cs ? 'Zielony' : 'Niebieski') })}</div>${war('Miesiące')}</div>`)}
    ${sek('Ostatnie mecze', '', lista(A, ms.slice(-10), 10, false), wiec(A, 'mecze', 'Wszystkie mecze'))}`;
}

export const V = {
  ogolnie,
  mecze: (A, ms) => lista(A, ms),
  gracze: (A, ms) => {
    const pr = A.f.str === 'B', min = Number(A.f.min) || (pr ? 2 : 3), q = (A.f.q || '').toLowerCase(), cs = A.gra === 'cs';
    const x = L.gracze(ms, pr ? 'B' : 'A').filter((y) => (q ? nick(A.gra, y.id).toLowerCase().includes(q) : y.n >= min)).map((y) => ({ ...y, ja: moje(A.gra, y.ms), on2: jego(A.gra, y.on), href: gLink(A, y.id) }));
    return `<div class="nadtab"><div class="wybor" role="group">${[['', 'W mojej drużynie'], ['B', 'Przeciwko mnie']].map(([v, n]) => `<button data-f="str" data-v="${v}" aria-pressed="${(A.f.str || '') === v}">${n}</button>`).join('')}</div><input type="search" data-q placeholder="Szukaj nicku" aria-label="Szukaj nicku" value="${e(A.f.q || '')}">${minim(A, min, [1, 2, 3, 5, 10, 20])}<p class="opis">Blady pasek to mniej niż ${MALO} meczów, więc jeszcze niewiele znaczy.</p></div>
      ${panel(pr ? 'Przeciwnicy' : 'Z kim gram', x.length ? tabela(A, { id: 'g', sort: 'n.m', ile: 60, wiersze: x, kol: [KOL.naz('Gracz', (y) => { const [a, ...t] = nick(A.gra, y.id).split('#'); return `<a class="nz" href="${e(y.href)}">${ikonaGracza(A.gra, y.id, 34)}<span>${e(a)}${t.length ? `<small>#${e(t.join('#'))}</small>` : ''}</span></a>`; }, (y) => nick(A.gra, y.id)), KOL.pas, KOL.wr, KOL.wl, KOL.n, { k: 'ja', n: cs ? 'Moje K/D' : 'Moje KDA', kl: 's3', v: (y) => y.ja, h: (y) => l(y.ja, 2) }, { k: 'on', n: cs ? 'Jego K/D' : 'Jego KDA', kl: 's3', v: (y) => y.on2, h: (y) => l(y.on2, 2) }, KOL.forma, KOL.ost] }) : `<p class="pusto">${q ? 'Nie grałem z nikim o takim nicku.' : 'Nikt nie ma tylu wspólnych meczów. Zmniejsz próg albo wydłuż okres.'}</p>`)}`;
  },
  mapy: (A, ms) => kartyMap(A, ms) + panel('Mapy', tabela(A, { id: 'm', sort: 'n.m', wiersze: zBilansem(grupuj(ms, (m) => m.m)).map((x) => ({ ...x, s: L.statyCs(x.ms), href: adres(A.k, 'mapa', x.naz) })), kol: [KOL.naz('Mapa', (x) => `<a class="nz" href="${e(x.href)}">${iMapa(x.naz, 'mapki')}<span>${e(mapa(x.naz))}</span></a>`, (x) => mapa(x.naz)), KOL.pas, KOL.wr, KOL.wl, KOL.n, ...[['kd', 'K/D', (v) => l(v, 2)], ['adr', 'ADR', (v) => l(v, 1)], ['hs', 'Headshoty', pc], ['runda', 'Wygrane rundy', pc], ['wejscia', 'Wygrane entry', pc]].map(([k, n, f]) => ({ k, n, kl: 's3', v: (x) => x.s[k], h: (x) => f(x.s[k]) })), KOL.forma, KOL.ost] })),
  championi: (A, ms) => kartyChamp(A, ms) + panel('Wszyscy championi', tabela(A, { id: 'c', sort: 'n.m', ile: 60, wiersze: zBilansem(grupuj(ms, (m) => m.ja.ch)).map((x) => ({ ...x, s: L.statyLol(x.ms), href: adres(A.k, 'champion', x.naz) })), kol: [KOL.naz('Champion', (x) => `<a class="nz" href="${e(x.href)}">${iChamp(x.naz, 38)}<span>${e(champ(x.naz))}</span></a>`, (x) => champ(x.naz)), KOL.pas, KOL.wr, KOL.wl, KOL.n, { k: 'kda', n: 'KDA', v: (x) => x.s.kda, h: (x) => l(x.s.kda, 2) }, ...[['kp', 'Udział', pc], ['cs', 'CS/min', (v) => l(v, 1)], ['dmg', 'Obrażenia/min', l0], ['g', 'Złoto/min', l0], ['sk', 'Solo kille', (v) => l(v, 1)], ['k5', 'Penty', l0]].map(([k, n, f], i) => ({ k, n, kl: i > 1 ? 's2' : 's3', v: (x) => x.s[k], h: (x) => f(x.s[k]) })), KOL.forma, KOL.ost] })),
  kontry: (A, ms) => { const min = Number(A.f.min) || 3; return `<div class="nadtab">${minim(A, min, [1, 2, 3, 5, 10])}<p class="opis">Champion z mojej linii i mój winrate przeciwko niemu. Na górze ci, z którymi idzie najgorzej. Różnice to ja minus on.</p></div>${panel('Kto mnie kontruje', kontry(A, ms, min) || '<p class="pusto">Za mało meczów na linii. Zmniejsz próg albo wydłuż okres.</p>')}`; },
  buildy, kiedy: (A, ms) => `<div class="kafle">${warunki(A, ms).map((x) => warPanel(A, x)).join('')}</div>`, wszystko,
  rekordy: (A, ms) => {
    const cs = A.gra === 'cs', z = ms.filter((m) => m.ja && (cs || m.tr !== 'arena')); if (!z.length) return ''; const s = L.serie(ms), st = cs ? L.statyCs(ms) : L.statyLol(ms), S = (k) => suma(z, (m) => m.ja[k]);
    const R = cs
      ? [['Zabójstwa', (m) => m.ja.k, l0], ['K/D', (m) => m.ja.k / Math.max(1, m.ja.d), (v) => l(v, 2)], ['ADR', (m) => m.ja.adr, (v) => l(v, 1)], ['Headshoty', (m) => m.ja.hs, l0], ['MVP', (m) => m.ja.mvp, l0], ['Asysty', (m) => m.ja.a, l0], ['Pierwsze zabójstwa', (m) => m.ja.fk, l0], ['Wygrane entry', (m) => m.ja.ew, l0], ['Zabójstwa na rundę', (m) => m.ja.k / m.ro, (v) => l(v, 2)], ['Obrażenia z granatów', (m) => m.ja.ud, l0], ['Najwięcej rund', (m) => m.ro, (v) => `${v} rund`], ['Najdłuższy mecz', (m) => m.c, czas], ['Oślepieni wrogowie', (m) => m.ja.ef, l0], ['Snajperka', (m) => m.ja.sn, l0], ['Pistolet', (m) => m.ja.pi, l0]]
      : [['Zabójstwa', (m) => m.ja.k, l0], ['KDA', (m) => (m.ja.k + m.ja.a) / Math.max(1, m.ja.d), (v) => l(v, 1)], ['Asysty', (m) => m.ja.a, l0], ['Śmierci', (m) => m.ja.d, l0], ['CS', (m) => m.ja.cs, l0], ['CS na minutę', (m) => (m.tr === 'aram' ? 0 : m.ja.cs / (m.c / 60)), (v) => l(v, 1)], ['CS do 10. minuty', (m) => m.ja.cs10, l0], ['Obrażenia', (m) => m.ja.dmg, l0], ['Obrażenia na minutę', (m) => m.ja.dmg / (m.c / 60), l0], ['Udział w obrażeniach', (m) => m.ja.dmg / (m.ja.dt || 1), pc], ['Złoto', (m) => m.ja.g, l0], ['Wizja', (m) => m.ja.v, l0], ['Solo kille', (m) => m.ja.sk, l0], ['Otrzymane obrażenia', (m) => m.ja.tk, l0], ['Najdłuższy mecz', (m) => m.c, czas], ['Najszybsza wygrana', (m) => (m.w ? 1e5 - m.c : 0), (v) => czas(1e5 - v)]];
    const kaf = R.map(([n, f, h]) => { const m = z.reduce((a, b) => (f(b) > f(a) ? b : a)); return f(m) > 0 ? `<a class="rek" href="${e(adres(A.k, 'mecz', m.i))}">${cs ? iMapa(m.m, '') : `<img src="${e(url.splash(m.ja.ch))}" alt="" loading="lazy">`}<span>${n}</span><b>${h(f(m))}</b><small>${cs ? e(mapa(m.m)) : e(champ(m.ja.ch))}, ${fKrotko(m.t)}</small></a>` : ''; }).join('');
    const li = cs ? [['Czas w meczach', godz(suma(ms, (m) => m.c))], ['Zabójstwa', l(S('k'))], ['Śmierci', l(S('d'))], ['Headshoty', l(S('hs'))], ['Rundy', l(suma(z, (m) => m.ro))], ['Trzy zabójstwa w rundzie', l(st.k3)], ['Cztery zabójstwa', l(st.k4)], ['Asy', l(st.k5)], ['Wygrane 1 na 1', `${st.w1} z ${st.ile1}`], ['Wygrane 1 na 2', `${st.w2} z ${st.ile2}`]]
      : [['Czas w meczach', godz(suma(ms, (m) => m.c))], ['Czas na szaro', godz(S('zy'))], ['Zabójstwa', l(S('k'))], ['Śmierci', l(S('d'))], ['Asysty', l(S('a'))], ['Miniony i potwory', l(S('cs'))], ['Złoto', l(S('g'))], ['Obrażenia', l(S('dmg'))], ['Solo kille', l(S('sk'))], ['Triple kille', l(st.k3)], ['Quadra kille', l(st.k4)], ['Penta kille', l(st.k5)]];
    return `<div class="reki">${kaf}</div><div class="uk2">${panel('Serie', `<dl class="pary duze"><div><dt>Najdłuższa seria wygranych</dt><dd>${s.wygranych}</dd></div><div><dt>Najdłuższa seria porażek</dt><dd>${s.porazek}</dd></div><div><dt>Najwięcej meczów w jeden dzień</dt><dd>${Math.max(...[...grupuj(ms, (m) => fKlucz(m.t)).values()].map((x) => x.length))}</dd></div><div><dt>Dni, w których grałem</dt><dd>${l(grupuj(ms, (m) => fKlucz(m.t)).size)}</dd></div></dl>`)}${panel('Razem', `<dl class="pary duze">${li.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`)}</div>`;
  },
  mistrzostwo: (A, ms, K) => {
    const nr = Object.fromEntries(Object.entries(D.lol.dd.ch || {}).map(([k, c]) => [c[1], k])), g = new Map(); D.lol.konta.forEach((k, i) => { if (K.nr === undefined || K.nr === i) for (const m of k.profil.mistrzostwo) { const x = g.get(m.ch) || { pkt: 0, lvl: 0, ost: 0 }; g.set(m.ch, { pkt: x.pkt + m.pkt, lvl: Math.max(x.lvl, m.lvl), ost: Math.max(x.ost, m.ost) }); } });
    const x = [...g].map(([c, m]) => ({ naz: nr[c] || String(c), ...m })).sort((a, b) => b.pkt - a.pkt), mx = x[0]?.pkt || 1;
    return `<p class="opis nadopis">${l(suma(x, (y) => y.pkt))} punktów mistrzostwa na ${l(x.length)} championach. To dane z całej historii konta, więc filtry ich nie zmieniają.</p><div class="mist">${x.map((y, i) => `<a class="mi" href="${e(adres(A.k, 'champion', y.naz))}">${iChamp(y.naz, i < 10 ? 60 : 44)}<span><b>${e(champ(y.naz))}</b><small>Poziom ${y.lvl}, ${l(y.pkt)} pkt</small><i style="width:${(100 * y.pkt / mx).toFixed(1)}%"></i></span></a>`).join('')}</div>`;
  },
  champion: (A, ms) => {
    const z = ms.filter((m) => m.ja.ch === A.id), b = bilans(z), s = L.statyLol(z); if (!z.length) return `<p class="pusto">Brak meczów na ${e(champ(A.id))} dla tych filtrów.</p>`;
    return `<div class="hero"><div class="kto">${iChamp(A.id, 120)}<div><h1>${e(champ(A.id))}</h1><p class="rangi">${e(duza(D.lol.dd.ch?.[A.id]?.[2] || ''))}</p></div></div><div class="wynik"><b class="wrd ${barwa(b.wr, 1)}">${pc(b.wr, 1)}</b><p><b>${wygr(b.w)}, ${por(b.l)}</b><br>${mecze(b.n)}</p></div><dl class="szyb">${[['KDA', l(s.kda, 2)], ['Średnio K/D/A', `${l(s.k, 1)} / ${l(s.d, 1)} / ${l(s.a, 1)}`], ['CS na minutę', l(s.cs, 1)], ['Udział w killach', pc(s.kp)], ['Obrażenia na minutę', l(s.dmg)], ['Złoto na minutę', l(s.g)], ['Solo kille', l(s.sk, 1)], ['Penta kille', l(s.k5)]].map(([a, v]) => `<div><dt>${a}</dt><dd>${v}</dd></div>`).join('')}</dl></div>${pasmo(z, 'g')}
      <div class="uk2">${panel('Kontry', kontry(A, z, 1, 14), { opis: 'Przeciwnicy z mojej linii, od najgorszego.' })}<div class="slup">${panel('Statystyki', porownanie(A, z))}${panel('Najczęściej gram z', topGracze(A, z))}</div></div>${buildy(A, z)}${panel('Mecze', lista(A, z, 15), { kl: 'goly' })}`;
  },
  mapa: (A, ms) => {
    const z = ms.filter((m) => m.m === A.id), b = bilans(z), s = L.statyCs(z); if (!z.length) return '<p class="pusto">Brak meczów na tej mapie dla tych filtrów.</p>';
    return `<div class="hero"><div class="kto">${iMapa(A.id, 'mapka')}<div><h1>${e(mapa(A.id))}</h1></div></div><div class="wynik"><b class="wrd ${kolor(b.wr, 1)}">${pc(b.wr, 1)}</b><p><b>${wygr(b.w)}, ${por(b.l)}</b><br>${mecze(b.n)}</p></div><dl class="szyb">${[['K/D', l(s.kd, 2)], ['ADR', l(s.adr, 1)], ['Headshoty', pc(s.hs)], ['Wygrane rundy', pc(s.runda)], ['Średnio K/D/A', `${l(s.k, 1)} / ${l(s.d, 1)} / ${l(s.a, 1)}`], ['Wygrane entry', pc(s.wejscia)], ['Wygrane 1 na 1', pc(s.c1)], ['MVP w meczu', l(s.mvp, 1)]].map(([a, v]) => `<div><dt>${a}</dt><dd>${v}</dd></div>`).join('')}</dl></div>${pasmo(z, 'g')}<div class="uk2">${panel('Statystyki', porownanie(A, z))}${panel('Najczęściej gram z', topGracze(A, z, 14))}</div>${panel('Mecze', lista(A, z, 20), { kl: 'goly' })}`;
  },
  gracz: (A, ms) => {
    const id = D[A.gra].gracze.reduce((z, n, i) => (n.toLowerCase() === A.id.toLowerCase() ? i : z), -1), ma = (s) => ms.filter((m) => m[s].some((p) => p[0] === id)), z = ma('A'), p = ma('B'), nk = e(krotkiNick(A.id)), cs = A.gra === 'cs';
    if (!z.length && !p.length) return `<p class="pusto">Brak wspólnych meczów z ${nk} dla tych filtrów.</p>`;
    const zn = cs && D.cs.znajomi?.[id], fc = !cs ? '' : `${zn?.[1] ? `<span class="fcp">${odznaka(zn[1], 34)}<b>${l(zn[2])} elo</b></span>` : ''}<a href="https://www.faceit.com/pl/players/${encodeURIComponent(A.id)}" target="_blank" rel="noopener">Profil na FACEIT</a>`;
    const gl = z.length ? z : p, s = z.length ? 'A' : 'B', on = gl.map((m) => m[s].find((q) => q[0] === id)), b = bilans(gl), bp = bilans(p), bez = ms.filter((m) => !z.includes(m)), S = (i) => suma(on, (q) => q[i]) / on.length;
    const ich = cs ? [['Jego K/D', l(jego('cs', on), 2)], ['Jego ADR', l(S(5))], ['Moje K/D', l(moje('cs', gl), 2)], ['Mój ADR', l(L.statyCs(gl).adr)]] : [['Jego KDA', l(jego('lol', on), 2)], ['Jego K/D/A', `${l(S(3), 1)} / ${l(S(4), 1)} / ${l(S(5), 1)}`], ['Moje KDA', l(moje('lol', gl), 2)], ['Jego obrażenia', l(S(6))]];
    const duet = cs ? '' : mala(A, 'Ja i on', poIlosci(grupuj(z, (m) => `${m.ja.ch}|${m.A.find((q) => q[0] === id)[1]}`)).slice(0, 10).map((x) => { const [a, c] = x.naz.split('|'); return { ...x, naz: `${champ(a)} i ${champ(c)}`, ik: iChamp(a, 26) + iChamp(c, 26) }; }));
    return `<div class="hero"><div class="kto">${ikonaGracza(A.gra, id, 110)}<div><h1>${nk}${A.id.includes('#') ? `<small>#${e(A.id.split('#').slice(1).join('#'))}</small>` : ''}</h1>${fc ? `<p class="fcw">${fc}</p>` : ''}<p class="rangi">${z.length ? 'Winrate, gdy gramy w jednej drużynie.' : 'Zawsze po drugiej stronie. Winrate jest mój.'}${z.length && p.length ? ` Przeciwko sobie: <b>${wl(bp)}</b> dla mnie.` : ''}</p>${z.length ? `<p><a class="mbtn" href="${e(adres(A.k, 'ogolnie', '', { ekipa: [...new Set([...ekipa(A.f), A.id])].slice(0, 4).join(',') }))}">Wszystkie staty z nim w składzie</a></p>` : ''}</div></div><div class="wynik"><b class="wrd ${barwa(b.wr, 1)}">${pc(b.wr, 1)}</b><p><b>${wygr(b.w)}, ${por(b.l)}</b><br>${mecze(b.n)}</p></div><dl class="szyb cztery">${ich.map(([a, v]) => `<div><dt>${a}</dt><dd>${v}</dd></div>`).join('')}</dl></div>${pasmo(gl, 'g')}
      ${z.length ? `<div class="uk2">${panel('Ja z nim i bez niego', porownanie(A, ms, [['Razem', z], ['Bez niego', bez]]))}<div class="slup">${cs ? panel('Wspólne mapy', mala(A, 'Mapa', poIlosci(grupuj(z, (m) => mapa(m.m))))) : panel('Nasze duety', duet) + panel('Jego championi', mala(A, 'Champion', poIlosci(grupuj(z, (m) => m.A.find((q) => q[0] === id)[1])).slice(0, 10).map((x) => ({ ...x, naz: champ(x.naz), ik: iChamp(x.naz, 26) }))))}</div></div>${panel('Wspólne mecze', lista(A, z, 15), { kl: 'goly' })}` : ''}${p.length ? panel('Mecze przeciwko sobie', lista(A, p, 15), { kl: 'goly' }) : ''}`;
  },
  mecz: (A) => { const m = D[A.gra].mecze.find((x) => x.i === A.id); return !m ? '<p class="pusto">Nie ma takiego meczu w bazie.</p>' : A.gra === 'cs' ? meczCs(A, m) : meczLol(A, m); },
};
function l0(v) { return l(v); }
