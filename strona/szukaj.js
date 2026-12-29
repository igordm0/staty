// Szukajka (Ctrl K): gracze z obu gier, championi, mapy i widoki. Kilka wklejonych nicków naraz sprawdza, z kim już grałem.
import * as L from './licz.js';
import * as U from './ui.js';
import { ZAKL } from './widoki.js';
import { lata } from './rok.js';
const { D, e, pc, mecze, wl, mapa, champ, iChamp, iMapa, nick, ikonaGracza, konto, KONTA, poIlosci, barwa } = U;

const prosty = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/\s*#\s*/g, '#').trim();
let ix = null, zDanych = null;
function indeks() { // liczony raz, dopiero przy pierwszym otwarciu
  if (zDanych === D.lol) return ix; zDanych = D.lol;
  const gr = (gra) => { const g = new Map(); for (const s of ['A', 'B']) for (const x of L.gracze(D[gra].mecze, s)) { const y = g.get(x.id) || { gra, id: x.id, nick: nick(gra, x.id), n: 0, ost: 0 }; y[s] = { w: x.w, l: x.l, n: x.n, wr: x.wr }; y.n += x.n; y.ost = Math.max(y.ost, x.ost); g.set(x.id, y); } return [...g.values()].map((y) => ({ ...y, p: prosty(y.nick) })); };
  ix = { gracze: [...gr('lol'), ...gr('cs')], champ: poIlosci(L.grupuj(D.lol.mecze, (m) => m.ja.ch)).map((x) => ({ ...x, p: prosty(champ(x.naz)) })), mapy: poIlosci(L.grupuj(D.cs.mecze, (m) => m.m)).map((x) => ({ ...x, p: prosty(mapa(x.naz)) })) };
  return ix;
}
const traf = (p, q) => (p === q || p.startsWith(q + '#') ? 0 : p.startsWith(q) ? 1 : p.split(/[\s#]/).some((s) => s.startsWith(q)) ? 2 : p.includes(q) ? 3 : 9);
const wybierz = (t, q, ile) => t.map((x) => [traf(x.p, q), x]).filter(([o]) => o < 9).sort(([a, x], [b, y]) => a - b || y.n - x.n).slice(0, ile).map(([, x]) => x);
// Nicki wklejone z czatu lobby LoL-a, z listy albo po przecinku.
export const rozbierz = (s) => [...new Set(s.split(/[,;\n\t]+|(?:\s+(?:dołącza|dołączył|dołączyła|joined)[^,;\n]*)/i).map((x) => x.replace(/\s*#\s*/, '#').trim()).filter(Boolean))];

const wiersz = (href, ik, naz, pod, wr, n = 99) => `<a class="sz" href="${e(href)}">${ik}<span><b>${e(naz)}</b><small>${e(pod)}</small></span>${wr == null ? '' : `<strong class="${n < U.MALO ? '' : barwa(wr)}">${pc(wr)}</strong>`}</a>`;
const razem = (x) => [x.A ? `razem ${wl(x.A)}` : '', x.B ? `przeciwko ${wl(x.B)}` : ''].filter(Boolean).join(', ');
const gracz = (x) => wiersz(`#/${x.gra}/gracz/${encodeURIComponent(x.nick)}`, ikonaGracza(x.gra, x.id, 38), x.nick, `${x.gra === 'cs' ? 'FACEIT' : 'LoL'}, ${razem(x)}`, x.A?.wr ?? x.B?.wr, (x.A || x.B).n);
const grupa = (t, w) => (w.length ? `<h3>${t}</h3>${w.join('')}` : '');

export function wyniki(tekst, A) {
  const I = indeks(), q = prosty(tekst), nicki = rozbierz(tekst), konta = KONTA();
  if (nicki.length > 1) {
    const w = nicki.map((n) => { const p = prosty(n); const z = I.gracze.filter((x) => x.p === p || (!p.includes('#') && x.p.startsWith(p + '#'))).sort((a, b) => (b.gra === A.gra) - (a.gra === A.gra) || b.n - a.n); return z.length ? z.map(gracz).join('') : null; }), zn = w.filter(Boolean).length;
    return `<h3>${zn ? `Znam ${zn} z ${nicki.length}` : `Z żadnym z tych ${nicki.length} graczy jeszcze nie grałem`}</h3>${w.map((x, i) => x || `<p class="sz brakg"><span><b>${e(nicki[i])}</b><small>jeszcze razem nie graliśmy</small></span></p>`).join('')}`;
  }
  const widoki = [...lata().map((r) => ({ p: `moj rok ${r} moj ${r} podsumowanie`, naz: `Mój ${r}`, pod: 'Podsumowanie roku z obu gier', href: `#/rok/${r}` })),
    ...konta.map((k) => { const K = konto(k); return { p: prosty(`${K.nazwa} ${K.nick}`), naz: K.nazwa, pod: `Konto, ${mecze(K.ms.length)}`, href: `#/${k}/ogolnie` }; }),
    ...['lol', 'cs'].flatMap((g) => ZAKL[g].map(([k, n]) => ({ p: prosty(n), naz: n, pod: g === 'cs' ? 'FACEIT' : 'LoL razem', href: `#/${g}/${k}`, moja: g === A.gra })))].map((x) => ({ n: x.moja ? 1 : 0, ...x }));
  const wid = (x) => wiersz(x.href, '<i class="szw" aria-hidden="true"></i>', x.naz, x.pod);
  if (!q) { const st = I.gracze.filter((x) => x.gra === A.gra && x.A).sort((a, b) => b.A.n - a.A.n).slice(0, 6); return `<p class="opis">Szukaj po nicku, championie, mapie albo nazwie zakładki. Możesz wkleić kilka nicków naraz, a zobaczysz, z kim już grałem.</p>${grupa('Najczęściej gram z', st.map(gracz))}${grupa('Podsumowania', widoki.slice(0, lata().length).map(wid))}`; }
  const ch = wybierz(I.champ, q, 5), mp = wybierz(I.mapy, q, 4), wi = wybierz(widoki, q, 6), g = wybierz(I.gracze, q, ch.length + mp.length + wi.length ? 6 : 14);
  const bloki = [['Gracze', g, gracz], ['Championi', ch, (x) => wiersz(`#/lol/champion/${encodeURIComponent(x.naz)}`, iChamp(x.naz, 38), champ(x.naz), `${mecze(x.n)}, ${wl(x)}`, x.wr, x.n)], ['Mapy', mp, (x) => wiersz(`#/cs/mapa/${encodeURIComponent(x.naz)}`, iMapa(x.naz, 'mapki'), mapa(x.naz), `${mecze(x.n)}, ${wl(x)}`, x.wr, x.n)], ['Statystyki', wi, wid]]
    .filter(([, w]) => w.length).map(([t, w, f]) => [Math.min(...w.map((x) => traf(x.p, q))), t, w, f]).sort((a, b) => a[0] - b[0]);
  return bloki.map(([, t, w, f]) => grupa(t, w.map(f))).join('') || `<p class="pusto">Nic nie znalazłem. ${/#/.test(tekst) || q.length > 2 ? `Z nikim o nicku ${e(tekst.trim())} jeszcze nie grałem.` : 'Wpisz więcej liter.'}</p>`;
}
