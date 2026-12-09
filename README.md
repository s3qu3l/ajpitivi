# Darmowy panel zdalnej konfiguracji na GitHub Pages

Panel działa w całości w przeglądarce, a dane trzyma w repozytorium GitHub. Nie potrzeba żadnego hostingu.
Repozytorium jest publiczne (wymóg darmowego GitHub Pages), ale **wszystko, co do niego trafia, jest zaszyfrowane (AES-256)**:

- `data/index.json` – lista urządzeń i token GitHuba, zaszyfrowane Twoim hasłem panelu,
- `d/<id>.json` – konfiguracja jednego urządzenia, zaszyfrowana jego kodem parowania (zna go tylko to urządzenie).

W plikach nie ma ani adresów MAC, ani loginów, ani haseł w postaci jawnej.

## Jednorazowa konfiguracja (ok. 10 minut)

1. **Konto GitHub.** Najlepiej osobne, o neutralnej nazwie – login jest widoczny w adresie panelu.
2. **Repozytorium:** *New repository* → nazwa np. `tv` → **Public** → zaznacz **Add a README file** → *Create repository*.
3. **Pliki panelu:** *Add file → Upload files* → przeciągnij `index.html` i `crypto.js` z tego folderu → *Commit changes*.
4. **GitHub Pages:** w repozytorium *Settings → Pages* → *Source: Deploy from a branch* → gałąź `main`, folder `/ (root)` → *Save*.
   Po ok. minucie panel będzie pod adresem `https://TWOJLOGIN.github.io/tv/`.
5. **Token:** kliknij swój awatar → *Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token*:
   - *Repository access*: **Only select repositories** → `tv`,
   - *Permissions → Repository permissions → Contents*: **Read and write**,
   - *Expiration*: najdłuższa dostępna.
   Skopiuj token (`github_pat_…`).
6. **Uruchomienie panelu:** wejdź na `https://TWOJLOGIN.github.io/tv/`, wklej token i ustaw hasło panelu (min. 10 znaków).
   Token zapisze się w repozytorium zaszyfrowany hasłem – na innym komputerze czy telefonie wystarczy już samo hasło.
7. **Aplikacja:** w `gradle.properties` ustaw `ajpitiivi.remotePages=https://TWOJLOGIN.github.io/tv/`, kliknij *Sync Now* i zbuduj APK.

## Codzienna obsługa

1. Znajomy instaluje aplikację. Na ekranie logowania (albo w *Ustawienia → Urządzenie*) widzi **kod MAC** i **kod parowania**.
2. W panelu: *Dodaj urządzenie* → wpisz oba kody i nazwę → rozwiń urządzenie → wpisz serwer, użytkownika i hasło (albo wklej cały link M3U) → **Zapisz i wyślij**.
3. Po ok. 1–2 minutach (czas publikacji GitHub Pages) aplikacja sama się zaloguje: na ekranie logowania sprawdza co 30 s, w trakcie używania co 10 min i przy każdym powrocie do aplikacji. Zmiana nie przerywa oglądania.

- **Wyślij ponownie** – wymusza ponowne zalogowanie i odświeżenie list.
- **Usuń listę** – wylogowuje urządzenie (tylko jeśli lista była ustawiona z panelu).
- Gdy token wygaśnie, panel to zgłosi – wygeneruj nowy i wpisz go w *Ustawieniach panelu*.

## Ograniczenia
- Panel nie widzi, kiedy urządzenie było ostatnio online (urządzenie niczego nie zapisuje na GitHubie).
- GitHub Pages ma miękki limit 10 publikacji na godzinę – każde „Zapisz” to jedna publikacja.
- Bezpieczeństwo zależy od hasła panelu – użyj długiego, unikalnego hasła.
