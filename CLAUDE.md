# Staty

Statystyki Igora z FACEIT (vvvelio) i LoL (vvv#velio EUW, vvv#elio EUNE, slodkakotka09#uwu EUNE). Konta są w `konta.json`; nowe konto dopisz też do `MOJE` i `ileL` w `testy/atrapa.mjs`, bo testy czytają `konta.json` i bez tego zatrzymają automat. Bez frameworków i zależności, Node 22.

- `zbieraj/zbierz.mjs` pobiera mecze do `baza/` (limity i błędy: `klient.mjs`, pliki: `baza.mjs`, API: `faceit.mjs`, `riot.mjs`).
- `zbieraj/buduj.mjs` robi z bazy `strona/dane/*.json` (nie commitujemy). Zmiana statystyk = zmiana tutaj i w `strona/licz.js`, bez ponownego pobierania.
- `strona/`: `licz.js` czyste obliczenia, `lobby.js` karty kont i filtry, `widoki.js` wszystkie widoki, `ui.js` klocki, `pola.js` polskie nazwy ponad 200 pól z meczu, `app.js` router i zdarzenia, `rok.js` „Mój rok” (`#/rok/2026`, obie gry, obrazek PNG z canvasa), `szukaj.js` szukajka Ctrl+K (gracze, championi, mapy, widoki, wklejone nicki). Filtry i sortowanie siedzą w adresie (#/lol0/gracze?okres=30&ekipa=Nick%23TAG).
- Jedna strona: na górze lobby (5 kart: 3 konta LoL, na środku suma LoL, FACEIT), pod nim przyklejony pasek z zakładkami i statystyki, do których się zjeżdża. `#/lol` = lobby, `#/lol/ogolnie` = statystyki; adres zmienia się też przy przewijaniu (`poScrollu` w app.js). Karty nie zależą od filtrów, zmiana konta zmienia tylko `aria-current`.
- „Ogólnie” ma być czytelne: duże liczby, pełne sekcje z krótkim opisem, bez uciętych małych tabel obok siebie.
- Wygląd: lobby jak oczekiwanie na mecz, strona robiona pod komputer (Full HD), dwa motywy w `styl.css`: `data-m=lol` (granat, złoto, Cinzel, arty z Data Dragon) i `data-m=cs` (czerń, pomarańcz). Igor nie chce jasnego, „tabelkowego” wyglądu.
- `.github/workflows/staty.yml` co 2 h: testy, pobranie, commit bazy, Pages. Pages publikuje z Actions, nie z brancha.

Komendy: `npm test`; test w przeglądarce: `node testy/podglad.mjs && python3 testy/widoki.py`; podgląd z wymyślonymi danymi: `node testy/podglad.mjs`, potem dowolny serwer na `strona/`.

Pułapki:
- Zmiana tego, co zapisujemy z LoL-a: podbij `WERSJA` w `riot.mjs`, wtedy stare mecze pobiorą się jeszcze raz.
- PUUID Riota jest inny dla każdego klucza, więc osoby łączymy po ID albo nicku (`osoby()` w buduj.mjs).
- W bazie LoL zera i `false` są pominięte: brak pola = 0. Mój uczestnik zapisany jest w całości, pozostali w skrócie.
- FACEIT `/history` bez `from` oddaje tylko ostatni miesiąc, a offset kończy się na 1000.
- FACEIT: `ozdoby()` w `faceit.mjs` dociąga zdjęcia map (`mapy.json`, 428×212, więc w tle są rozmyte) oraz avatar, poziom i elo znajomych od 5 wspólnych meczów (`znajomi.json`, raz na dobę). Brak obrazka nigdy nie może psuć widoku.
- Kolor wyniku zawsze przez `barwa(wr, miejsca)`: to, co wyświetla się jako 50%, jest neutralne.
- API nie dają historii elo ani LP. Są tylko migawki od uruchomienia (`elo.jsonl`, `rangi.jsonl`).
- Zasady Riota: nie pokazywać winrate augmentów i przedmiotów z Areny, nie publikować gier własnych, w stopce musi być nota prawna.
- `baza/` zmienia tylko automat. Nie edytuj ręcznie i przed pushem zrób `git pull --rebase`.
- Nicki graczy to cudze dane: w HTML zawsze przez `e()`.
