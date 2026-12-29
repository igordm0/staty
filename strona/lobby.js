// Lobby: pięć kart z kontami, a pod nimi tryb, rola albo mapa, okres i skład. Każda opcja pokazuje, ile ma meczów i jaki winrate.
import * as L from './licz.js';
import * as U from './ui.js';
import { D, e, l, pc, odm, mecze, wygr, por, wl, mapa, krotkiNick, POZ, TRYB, url, img, iRola, pierscien, konto, KONTA, nick, ikonaGracza, pasek, pasmo, fKrotko, fGodz, fKlucz, MALO, barwa } from './ui.js';

export const OKRESY = [['', 'Całość'], ['365', 'Rok'], ['90', '90 dni'], ['30', '30 dni'], ['7', 'Tydzień']];
const idNicku = (gra, n) => { const m = n.toLowerCase(); let z = -1; D[gra].gracze.forEach((x, i) => { if (x.toLowerCase() === m) z = i; }); return z; };
export const ekipa = (f) => (f.ekipa ? f.ekipa.split(',') : []);
export const filtrTrybu = (m, t) => !t || (t === 'rank' ? m.tr === 'solo' || m.tr === 'flex' || m.tr === 'piatki' : m.tr === t);
export function filtruj(gra, ms, f) {
  const od = f.okres ? Date.now() - f.okres * 864e5 : 0, sk = ekipa(f).map((n) => idNicku(gra, n));
  return ms.filter((m) => m.t >= od && (gra === 'cs' ? !f.mapa || m.m === f.mapa : filtrTrybu(m, f.tryb) && (!f.rola || m.ja.po === f.rola)) && sk.every((id) => m.A.some((p) => p[0] === id)));
}
export const trybyKonta = (ms) => { const s = new Set(ms.map((m) => m.tr)); return [['', 'Wszystkie'], ['rank', 'Rankedy'], ...Object.entries(TRYB).filter(([k]) => s.has(k))]; };
export const topMapa = (ms) => [...L.grupuj(ms, (m) => m.m)].sort((a, b) => b[1].length - a[1].length)[0]?.[0] || '';
const ulubieni = (ms) => [...L.grupuj(ms, (m) => m.ja.ch)].sort((a, b) => b[1].length - a[1].length).map(([ch]) => ch);
export const topChamp = (ms) => ulubieni(ms)[0] || '';
// Champion na karcie konta: najczęściej grany, ale każdy inny, żeby karty się nie powtarzały.
export function dobierzArty() { const uz = new Set(); D.art = {}; D.lol.konta.forEach((_, i) => { const u = ulubieni(konto('lol' + i).ms), ch = u.find((c) => !uz.has(c)) || u[0] || ''; uz.add(ch); D.art['lol' + i] = ch; }); }

const opcja = (klucz, v, n, ms, akt, ik = '') => { const b = L.bilans(ms); return `<button class="opcja" data-f="${klucz}" data-v="${e(v)}" aria-pressed="${akt}"${b.n || akt ? '' : ' disabled'}>${ik}<span>${n}</span><small>${b.n ? `${l(b.n)}<i class="${barwa(b.wr)}">${pc(b.wr)}</i>` : 'brak'}</small></button>`; };
const grupa = (tyt, tresc, kl = '') => (tresc ? `<div class="grupa ${kl}"><h2>${tyt}</h2><div class="opcje">${tresc}</div></div>` : '');
const kolka = () => `<span class="trio">${D.lol.konta.map((_, i) => { const x = konto('lol' + i); return x.avatar ? img(x.avatar, 'ig', 50) : `<span class="ig lit">${e(x.nick.charAt(0).toUpperCase())}</span>`; }).join('')}</span>`;

