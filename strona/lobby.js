// Ekran startowy: wybór konta, składu, trybu i roli albo mapy. Każda opcja pokazuje na żywo, ile ma meczów i jaki winrate.
import * as L from './licz.js';
import { D, e, l, pc, odm, mecze, wygr, por, wl, mapa, champ, krotkiNick, POZ, TRYB, url, img, iRola, pierscien, konto, KONTA, graKonta, nick, ikonaGracza, pasek, pasmo, fKrotko, fGodz, fKlucz, MALO } from './ui.js';

export const OKRESY = [['', 'Całość'], ['365', 'Rok'], ['90', '90 dni'], ['30', '30 dni'], ['7', 'Tydzień']];
const idNicku = (gra, n) => { const m = n.toLowerCase(); let z = -1; D[gra].gracze.forEach((x, i) => { if (x.toLowerCase() === m) z = i; }); return z; };
export const ekipa = (f) => (f.ekipa ? f.ekipa.split(',') : []);
export const filtrTrybu = (m, t) => !t || (t === 'rank' ? m.tr === 'solo' || m.tr === 'flex' || m.tr === 'piatki' : m.tr === t);
export function filtruj(gra, ms, f) {
  const od = f.okres ? Date.now() - f.okres * 864e5 : 0, sk = ekipa(f).map((n) => idNicku(gra, n));
  return ms.filter((m) => m.t >= od && (gra === 'cs' ? !f.mapa || m.m === f.mapa : filtrTrybu(m, f.tryb) && (!f.rola || m.ja.po === f.rola)) && sk.every((id) => m.A.some((p) => p[0] === id)));
}
export const topChamp = (ms) => { const g = L.grupuj(ms, (m) => m.ja.ch); let n = 0, ch = ''; for (const [k, x] of g) if (x.length > n) { n = x.length; ch = k; } return ch; };

const opcja = (klucz, v, n, ms, akt, ik = '') => { const b = L.bilans(ms); return `<button class="opcja" data-f="${klucz}" data-v="${e(v)}" aria-pressed="${akt}"${b.n || akt ? '' : ' disabled'}>${ik}<span>${n}</span><small>${b.n ? `${l(b.n)}<i class="${b.wr >= 0.5 ? 'w' : 'l'}">${pc(b.wr)}</i>` : 'brak'}</small></button>`; };

export function przelacznik(k, link) {
  return `<nav class="konta" aria-label="Konto">${KONTA().map((id) => { const x = konto(id); return `<a href="${e(link(id))}" class="kt ${x.gra}"${id === k ? ' aria-current="page"' : ''}>${id === 'lol' ? '<span class="ig lit dwa">2</span>' : x.avatar ? img(x.avatar, 'ig', 38) : `<span class="ig lit">${e(x.nick.charAt(0).toUpperCase())}</span>`}<span><b>${id === 'cs' ? 'FACEIT' : id === 'lol' ? 'LoL razem' : 'LoL ' + e(x.serwer)}</b><small>${id === 'lol' ? 'oba konta' : e(x.ranga) + (x.punkty && id !== 'cs' ? ', ' + e(x.punkty) : x.punkty ? ', ' + e(x.punkty) : '')}</small></span></a>`; }).join('')}</nav>`;
}

