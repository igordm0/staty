# Staty

Moje statystyki z FACEIT (CS2) i League of Legends → **https://igordm0.github.io/staty**

Co 2 godziny automat na GitHubie pobiera nowe mecze, zapisuje je na stałe w folderze `baza/` i odświeża stronę. Stare mecze zostają, nawet gdy Riot albo FACEIT je usuną.

## Klucze API

W **Settings → Secrets and variables → Actions** muszą być dwa sekrety:

| Nazwa | Skąd |
|---|---|
| `FACEIT_API_KEY` | developers.faceit.com → App Studio → aplikacja → API Keys → **Server side** |
| `RIOT_API_KEY` | developer.riotgames.com (klucz z pulpitu działa 24 godziny, klucz „Personal” bezterminowo) |

Po dodaniu klucza: **Actions → Staty → Run workflow**, żeby nie czekać na kolejną turę. Kluczy nigdy nie wpisuj do plików w repo.

## Zmiana kont

Konta są w `konta.json`. Po zmianie nicku w LoL-u popraw go tam. FACEIT pamięta konto po ID, więc zmiana nicku niczego nie psuje.