// Karty kont. Nie zależą od filtrów, więc przy zmianie konta zmienia się tylko zaznaczenie, a CSS robi przejście.
export function karty(adres) {
  return KONTA().map((id) => {
    const K = konto(id), b = L.bilans(K.ms), art = (ch, kl = '') => (ch ? `<img class="art ${kl}" src="${e(url.karta(ch))}" alt="">` : '');
    const arty = id === 'lol' ? D.lol.konta.slice(0, 3).map((_, i) => art(D.art['lol' + i], 'cz' + i)).join('') : id === 'cs' ? U.iMapa(topMapa(K.ms), 'art') : art(D.art[id]);
    const opis = id === 'lol' ? `${D.lol.konta.length} ${odm(D.lol.konta.length, 'konto', 'konta', 'kont')} w jednym` : id === 'cs' ? 'Counter-Strike 2' : `#${K.tag} ${K.serwer}`;
    const chip = id === 'lol' ? '' : `<span class="chip"><i style="background:${K.kolor}"></i>${e([K.ranga, K.punkty].filter(Boolean).join(', '))}</span>`;
    return `<a class="slot ${K.gra}" data-konto="${id}" href="${e(adres(id))}"><span class="arty">${arty}</span><span class="av">${id === 'lol' ? kolka() : pierscien({ r: 104, proc: K.proc, kolor: K.kolor, obraz: K.avatar, tekst: K.avatar ? '' : K.nick.charAt(0).toUpperCase(), gr: 5 })}</span><b class="nk">${e(id === 'cs' ? 'FACEIT' : K.nick)}</b><span class="lic">${e(id === 'cs' ? K.nick : opis)}</span>${chip}<span class="sw">${b.n ? `<b class="${barwa(b.wr)}">${pc(b.wr)}</b> ${mecze(b.n)}` : id === 'cs' ? 'czeka na klucz' : 'mecze się pobierają'}</span></a>`;
  }).join('');
}

export function lobby(A, adres) {
  const K = konto(A.k), f = A.f, ms = filtruj(K.gra, K.ms, f), b = L.bilans(ms), sk = ekipa(f), bez = (x) => filtruj(K.gra, K.ms, { ...f, [x]: '' }), lol = K.gra === 'lol', pusto = !K.ms.length;
  const lewa = K.id === 'lol' ? `<div class="rangikont">${D.lol.konta.map((_, i) => { const x = konto('lol' + i); return `<div>${pierscien({ r: 58, proc: x.proc, kolor: x.kolor, tekst: x.znak })}<span><b>${e(x.ranga)}</b><small>${e(x.nazwa)}${x.punkty ? ', ' + e(x.punkty) : ''}</small></span></div>`; }).join('')}</div>`
    : `${pierscien({ r: 104, proc: K.proc, kolor: K.kolor, tekst: K.znak })}<div class="rg"><p><b>${e(K.ranga)}</b><span>${e(K.punkty)}</span></p>${K.od ? `<div class="belkapkt"><i style="width:${(K.proc * 100).toFixed(1)}%;background:${K.kolor}"></i></div><p class="konce">${lol ? '' : `<span>${e(K.od)}</span>`}<span>${e(K.brak)}</span><span>${e(K.doo)}</span></p>` : ''}</div>`;
  const ost = K.ms.slice(-20), bo = L.bilans(ost), se = L.serie(K.ms).teraz, dzis = K.ms.filter((m) => fKlucz(m.t) === fKlucz(Date.now())), om = K.ms.at(-1);
  const prawa = pusto ? '' : `<div class="fr"><p><b>Ostatnie ${ost.length}</b><span>${wl(bo)}, ${pc(bo.wr)}</span></p>${pasmo(ost, 'lob', false)}<p class="konce"><span>${Math.abs(se)} ${se > 0 ? odm(se, 'wygrana', 'wygrane', 'wygranych') : odm(-se, 'porażka', 'porażki', 'porażek')} z rzędu</span><span>${dzis.length ? `Dziś ${wl(L.bilans(dzis))}` : `Ostatni mecz ${fKrotko(om.t)}`}</span></p></div>`;
  const sklad = pusto ? '' : `<b>${sk.length && !b.n ? 'Ten skład jeszcze razem nie grał' : `${sk.length ? 'W tym składzie: ' : ''}${wygr(b.w)}, ${por(b.l)}`}</b>${b.n ? `<span class="wrpas">${pasek(b)}</span><b class="wrl ${barwa(b.wr, 1)}">${pc(b.wr, 1)}</b>${b.n < MALO ? '<span class="cich">mało meczów</span>' : ''}` : ''}`;
  let opcje = '';
  if (pusto) opcje = `<p class="czekam">${lol ? 'Mecze jeszcze się pobierają.' : 'FACEIT wymaga klucza API, a ten daje dopiero po weryfikacji konta. Po dodaniu klucza wpadną tu wszystkie Twoje mecze, mapy i gracze.'}</p>`;
  else {
    const zt = bez('tryb'), zr = bez('rola'), zm = bez('mapa');
    const mapy = lol ? [] : [['', 'Wszystkie'], ...[...L.grupuj(K.ms, (m) => m.m)].sort((a, c) => c[1].length - a[1].length).map(([m]) => [m, mapa(m)])];
    opcje = (lol ? grupa('Tryb', trybyKonta(K.ms).map(([v, n]) => opcja('tryb', v, n, zt.filter((m) => filtrTrybu(m, v)), (f.tryb || '') === v)).join('')) + grupa('Rola', [['', 'Każda'], ...Object.entries(POZ)].map(([v, n]) => opcja('rola', v, n, v ? zr.filter((m) => m.ja.po === v) : zr, (f.rola || '') === v, iRola(v, 26))).join(''), 'role')
      : grupa('Mapa', mapy.map(([v, n]) => opcja('mapa', v, n, v ? zm.filter((m) => m.m === v) : zm, (f.mapa || '') === v, v ? U.iMapa(v, 'mm') : '')).join(''), 'mapyf'))
      + grupa('Okres', OKRESY.map(([v, n]) => opcja('okres', v, n, filtruj(K.gra, K.ms, { ...f, okres: v }), (f.okres || '') === v)).join(''))
      + grupa('Grane z', sk.map((n) => `<button class="opcja wybrany" data-usun="${e(n)}" aria-label="Usuń ${e(krotkiNick(n))} ze składu">${ikonaGracza(K.gra, idNicku(K.gra, n), 26)}<span>${e(krotkiNick(n))}</span><small>usuń</small></button>`).join('') + (sk.length > 3 ? '' : `<button class="opcja plusik" data-dodaj><span class="plus" aria-hidden="true"></span><span>${sk.length ? 'kolejny' : 'Wybierz'}</span></button>`));
  }
  const dolny = `<a class="graj${b.n ? '' : ' nie'}" ${b.n ? `href="${e(adres(A.k, 'ogolnie'))}"` : 'aria-disabled="true"'}><span>${pusto ? 'Brak meczów' : 'Pokaż statystyki'}</span></a>${opcje}`;
  const ok = Date.parse(K.stan?.ok), belka = `<div class="belka"><a class="marka" href="#/">Staty</a><p class="kiedy">${ok ? `Sprawdzone ${fKlucz(ok) === fKlucz(Date.now()) ? fGodz(ok) : fKrotko(ok)}` : ''}<button class="szb" data-szukaj>Szukaj<kbd>Ctrl K</kbd></button><a class="rokl" href="#/rok">Mój rok</a><a href="https://igordm0.github.io">Mój hub</a></p></div>`;
  return { belka, lewa, prawa, sklad, dolny };
}