export function lobby(A, adres) {
  const K = konto(A.k), f = A.f, ms = filtruj(K.gra, K.ms, f), b = L.bilans(ms), sk = ekipa(f), bez = (x) => filtruj(K.gra, K.ms, { ...f, [x]: '' });
  const ch = K.gra === 'lol' && topChamp(ms.length ? ms : K.ms);
  // sloty: ja na środku, po bokach wybrani gracze albo plusy
  const slot = (i) => {
    const n = sk[i];
    if (!n) return `<button class="slot pusty" data-dodaj ${K.ms.length ? '' : 'disabled'}><span class="plus" aria-hidden="true"></span><span class="dod">Dodaj gracza</span></button>`;
    const id = idNicku(K.gra, n), g = L.bilans(L.gracze(K.ms, 'A').find((x) => x.id === id)?.ms || []);
    return `<div class="slot gracz"><button class="usun" data-usun="${e(n)}" aria-label="Usuń ${e(krotkiNick(n))} ze składu">×</button><span class="av">${ikonaGracza(K.gra, id, 84)}</span><b class="nk">${e(krotkiNick(n))}</b><span class="lic">${mecze(g.n)} razem</span><span class="chip ${g.wr >= 0.5 ? 'w' : 'l'}">${pc(g.wr)}</span></div>`;
  };
  const ja = `<div class="slot ja">${ch ? `<img class="art" src="${e(url.karta(ch))}" alt="">` : ''}<span class="av">${pierscien({ r: 132, proc: K.proc, kolor: K.kolor, obraz: K.avatar, tekst: K.avatar ? '' : K.nick.charAt(0).toUpperCase(), gr: 5 })}</span><b class="nk">${e(K.nick)}</b><span class="lic">${K.tag ? '#' + e(K.tag) : ''}${K.serwer ? ' ' + e(K.serwer) : K.gra === 'cs' ? 'FACEIT' : 'EUW i EUNE'}</span><span class="chip"><i style="background:${K.kolor}"></i>${e(K.punkty && K.gra === 'cs' ? K.punkty : K.id === 'lol' ? mecze(K.ms.length) : `${K.ranga}`)}</span></div>`;
  const ost = K.ms.slice(-20), bo = L.bilans(ost), se = L.serie(K.ms).teraz, dzis = K.ms.filter((m) => fKlucz(m.t) === fKlucz(Date.now())), bd = L.bilans(dzis), om = K.ms.at(-1);
  const tryby = K.gra === 'lol' ? (() => { const z = bez('tryb'); const s = new Set(K.ms.map((m) => m.tr)); return [['', 'Wszystkie'], ['rank', 'Rankedy'], ...Object.entries(TRYB).filter(([k]) => s.has(k))].map(([v, n]) => opcja('tryb', v, n, z.filter((m) => filtrTrybu(m, v)), (f.tryb || '') === v)).join(''); })() : '';
  const role = K.gra === 'lol' ? (() => { const z = bez('rola'); return [['', 'Każda'], ...Object.entries(POZ)].map(([v, n]) => opcja('rola', v, n, v ? z.filter((m) => m.ja.po === v) : z, (f.rola || '') === v, iRola(v, 26))).join(''); })() : '';
  const mapy = K.gra === 'cs' && K.ms.length ? (() => { const z = bez('mapa'), g = [...L.grupuj(K.ms, (m) => m.m)].sort((a, c) => c[1].length - a[1].length).map(([m]) => m); return [['', 'Wszystkie'], ...g.map((m) => [m, mapa(m)])].map(([v, n]) => opcja('mapa', v, n, v ? z.filter((m) => m.m === v) : z, (f.mapa || '') === v)).join(''); })() : '';
  const okres = OKRESY.map(([v, n]) => { const z = filtruj(K.gra, K.ms, { ...f, okres: v }); return opcja('okres', v, n, z, (f.okres || '') === v); }).join('');
  const pusto = !K.ms.length;
  return `<div class="lobby">
    <section class="flanka lewa" aria-label="Ranga">${K.id === 'lol' ? `<div class="dwierangi">${D.lol.konta.map((_, i) => { const x = konto('lol' + i); return `<div>${pierscien({ r: 74, proc: x.proc, kolor: x.kolor, tekst: x.znak })}<span><b>${e(x.ranga)}</b><small>${e(x.serwer)} ${e(x.punkty)}</small></span></div>`; }).join('')}</div>` : `${pierscien({ r: 104, proc: K.proc, kolor: K.kolor, tekst: K.znak })}<div class="rg"><p><b>${e(K.ranga)}</b><span>${e(K.punkty)}</span></p>${K.od ? `<div class="belkapkt"><i style="width:${(K.proc * 100).toFixed(1)}%;background:${K.kolor}"></i></div><p class="konce">${K.gra === 'cs' ? `<span>${e(K.od)}</span>` : ''}<span>${e(K.brak)}</span><span>${e(K.doo)}</span></p>` : ''}</div>`}</section>
    <section class="flanka prawa" aria-label="Forma">${pusto ? '' : `<div class="fr"><p><b>Ostatnie 20</b><span>${wl(bo)}, ${pc(bo.wr)}</span></p>${pasmo(ost, 'lob', false)}<p class="konce"><span>${Math.abs(se)} ${se > 0 ? odm(se, 'wygrana', 'wygrane', 'wygranych') : odm(-se, 'porażka', 'porażki', 'porażek')} z rzędu</span><span>${dzis.length ? `Dziś ${wl(bd)}` : `Ostatni mecz ${fKrotko(om.t)}`}</span></p></div>`}</section>
    <div class="sloty">${slot(0)}${slot(1)}${ja}${slot(2)}${slot(3)}</div>
    <div class="sklad" aria-live="polite">${pusto ? '' : `<b>${sk.length ? (b.n ? `W tym składzie: ${wygr(b.w)}, ${por(b.l)}` : 'Ten skład jeszcze razem nie grał') : `${wygr(b.w)}, ${por(b.l)}`}</b>${b.n ? `<span class="wrpas">${pasek(b)}</span><b class="wrl ${b.wr >= 0.5 ? 'w' : 'l'}">${pc(b.wr, 1)}</b>${b.n < MALO ? '<span class="cich">mało meczów</span>' : ''}` : ''}`}</div>
    <div class="dolny">
      <a class="graj${b.n ? '' : ' nie'}" ${b.n ? `href="${e(adres(A.k, 'ogolnie'))}"` : 'aria-disabled="true"'}><span>${pusto ? 'Brak meczów' : 'Pokaż statystyki'}</span></a>
      ${pusto ? `<p class="czekam">${K.gra === 'cs' ? 'FACEIT wymaga klucza API, a ten daje dopiero po weryfikacji konta. Po dodaniu klucza wpadną tu wszystkie Twoje mecze, mapy i gracze.' : 'Mecze jeszcze się pobierają.'}</p>` : `
      ${tryby ? `<div class="grupa"><h2>Tryb</h2><div class="opcje">${tryby}</div></div>` : ''}${role ? `<div class="grupa role"><h2>Rola</h2><div class="opcje">${role}</div></div>` : ''}${mapy ? `<div class="grupa"><h2>Mapa</h2><div class="opcje">${mapy}</div></div>` : ''}<div class="grupa"><h2>Okres</h2><div class="opcje">${okres}</div></div>`}
    </div></div>`;
}

