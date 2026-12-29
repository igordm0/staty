// Router, dane i zdarzenia. Jedna strona: lobby na górze, pod nim przyklejony pasek i statystyki.
// Widoki: lobby.js i widoki.js, obliczenia: licz.js, klocki: ui.js.
import * as L from './licz.js';
import * as U from './ui.js';
import { lobby, karty, dobierzArty, wyborGracza, przelacznik, filtruj, trybyKonta, ekipa, topChamp, topMapa, OKRESY } from './lobby.js';
import { V, ZAKL, ustawAdres } from './widoki.js';
import { rok, lata, plakat } from './rok.js';
import { wyniki } from './szukaj.js';
const { D, e, POZ, konto, KONTA, graKonta, krotkiNick, mapa, champ, fKrotko, fGodz, fKlucz, url } = U;
const $ = (s, o = document) => o.querySelector(s);

/* ---------- adres: konto, widok i filtry siedzą w linku, więc każdy ekran da się wysłać ---------- */
const FILTRY = ['okres', 'tryb', 'rola', 'mapa', 'ekipa'];
const pamiec = { czytaj: () => { try { return localStorage.getItem('konto'); } catch { return null; } }, zapisz: (k) => { try { localStorage.setItem('konto', k); } catch { /* prywatne okno */ } } };
function czytajAdres() {
  const [p, q] = location.hash.replace(/^#\/?/, '').split('?'), [k0 = '', widok = '', ...id] = p.split('/'), konta = KONTA();
  const dom = [pamiec.czytaj(), 'lol', ...konta].find((x) => konta.includes(x) && konto(x).ms.length) || konta[0], k = konta.includes(k0) ? k0 : dom;
  if (k0 === 'rok') { const r = lata(); return { k, gra: graKonta(k), widok: 'rok', id: r.includes(widok) ? widok : r[0], f: {} }; }
  return { k, gra: graKonta(k), widok, id: decodeURIComponent(id.join('/')), f: Object.fromEntries(new URLSearchParams(q || '')) };
}
let A;
function adres(k, widok = '', id = '', f = {}) {
  if (widok === 'rok') return `#/rok/${id}`;
  const dz = graKonta(k) === A.gra ? Object.fromEntries(FILTRY.filter((x) => A.f[x] && !(x === 'ekipa' && k !== A.k)).map((x) => [x, A.f[x]])) : A.f.okres ? { okres: A.f.okres } : {};
  const q = new URLSearchParams(Object.entries({ ...dz, ...f }).filter(([, v]) => v !== '' && v != null)).toString();
  return `#/${[k, widok, id === '' ? '' : encodeURIComponent(id)].filter((x) => x !== '').join('/')}${q ? '?' + q : ''}`;
}
ustawAdres(adres); V.rok = (a) => rok(a, adres);
const zmien = (zm) => { const f = Object.fromEntries(Object.entries({ ...A.f, ...zm }).filter(([, v]) => v !== '' && v != null)); for (const k of FILTRY) if (k in zm) A.f[k] = zm[k]; history.replaceState(null, '', adres(A.k, A.widok, A.id, f)); tu = location.hash; A = czytajAdres(); rysuj(); };

/* ---------- tło: art najczęściej granego championa albo zdjęcie mapy, płynnie zmieniane ---------- */
let tloTeraz = '';
function tlo(src) {
  if (src === tloTeraz) return; tloTeraz = src; const t = $('#tlo'), st = [...t.querySelectorAll('img')];
  if (src) { const i = new Image(); i.alt = ''; i.className = src.includes('faceit') ? 'mapat' : ''; i.onload = () => { if (tloTeraz !== src) return; t.append(i); requestAnimationFrame(() => requestAnimationFrame(() => i.classList.add('on'))); setTimeout(() => st.forEach((x) => x.remove()), 700); }; i.src = src; } else st.forEach((x) => x.remove());
}

/* ---------- rama ---------- */
const wstaw = (el, html) => { if (el._h !== html) el.innerHTML = el._h = html; };
function gora(K) {
  const gl = { '': 'ogolnie', mapa: 'mapy', champion: 'championi', gracz: 'gracze', mecz: 'mecze' }[A.widok] ?? A.widok, f = A.f;
  const sel = (n, op, opcje) => `<select data-s="${n}" aria-label="${op}">${opcje.map(([v, t]) => `<option value="${e(v)}"${(f[n] || '') === v ? ' selected' : ''}>${e(t)}</option>`).join('')}</select>`;
  const filtry = `${A.gra === 'lol' ? sel('tryb', 'Tryb', [['', 'Wszystkie tryby'], ...trybyKonta(K.ms).slice(1)]) + sel('rola', 'Rola', [['', 'Każda rola'], ...Object.entries(POZ)]) : sel('mapa', 'Mapa', [['', 'Wszystkie mapy'], ...[...new Set(K.ms.map((m) => m.m))].sort().map((m) => [m, mapa(m)])])}<div class="wybor" role="group">${OKRESY.map(([v, n]) => `<button data-f="okres" data-v="${v}" aria-pressed="${(f.okres || '') === v}">${n}</button>`).join('')}</div>${ekipa(f).map((n) => `<button class="zeton" data-usun="${e(n)}" aria-label="Usuń ${e(krotkiNick(n))} ze składu">${e(krotkiNick(n))}<span aria-hidden="true">×</span></button>`).join('')}<button class="zeton plusik" data-dodaj${ekipa(f).length > 3 ? ' hidden' : ''}>+ gracz do składu</button>`;
  return `<div class="pasek"><a class="wroc" href="${e(adres(A.k))}">Lobby</a>${przelacznik(A.k, (id) => adres(id, graKonta(id) === A.gra && ZAKL[A.gra].some(([k]) => k === A.widok) ? A.widok : 'ogolnie'))}
    <nav class="zakl" aria-label="Statystyki">${ZAKL[A.gra].map(([k, n]) => `<a href="${e(adres(A.k, k))}"${gl === k ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav><button class="szb" data-szukaj aria-label="Szukaj"><kbd>Ctrl K</kbd></button></div>${A.widok === 'mecz' || A.widok === 'mistrzostwo' ? '' : `<div class="filtry">${filtry}</div>`}`;
}
async function dociagnij(co) { // cięższe pliki dopiero, gdy są potrzebne
  const p = async (n) => (await fetch(`dane/${n}.json?v=${wersja}`)).json();
  if (co === 'pelne' && !D.pelne[A.gra]) D.pelne[A.gra] = await p(A.gra === 'cs' ? 'faceit-pelne' : 'lol-pelne');
  if (co === 'szczegoly' && A.gra === 'lol' && !D.szczegoly) D.szczegoly = await p('lol-szczegoly');
}
function rysuj() {
  const K = konto(A.k), ms = filtruj(A.gra, K.ms, A.f), tr = $('#tresc'), ak = document.activeElement, kursor = ak?.matches?.('[data-q]') ? ak.selectionStart : null, wybor = ak?.dataset?.f !== undefined ? [ak.dataset.f, ak.dataset.v, ak.closest('#lobby') ? '#lobby' : '#gora'] : null;
  const wRok = A.widok === 'rok'; document.body.dataset.m = wRok ? 'cs' : A.gra; document.body.classList.toggle('rokwid', wRok); document.body.classList.toggle('bezstat', !K.ms.length && !A.widok);
  const filtrowane = FILTRY.some((x) => A.f[x]), m = A.widok === 'mecz' && D[A.gra].mecze.find((x) => x.i === A.id);
  tlo(wRok || !K.ms.length ? '' : A.gra === 'cs' ? url.mapa(m ? m.m : A.widok === 'mapa' ? A.id : A.f.mapa || topMapa(ms.length ? ms : K.ms)) : url.splash(m ? m.ja.ch : A.widok === 'champion' ? A.id : (!filtrowane && D.art[A.k]) || topChamp(ms.length ? ms : K.ms)));
  const lob = lobby(A, adres); wstaw($('#belka'), lob.belka); for (const cz of ['lewa', 'prawa', 'sklad', 'dolny']) wstaw($(`.lobby .${cz}`), lob[cz]);
  wstaw($('.sloty'), D.karty ||= karty((id) => `#/${id}`)); for (const x of document.querySelectorAll('.slot')) { if (x.dataset.konto === A.k) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); x.setAttribute('href', adres(x.dataset.konto)); }
  wstaw($('#gora'), gora(K));
  try {
    const potrzeba = A.widok === 'wszystko' || A.widok === 'mecz' ? ['pelne', ...(A.widok === 'mecz' ? ['szczegoly'] : [])].filter((c) => (c === 'pelne' ? !D.pelne[A.gra] : A.gra === 'lol' && !D.szczegoly)) : [];
    if (potrzeba.length) { const h = location.hash; Promise.all(potrzeba.map(dociagnij)).then(() => { if (location.hash === h) rysuj(); }).catch((x) => { console.error(x); $('#tresc').insertAdjacentHTML('afterbegin', '<p class="pusto">Nie udało się wczytać pełnych statystyk. Odśwież stronę.</p>'); }); }
    const w = V[A.widok] || V.ogolnie; wstaw(tr, K.ms.length ? ms.length || ['mecz', 'mistrzostwo', 'rok'].includes(A.widok) ? w(A, ms, K) : '<p class="pusto">Brak meczów dla tych ustawień. Wybierz dłuższy okres, inny tryb albo usuń kogoś ze składu.</p>' : '<p class="pusto">Nie ma jeszcze meczów z tego konta.</p>');
  } catch (x) { console.error(x); wstaw(tr, '<p class="pusto">Nie udało się pokazać tego widoku. Wróć do lobby albo odśwież stronę.</p>'); }
  const st = D.lol.konta.map((k, i) => [U.nazwaKonta(i), k.stan]).filter(([, s]) => s.blad || s.pelna === false), uw = A.gra === 'lol' && st.length ? st.map(([n, s]) => (s.blad === 'zły klucz' ? `${n}: klucz Riota wygasł, widać mecze do ${fKrotko(Date.parse(s.ok))}.` : s.blad ? `${n}: ostatnie pobieranie się nie udało.` : `${n}: starsze mecze jeszcze się pobierają, liczby będą rosły.`)).join(' ') : '';
  $('#uwaga').textContent = uw; $('#uwaga').hidden = !uw;
  U.rysujPasma(); U.rysujWykresy(); dymek(); if (wRok) plakat($('#plakat')).catch(console.error);
  if (kursor !== null) { const q = $('[data-q]'); q?.focus({ preventScroll: true }); q?.setSelectionRange(kursor, kursor); }
  if (wybor && !document.contains(ak)) [...document.querySelectorAll(`${wybor[2]} [data-f]`)].find((x) => x.dataset.f === wybor[0] && x.dataset.v === wybor[1])?.focus({ preventScroll: true });
  if (K.ms.length) pamiec.zapisz(A.k);
  document.title = `${A.widok && A.widok !== 'ogolnie' ? $('#tresc h1')?.firstChild?.textContent || ZAKL[A.gra].find(([k]) => k === A.widok)?.[1] || K.nazwa : K.nazwa} | Staty vvvelio`;
}

/* ---------- przewijanie: lobby na górze, statystyki pod nim ---------- */
history.scrollRestoration = 'manual';
const gdzieStaty = () => $('#lobby').offsetHeight, plynnie = () => (matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth');
const przewin = (y, jak = 'instant') => scrollTo({ top: y, behavior: jak });
const pozycje = new Map(); let tu = '';
function poScrollu() { // poniżej lobby tło ciemnieje, a adres pamięta, że oglądam statystyki
  const niz = scrollY > gdzieStaty() * 0.55; document.body.classList.toggle('nizej', niz);
  if (A && (niz ? A.widok === '' : A.widok === 'ogolnie')) { A.widok = niz ? 'ogolnie' : ''; history.replaceState(null, '', adres(A.k, A.widok, '', A.f)); tu = location.hash; }
}
let czeka = false; addEventListener('scroll', () => { dymek(); if (!czeka) { czeka = true; requestAnimationFrame(() => { czeka = false; poScrollu(); }); } }, { passive: true });

/* ---------- okno wyboru gracza ---------- */
const okno = $('#okno');
function otworz() { okno.innerHTML = `<form method="dialog"><header><h2>Dodaj gracza do składu</h2><button aria-label="Zamknij">×</button></header><input type="search" data-szuk placeholder="Szukaj nicku" aria-label="Szukaj nicku" autocomplete="off"><div class="wgl">${wyborGracza(A)}</div></form>`; okno.showModal(); }
okno.addEventListener('input', (ev) => { if ('szuk' in ev.target.dataset) $('.wgl', okno).innerHTML = wyborGracza(A, ev.target.value.trim()); });
okno.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && 'szuk' in ev.target.dataset) { ev.preventDefault(); $('.wg', okno)?.click(); } });
okno.addEventListener('click', (ev) => { const b = ev.target.closest('[data-wez]'); if (b) { ev.preventDefault(); okno.close(); zmien({ ekipa: [...ekipa(A.f), b.dataset.wez].slice(0, 4).join(','), pok: '' }); } else if (ev.target === okno) okno.close(); });

