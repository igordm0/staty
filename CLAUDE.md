# Staty

Statystyki Igora z FACEIT (vvvelio) i LoL (vvv#velio EUW, vvv#elio EUNE). Bez frameworków i zależności, Node 22.

- `zbieraj/zbierz.mjs` pobiera mecze do `baza/` (limity i błędy: `klient.mjs`, pliki: `baza.mjs`, API: `faceit.mjs`, `riot.mjs`).
- `zbieraj/buduj.mjs` robi z bazy `strona/dane/*.json` (nie commitujemy). Zmiana statystyk = zmiana tutaj i w `strona/licz.js`, bez ponownego pobierania.
- `strona/licz.js` czyste obliczenia, `strona/app.js` widoki. Filtry i sortowanie siedzą w adresie (#/cs/gracze?okres=30).
- `.github/workflows/staty.yml` co 2 h: testy, pobranie, commit bazy, Pages. Pages publikuje z Actions, nie z brancha.

Komendy: `npm test`; podgląd z wymyślonymi danymi: `node testy/podglad.mjs`, potem dowolny serwer na `strona/`.

Pułapki:
- PUUID Riota jest inny dla każdego klucza, więc osoby łączymy po ID albo nicku (`osoby()` w buduj.mjs).
- W bazie LoL zera i `false` są pominięte: brak pola = 0. Mój uczestnik zapisany jest w całości, pozostali w skrócie.
- FACEIT `/history` bez `from` oddaje tylko ostatni miesiąc, a offset kończy się na 1000.
- API nie dają historii elo ani LP. Są tylko migawki od uruchomienia (`elo.jsonl`, `rangi.jsonl`).
- Zasady Riota: nie pokazywać winrate augmentów i przedmiotów z Areny, nie publikować gier własnych, w stopce musi być nota prawna.
- `baza/` zmienia tylko automat. Nie edytuj ręcznie i przed pushem zrób `git pull --rebase`.
- Nicki graczy to cudze dane: w HTML zawsze przez `e()`.
