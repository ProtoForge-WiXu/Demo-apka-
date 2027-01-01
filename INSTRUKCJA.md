# Demo-apka — build 189 (aktualizacja)

Apka pokazowa dla zainteresowanych klientów. Dane firmy w plikach to placeholdery
("Twoja Firma Sp. z o.o.", "twojafirma.pl", "kontakt@twojafirma.pl" itd.) — przy
generowaniu wersji dla konkretnego klienta ProtoForge podstawia tam jego dane.

## Co jest w paczce
- `index.html`, `katalogi.html`, `przypisz.html`, `qr.html`, `zgloszenia.html`,
  `manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png` — pliki apki (GitHub Pages)
- `gas/Code.js` — pełny backend Apps Script (build 189: protokoły, katalogi obiektów,
  przypisywanie, generator/drukarka kodów QR, zgłoszenia awarii — teraz jako osobny ekran
  w Biurze z zakładkami Nowe/W realizacji/Zamknięte/Szukaj, autoryzacja urządzeń (PIN-y
  Admin/Biuro i PIN-y serwisantów zostały całkowicie usunięte — dostęp wyłącznie przez
  profile autoryzacji), podpisy odręczne (w tym własny podpis serwisanta zapisany na
  telefonie), szybsza lista obiektów/protokołów (pamięć podręczna + rozgrzewka co 5 min),
  eksport protokołu do Excela na maila) — z poprawką na plik .xlsx w załączniku (wcześniej
  wychodził jako .zip)

## Co trzeba zrobić, żeby demo działało na pełnych nowych funkcjach
Dotychczasowy `config.json` wskazuje na już istniejący testowy projekt Apps Script
(adres kończący się na `/exec`). On obsługuje dotąd tylko starsze funkcje. Żeby odblokować
QR, katalogi/przypisywanie, zgłoszenia i eksport do Excela:

1. Otwórz ten sam projekt Apps Script, wklej całość `gas/Code.js` w miejsce starego kodu.
2. Wdróż → Zarządzaj wdrożeniami → Edytuj → Nowa wersja → Wdróż (adres `/exec` zostaje ten sam,
   nic nie trzeba zmieniać w `config.json`).
3. Gotowe — stare dane w arkuszu zostają nietknięte, dochodzą tylko nowe zakładki/funkcje.

Bez tego kroku apka nadal działa jak dotychczas (stare funkcje), tylko nowe przyciski
(QR, katalogi, zgłoszenia, Excel na mail) nie będą odpowiadać.

## Zgłoszenia
Formularz zgłoszeń klienta to `zgloszenia.html` w tym repo (tak jak w produkcyjnej apce) —
kody QR z `qr.html` prowadzą właśnie tam. Ten sam formularz jest dodatkowo w osobnym repo
`ProtoForge-WiXu/Demo-zgloszenia` (ten sam adres GAS) do pokazania samego formularza osobno.
To repo jest **prywatne** — GitHub Pages dla darmowego planu wymaga repo publicznego, więc
żeby ta osobna strona faktycznie się wyświetlała, przełącz je na publiczne: Settings →
General → Danger Zone → Change visibility.

## Autoryzacja urządzeń (AUTH)
Domyślnie wyłączona (tryb "wylaczony") — jak dotąd, bez logowania. Włączenie i PIN-y
administracyjne jak w produkcyjnej apce (zakładka Admin → Dostęp urządzeń i profile).