/* ---------- szukajka i obrazek roku ---------- */
const szuk = $('#szukaj'), listaS = () => [...szuk.querySelectorAll('a.sz')];
function szukaj() { if (szuk.open) return; okno.close(); szuk.innerHTML = '<div class="szg"><input type="search" placeholder="Nick, champion, mapa albo zakładka" aria-label="Szukaj" autocomplete="off" spellcheck="false"><button aria-label="Zamknij" data-zamknij>×</button></div><div class="szl"></div>'; pokazW(); szuk.showModal(); }
const pokazW = () => { const w = $('.szl', szuk); w.innerHTML = wyniki($('input', szuk).value, A); w.scrollTop = 0; };
szuk.addEventListener('input', pokazW);
szuk.addEventListener('paste', (ev) => { // lista nicków z czatu: nowe linie zamieniamy na przecinki, bo pole ma jedną linię
  const t = ev.clipboardData?.getData('text') || ''; if (ev.target.tagName !== 'INPUT' || !/\n/.test(t.trim())) return;
  ev.preventDefault(); const p = ev.target; p.setRangeText(t.trim().split(/\r?\n/).map((x) => x.trim()).filter(Boolean).join(', '), p.selectionStart, p.selectionEnd, 'end'); pokazW();
});
szuk.addEventListener('keydown', (ev) => {
  const w = listaS(), i = w.indexOf(document.activeElement), pole = $('input', szuk);
  if (ev.key === 'Escape') { ev.preventDefault(); return szuk.close(); } // bez tego pierwszy Esc tylko czyści pole
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); const n = i + (ev.key === 'ArrowDown' ? 1 : -1); (n < 0 ? pole : w[Math.min(n, w.length - 1)])?.focus(); } else if (ev.key === 'Enter' && ev.target === pole) { ev.preventDefault(); w[0]?.click(); } else if (i >= 0 && ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey) pole.focus();
});
szuk.addEventListener('click', (ev) => { if (ev.target === szuk || ev.target.closest('[data-zamknij]') || (ev.target.closest('a') && !ev.ctrlKey && !ev.metaKey)) szuk.close(); });
async function obraz(b) {
  const cv = $('#plakat'), co = b.dataset.obraz; if (co === 'pokaz') return $('#obraz').scrollIntoView({ behavior: plynnie() });
  const png = () => new Promise((ok, zle) => cv.toBlob((x) => (x ? ok(x) : zle(new Error('brak obrazka'))), 'image/png')), bylo = b.textContent, napis = (t) => { b.textContent = t; setTimeout(() => { b.textContent = bylo; }, 2200); };
  try {
    if (co === 'kopiuj') { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })]); return napis('Skopiowane'); }
    const a = document.createElement('a'); a.href = URL.createObjectURL(await png()); a.download = `moj-${cv.dataset.rok}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); napis('Pobrane');
  } catch (x) { console.error(x); napis(co === 'kopiuj' ? 'Nie wyszło, użyj Pobierz PNG' : 'Nie udało się pobrać'); }
}

/* ---------- zdarzenia ---------- */
// Przejście w obrębie strony. Wstecz i dalej wracają dokładnie tam, gdzie się skończyło przewijanie.
function pokaz(cofam) {
  const byl = A.widok, y = scrollY; A = czytajAdres(); tu = location.hash; rysuj();
  if (cofam && pozycje.has(tu)) przewin(pozycje.get(tu)); else if (A.widok) przewin(gdzieStaty(), y < gdzieStaty() - 80 ? plynnie() : 'instant'); else if (byl || y > 0) przewin(0, plynnie());
}
const idz = (h) => { if (location.hash === h) return przewin(A.widok ? gdzieStaty() : 0, plynnie()); pozycje.set(tu, scrollY); history.pushState(null, '', h); pokaz(false); };
addEventListener('popstate', () => { pozycje.set(tu, scrollY); pokaz(true); });
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('button'), p = ev.target.closest('[data-pasmo]'), h = ev.target.closest('[data-href]'), a = ev.target.closest('a[href^="#"]'); if (okno.contains(ev.target)) return;
  if (a && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && ev.button === 0) { ev.preventDefault(); return idz(a.getAttribute('href')); }
  if (b && 'f' in b.dataset) zmien({ [b.dataset.f]: b.dataset.v, pok: '' });
  else if (b?.dataset.sort) { const th = b.closest('th').getAttribute('aria-sort'); zmien({ ['s' + b.dataset.sort]: `${b.dataset.k}.${th ? (th === 'descending' ? 'r' : 'm') : b.dataset.t}` }); }
  else if (b?.dataset.wiecej) zmien({ [b.dataset.wiecej]: 1 });
  else if (b?.dataset.pok) zmien({ pok: b.dataset.pok });
  else if (b?.dataset.usun) zmien({ ekipa: ekipa(A.f).filter((n) => n !== b.dataset.usun).join(','), pok: '' });
  else if (b && 'dodaj' in b.dataset) otworz();
  else if (b && 'szukaj' in b.dataset) szukaj();
  else if (b?.dataset.obraz) obraz(b);
  else if (h && !b && !ev.target.closest('a') && !getSelection().toString()) idz(h.dataset.href);
  else if (p) { const m = zPasma(p, ev); if (m) idz(adres(A.k, 'mecz', m.i)); }
});
document.addEventListener('change', (ev) => { if (ev.target.dataset.s) zmien({ [ev.target.dataset.s]: ev.target.value, pok: '' }); });
let zeg; document.addEventListener('input', (ev) => { if ('q' in ev.target.dataset) { clearTimeout(zeg); const v = ev.target.value; zeg = setTimeout(() => zmien({ q: v }), 160); } });
document.addEventListener('keydown', (ev) => { if (((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') || (ev.key === '/' && !ev.target.closest('input,select'))) { ev.preventDefault(); szukaj(); } });
document.addEventListener('keydown', (ev) => { // lobby z klawiatury: strzałki zmieniają konto, Enter otwiera statystyki
  if (scrollY > gdzieStaty() * 0.55 || A.widok === 'rok' || $('dialog[open]') || ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.closest('input,select')) return;
  if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { const k = KONTA(), i = (k.indexOf(A.k) + (ev.key === 'ArrowRight' ? 1 : k.length - 1)) % k.length; idz(adres(k[i])); ev.preventDefault(); }
  if (ev.key === 'Enter' && !ev.target.closest('a,button')) $('.graj[href]')?.click();
});
const zPasma = (el, ev) => el._cz?.[Math.floor((ev.clientX - el.getBoundingClientRect().left) / el._krok)];
function dymek(html, x, y) { const d = $('#dymek'); if (!html) { d.hidden = true; return; } d.innerHTML = html; d.hidden = false; const r = d.getBoundingClientRect(); d.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2)) + 'px'; d.style.top = (y - r.height - 12 < 8 ? y + 18 : y - r.height - 12) + 'px'; }
const opisM = (m) => `<b>${m.w ? 'Wygrana' : 'Porażka'}${m.s?.length === 2 ? ` ${m.s[0]}:${m.s[1]}` : ''}</b>${e(m.k === undefined ? mapa(m.m) : champ(m.ja.ch))}${m.ja ? `, ${m.ja.k}/${m.ja.d}/${m.ja.a}` : ''}<br>${fKrotko(m.t)}, ${fGodz(m.t)}`;
function ruch(ev) {
  const t = ev.target, p = t.closest?.('[data-pasmo]'), w = t.closest?.('[data-wyk]'), d = t.closest?.('[data-dym]');
  document.querySelectorAll('.ruch').forEach((g) => g.setAttribute('visibility', 'hidden')); document.querySelectorAll('rect.na').forEach((r) => r.classList.remove('na'));
  if (p) { const m = zPasma(p, ev); if (!m) return dymek(); p.querySelectorAll('rect')[p._cz.indexOf(m)]?.classList.add('na'); return dymek(opisM(m), ev.clientX, p.getBoundingClientRect().top + 6); }
  if (d) { const r = d.getBoundingClientRect(); return dymek(d.dataset.dym, r.left + r.width / 2, r.top); }
  if (w?._x) { const { x0, x1, X, Y } = w._x, W = U.WYK[w.dataset.wyk], P = W.punkty, r = w.getBoundingClientRect(), i = Math.max(0, Math.min(P.length - 1, Math.round(((ev.clientX - r.left - x0) / (x1 - x0)) * (P.length - 1)))), g = $('.ruch', w); g.setAttribute('visibility', 'visible'); const [li, c] = g.children; li.setAttribute('x1', X(i)); li.setAttribute('x2', X(i)); c.setAttribute('cx', X(i)); c.setAttribute('cy', Y(P[i].y)); return dymek(W.dym(P[i]), r.left + X(i), r.top + Y(P[i].y)); }
  dymek();
}
document.addEventListener('pointermove', ruch); document.addEventListener('pointerdown', ruch);
document.addEventListener('error', (ev) => { if (ev.target.tagName === 'IMG') ev.target.classList.add('brak'); }, true);
let szer = innerWidth; addEventListener('resize', () => { if (innerWidth !== szer) { szer = innerWidth; U.rysujPasma(); U.rysujWykresy(); } });

/* ---------- dane ---------- */
let wersja = 0;
async function wczytaj() {
  const p = async (n) => { const o = await fetch(`dane/${n}.json`, { cache: 'no-cache' }); if (!o.ok) throw new Error(n); return o.json(); };
  const [info, cs, lol] = await Promise.all([p('info'), p('faceit'), p('lol')]);
  cs.mapy ||= {}; cs.znajomi ||= {}; wersja = info.zbudowano; Object.assign(D, { cs, lol, pelne: {}, szczegoly: null, karty: null });
  for (const g of ['cs', 'lol']) { D[g].mecze.forEach((m, i) => { m.ix = i; }); U.STALI[g] = new Map(L.gracze(D[g].mecze, 'A').filter((x) => x.n >= L.PROG_STALY).map((x) => [x.id, x.n])); }
  dobierzArty();
}
try { await wczytaj(); A = czytajAdres(); tu = location.hash; rysuj(); if (A.widok) przewin(gdzieStaty()); poScrollu(); setTimeout(() => document.body.classList.remove('start'), 900); } catch (x) { console.error(x); $('#tresc').innerHTML = '<p class="pusto">Nie udało się wczytać danych. Sprawdź internet i odśwież stronę.</p>'; }
document.addEventListener('visibilitychange', async () => { // po powrocie do karty bierzemy nowe mecze
  if (document.hidden || $('dialog[open]')) return;
  try { const i = await (await fetch('dane/info.json', { cache: 'no-cache' })).json(); if (i.zbudowano !== wersja) { await wczytaj(); A = czytajAdres(); rysuj(); } } catch { /* bez sieci zostają stare dane */ }
});