// Małe przełączniki kont w pasku przyklejonym nad statystykami.
export const przelacznik = (k, link) => `<nav class="konta" aria-label="Konto">${KONTA().map((id) => { const x = konto(id); return `<a class="mk ${x.gra}" href="${e(link(id))}" title="${e(x.nazwa)}"${id === k ? ' aria-current="page"' : ''}>${id === 'lol' ? '<span class="ig lit">LoL</span>' : x.avatar ? img(x.avatar, 'ig', 34) : `<span class="ig lit">${e(x.nick.charAt(0).toUpperCase())}</span>`}<span>${e(x.nazwa)}</span></a>`; }).join('')}</nav>`;

// Okno wyboru gracza: tylko ci, z którymi naprawdę grałem przy obecnych ustawieniach.
export function wyborGracza(A, q = '') {
  const K = konto(A.k), ms = filtruj(K.gra, K.ms, A.f), sk = new Set(ekipa(A.f).map((n) => idNicku(K.gra, n))), s = q.toLowerCase();
  const g = L.gracze(ms, 'A').filter((x) => !sk.has(x.id) && (s ? nick(K.gra, x.id).toLowerCase().includes(s) : x.n > 1)).sort((a, b) => b.n - a.n || b.ost - a.ost).slice(0, 60);
  return g.length ? g.map((x) => `<button class="wg" data-wez="${e(nick(K.gra, x.id))}">${ikonaGracza(K.gra, x.id, 40)}<span><b>${e(krotkiNick(nick(K.gra, x.id)))}</b><small>${mecze(x.n)}, ${wl(x)}</small></span><b class="${barwa(x.wr)}">${pc(x.wr)}</b></button>`).join('') : `<p class="pusto">${s ? 'Nie grałem z nikim o takim nicku przy tych ustawieniach.' : 'Przy tych ustawieniach z nikim nie zagrałem więcej niż raz. Wpisz nick, żeby poszukać dalej.'}</p>`;
}
