// Router, dane i zdarzenia. Widoki: lobby.js i widoki.js, obliczenia: licz.js, klocki: ui.js.
import * as L from './licz.js';
import * as U from './ui.js';
import { lobby, wyborGracza, przelacznik, filtruj, ekipa, topChamp, OKRESY } from './lobby.js';
import { V, ZAKL, ustawAdres } from './widoki.js';
const { D, e, l, pc, POZ, TRYB, konto, KONTA, graKonta, krotkiNick, mapa, champ, fKrotko, fGodz, fKlucz, url } = U;
const $ = (s, o = document) => o.querySelector(s);

/* ---------- adres: konto, widok i filtry siedzą w linku, więc każdy ekran da się wysłać ---------- */
const FILTRY = ['okres', 'tryb', 'rola', 'mapa', 'ekipa'];
const pamiec = { czytaj: () => { try { return localStorage.getItem('konto'); } catch { return null; } }, zapisz: (k) => { try { localStorage.setItem('konto', k); } catch { /* prywatne okno */ } } };
function czytajAdres() {
  const [p, q] = location.hash.replace(/^#\/?/, '').split('?'), [k0 = '', widok = '', ...id] = p.split('/'), konta = KONTA();
  const dom = [pamiec.czytaj(), ...konta].find((x) => konta.includes(x) && konto(x).ms.length) || konta[0], k = konta.includes(k0) ? k0 : dom;
  return { k, gra: graKonta(k), widok, id: decodeURIComponent(id.join('/')), f: Object.fromEntries(new URLSearchParams(q || '')) };
}
let A;
function adres(k, widok = '', id = '', f = {}) {
  const dz = graKonta(k) === A.gra ? Object.fromEntries(FILTRY.filter((x) => A.f[x] && !(x === 'ekipa' && k !== A.k)).map((x) => [x, A.f[x]])) : A.f.okres ? { okres: A.f.okres } : {};
  const q = new URLSearchParams(Object.entries({ ...dz, ...f }).filter(([, v]) => v !== '' && v != null)).toString();
  return `#/${[k, widok, id === '' ? '' : encodeURIComponent(id)].filter((x) => x !== '').join('/')}${q ? '?' + q : ''}`;
}
ustawAdres(adres);
const zmien = (zm) => { const f = Object.fromEntries(Object.entries({ ...A.f, ...zm }).filter(([, v]) => v !== '' && v != null)); for (const k of FILTRY) if (k in zm) A.f[k] = zm[k]; history.replaceState(null, '', adres(A.k, A.widok, A.id, f)); A = czytajAdres(); rysuj(false); };

/* ---------- tło: art najczęściej granego championa, płynnie zmieniany ---------- */
let tloTeraz = '';
function tlo(src) {
  if (src === tloTeraz) return; tloTeraz = src; const t = $('#tlo'), st = [...t.querySelectorAll('img')];
  if (src) { const i = new Image(); i.alt = ''; i.onload = () => { if (tloTeraz !== src) return; t.append(i); requestAnimationFrame(() => requestAnimationFrame(() => i.classList.add('on'))); setTimeout(() => st.forEach((x) => x.remove()), 700); }; i.src = src; } else st.forEach((x) => x.remove());
}

/* ---------- rama ---------- */
function gora(K) {
  const ok = Date.parse(K.stan?.ok), kiedy = ok ? `Sprawdzone ${fKlucz(ok) === fKlucz(Date.now()) ? fGodz(ok) : fKrotko(ok)}` : '';
  if (!A.widok) return `<div class="belka"><a class="marka" href="#/">Staty</a>${przelacznik(A.k, (id) => adres(id))}<p class="kiedy">${kiedy}<a href="https://igordm0.github.io">Mój hub</a></p></div>`;
  const gl = { mapa: 'mapy', champion: 'championi', gracz: 'gracze', mecz: 'mecze' }[A.widok] ?? A.widok, f = A.f;
  const sel = (n, op, opcje) => `<select data-s="${n}" aria-label="${op}">${opcje.map(([v, t]) => `<option value="${e(v)}"${(f[n] || '') === v ? ' selected' : ''}>${e(t)}</option>`).join('')}</select>`;
  const s = new Set(K.ms.map((m) => m.tr));
  const filtry = `${A.gra === 'lol' ? sel('tryb', 'Tryb', [['', 'Wszystkie tryby'], ['rank', 'Rankedy'], ...Object.entries(TRYB).filter(([k]) => s.has(k))]) + sel('rola', 'Rola', [['', 'Każda rola'], ...Object.entries(POZ)]) : sel('mapa', 'Mapa', [['', 'Wszystkie mapy'], ...[...new Set(K.ms.map((m) => m.m))].sort().map((m) => [m, mapa(m)])])}<div class="wybor" role="group">${OKRESY.map(([v, n]) => `<button data-f="okres" data-v="${v}" aria-pressed="${(f.okres || '') === v}">${n}</button>`).join('')}</div>${ekipa(f).map((n) => `<button class="zeton" data-usun="${e(n)}" aria-label="Usuń ${e(krotkiNick(n))} ze składu">${e(krotkiNick(n))}<span aria-hidden="true">×</span></button>`).join('')}<button class="zeton plusik" data-dodaj${ekipa(f).length > 3 ? ' hidden' : ''}>+ gracz do składu</button>`;
  return `<div class="belka st"><a class="wroc" href="${e(adres(A.k))}">Lobby</a>${przelacznik(A.k, (id) => adres(id, graKonta(id) === A.gra && ZAKL[A.gra].some(([k]) => k === A.widok) ? A.widok : 'ogolnie'))}<p class="kiedy">${kiedy}</p></div>
    <nav class="zakl" aria-label="Statystyki">${ZAKL[A.gra].map(([k, n]) => `<a href="${e(adres(A.k, k))}"${gl === k ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>${A.widok === 'mecz' || A.widok === 'mistrzostwo' ? '' : `<div class="filtry">${filtry}</div>`}`;
}
let bylo = '';
async function dociagnij(co) { // cięższe pliki dopiero, gdy są potrzebne
  const p = async (n) => (await fetch(`dane/${n}.json?v=${wersja}`)).json();
  if (co === 'pelne' && !D.pelne[A.gra]) D.pelne[A.gra] = await p(A.gra === 'cs' ? 'faceit-pelne' : 'lol-pelne');
  if (co === 'szczegoly' && A.gra === 'lol' && !D.szczegoly) D.szczegoly = await p('lol-szczegoly');
}
function rysuj(doGory = true) {
  const K = konto(A.k), ms = A.widok ? filtruj(A.gra, K.ms, A.f) : [], akt = document.activeElement?.matches?.('[data-q]') ? document.activeElement.selectionStart : null, tr = $('#tresc');
  document.body.dataset.m = A.gra; document.body.dataset.e = A.widok ? 'staty' : 'lobby';
  if (A.gra === 'lol' && K.ms.length) { const z = filtruj('lol', K.ms, A.f), m = A.widok === 'mecz' && D.lol.mecze.find((x) => x.i === A.id); tlo(url.splash(m ? m.ja.ch : A.widok === 'champion' ? A.id : topChamp(z.length ? z : K.ms))); } else tlo('');
  $('#gora').innerHTML = gora(K);
  try {
    if (!A.widok) tr.innerHTML = lobby(A, adres);
    else {
      const potrzeba = A.widok === 'wszystko' || A.widok === 'mecz' ? ['pelne', ...(A.widok === 'mecz' ? ['szczegoly'] : [])].filter((c) => (c === 'pelne' ? !D.pelne[A.gra] : A.gra === 'lol' && !D.szczegoly)) : [];
      if (potrzeba.length) { const h = location.hash; Promise.all(potrzeba.map(dociagnij)).then(() => { if (location.hash === h) rysuj(false); }).catch((x) => { console.error(x); $('#tresc').insertAdjacentHTML('afterbegin', '<p class="pusto">Nie udało się wczytać pełnych statystyk. Odśwież stronę.</p>'); }); }
      const w = V[A.widok] || V.ogolnie; tr.innerHTML = K.ms.length ? ms.length || A.widok === 'mecz' || A.widok === 'mistrzostwo' ? w(A, ms, K) : '<p class="pusto">Brak meczów dla tych ustawień. Wybierz dłuższy okres, inny tryb albo usuń kogoś ze składu.</p>' : '<p class="pusto">Nie ma jeszcze meczów z tego konta.</p>';
    }
  } catch (x) { console.error(x); tr.innerHTML = '<p class="pusto">Nie udało się pokazać tego widoku. Wróć do lobby albo odśwież stronę.</p>'; }
  const st = D.lol.konta.map((k) => [k.profil.serwer, k.stan]).filter(([, s]) => s.blad || s.pelna === false), uw = A.gra === 'lol' && st.length ? st.map(([n, s]) => (s.blad === 'zły klucz' ? `LoL ${n}: klucz Riota wygasł, widać mecze do ${fKrotko(Date.parse(s.ok))}.` : s.blad ? `LoL ${n}: ostatnie pobieranie się nie udało.` : `LoL ${n}: starsze mecze jeszcze się pobierają, liczby będą rosły.`)).join(' ') : '';
  $('#uwaga').textContent = uw; $('#uwaga').hidden = !uw;
  U.rysujPasma(); U.rysujWykresy(); dymek();
  if (akt !== null) { const q = $('[data-q]'); q?.focus(); q?.setSelectionRange(akt, akt); }
  if (doGory) { scrollTo(0, 0); if (bylo) tr.focus({ preventScroll: true }); }
  if (!A.widok && K.ms.length) pamiec.zapisz(A.k);
  document.title = `${A.widok ? $('#tresc h1')?.firstChild?.textContent || ZAKL[A.gra].find(([k]) => k === A.widok)?.[1] || 'Staty' : 'Lobby'} | Staty vvvelio`; bylo = location.hash;
}

/* ---------- okno wyboru gracza ---------- */
const okno = $('#okno');
function otworz() { okno.innerHTML = `<form method="dialog"><header><h2>Dodaj gracza do składu</h2><button aria-label="Zamknij">×</button></header><input type="search" data-szuk placeholder="Szukaj nicku" aria-label="Szukaj nicku" autocomplete="off"><div class="wgl">${wyborGracza(A)}</div></form>`; okno.showModal(); }
okno.addEventListener('input', (ev) => { if ('szuk' in ev.target.dataset) $('.wgl', okno).innerHTML = wyborGracza(A, ev.target.value.trim()); });
okno.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && 'szuk' in ev.target.dataset) { ev.preventDefault(); $('.wg', okno)?.click(); } });
okno.addEventListener('click', (ev) => { const b = ev.target.closest('[data-wez]'); if (b) { ev.preventDefault(); okno.close(); zmien({ ekipa: [...ekipa(A.f), b.dataset.wez].slice(0, 4).join(','), pok: '' }); } else if (ev.target === okno) okno.close(); });

/* ---------- zdarzenia ---------- */
addEventListener('hashchange', () => { A = czytajAdres(); rysuj(); });
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('button'), p = ev.target.closest('[data-pasmo]'), h = ev.target.closest('[data-href]'); if (okno.contains(ev.target)) return;
  if (b && 'f' in b.dataset) zmien({ [b.dataset.f]: b.dataset.v, pok: '' });
  else if (b?.dataset.sort) { const th = b.closest('th').getAttribute('aria-sort'); zmien({ ['s' + b.dataset.sort]: `${b.dataset.k}.${th ? (th === 'descending' ? 'r' : 'm') : b.dataset.t}` }); }
  else if (b?.dataset.wiecej) zmien({ [b.dataset.wiecej]: 1 });
  else if (b?.dataset.pok) zmien({ pok: b.dataset.pok });
  else if (b?.dataset.usun) zmien({ ekipa: ekipa(A.f).filter((n) => n !== b.dataset.usun).join(','), pok: '' });
  else if (b && 'dodaj' in b.dataset) otworz();
  else if (h && !b && !ev.target.closest('a') && !getSelection().toString()) location.hash = h.dataset.href;
  else if (p) { const m = zPasma(p, ev); if (m) location.hash = adres(A.k, 'mecz', m.i); }
});
document.addEventListener('change', (ev) => { if (ev.target.dataset.s) zmien({ [ev.target.dataset.s]: ev.target.value, pok: '' }); });
let zeg; document.addEventListener('input', (ev) => { if ('q' in ev.target.dataset) { clearTimeout(zeg); const v = ev.target.value; zeg = setTimeout(() => zmien({ q: v }), 160); } });
document.addEventListener('keydown', (ev) => { // lobby z klawiatury: strzałki zmieniają konto, Enter otwiera statystyki
  if (A.widok || okno.open || ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.closest('input,select')) return;
  if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { const k = KONTA(), i = (k.indexOf(A.k) + (ev.key === 'ArrowRight' ? 1 : k.length - 1)) % k.length; location.hash = adres(k[i]); ev.preventDefault(); }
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
document.addEventListener('pointermove', ruch); document.addEventListener('pointerdown', ruch); addEventListener('scroll', () => dymek(), { passive: true });
document.addEventListener('error', (ev) => { if (ev.target.tagName === 'IMG') ev.target.classList.add('brak'); }, true);
let szer = innerWidth; addEventListener('resize', () => { if (innerWidth !== szer) { szer = innerWidth; U.rysujPasma(); U.rysujWykresy(); } });

/* ---------- dane ---------- */
let wersja = 0;
async function wczytaj() {
  const p = async (n) => { const o = await fetch(`dane/${n}.json`, { cache: 'no-cache' }); if (!o.ok) throw new Error(n); return o.json(); };
  const [info, cs, lol] = await Promise.all([p('info'), p('faceit'), p('lol')]);
  wersja = info.zbudowano; Object.assign(D, { cs, lol, pelne: {}, szczegoly: null });
  for (const g of ['cs', 'lol']) { D[g].mecze.forEach((m, i) => { m.ix = i; }); U.STALI[g] = new Map(L.gracze(D[g].mecze, 'A').filter((x) => x.n >= L.PROG_STALY).map((x) => [x.id, x.n])); }
}
try { await wczytaj(); A = czytajAdres(); rysuj(false); } catch (x) { console.error(x); $('#tresc').innerHTML = '<p class="pusto">Nie udało się wczytać danych. Sprawdź internet i odśwież stronę.</p>'; }
document.addEventListener('visibilitychange', async () => { // po powrocie do karty bierzemy nowe mecze
  if (document.hidden || okno.open) return;
  try { const i = await (await fetch('dane/info.json', { cache: 'no-cache' })).json(); if (i.zbudowano !== wersja) { await wczytaj(); A = czytajAdres(); rysuj(false); } } catch { /* bez sieci zostają stare dane */ }
});