// Okno wyboru gracza: tylko ci, z którymi naprawdę grałem przy obecnych ustawieniach.
export function wyborGracza(A, q = '') {
  const K = konto(A.k), ms = filtruj(K.gra, K.ms, A.f), sk = new Set(ekipa(A.f).map((n) => idNicku(K.gra, n))), s = q.toLowerCase();
  const g = L.gracze(ms, 'A').filter((x) => !sk.has(x.id) && (s ? nick(K.gra, x.id).toLowerCase().includes(s) : x.n > 1)).sort((a, b) => b.n - a.n || b.ost - a.ost).slice(0, 60);
  return g.length ? g.map((x) => `<button class="wg" data-wez="${e(nick(K.gra, x.id))}">${ikonaGracza(K.gra, x.id, 40)}<span><b>${e(krotkiNick(nick(K.gra, x.id)))}</b><small>${mecze(x.n)}, ${wl(x)}</small></span><b class="${x.wr >= 0.5 ? 'w' : 'l'}">${pc(x.wr)}</b></button>`).join('') : `<p class="pusto">${s ? 'Nie grałem z nikim o takim nicku przy tych ustawieniach.' : 'Przy tych ustawieniach z nikim nie zagrałem więcej niż raz. Wpisz nick, żeby poszukać dalej.'}</p>`;
}
