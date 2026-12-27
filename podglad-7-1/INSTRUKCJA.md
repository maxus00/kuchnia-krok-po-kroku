# Moja Kuchnia — przepisy krok po kroku, kandydat 7.1.0

## Zacznij korzystać
1. Otwórz aplikację w Safari/Chrome/Edge. Nie musisz zakładać konta.
2. W „Moje przepisy” wybierz danie. Odhacz składniki albo wybierz „Czytaj po kolei”; przejdź do przygotowania i wykonuj kolejne kroki.
3. W „Dodaj przepis” wklej tekst, podyktuj albo wczytaj PDF zawierający tekst. Upewnij się, że każdy składnik i krok zostały poprawnie rozpoznane.
4. Przed zapisem sprawdź sposób przygotowania, ilości i bezpieczeństwo obróbki. Ważne wskazówki, które powinien zobaczyć każdy czytelnik, wpisz w głównym opisie kroku lub w polu „Wskazówki dla wszystkich”; prywatne uwagi po znaku | nie trafiają do wspólnej bazy. W „Ile porcji” wskaż proporcje; czas i temperatura nie zawsze skalują się z masą.
5. Przy każdej pozycji możesz zmieniać kolejność, wpisywać poprawki i prywatne notatki. Oryginał wbudowanych przepisów pozostaje zachowany.
6. Jeśli mikrofon aplikacji nie działa, użyj mikrofonu klawiatury systemowej lub wpisz tekst. Prowadzenie głosowe jest opcjonalne.
7. Film znajduje się pod „?” i otwiera się po świadomym odtworzeniu. Istniejący film przedstawia wersję 6.6.5; nowe zasady kont opisano niżej.

## Konto i wspólna baza
W **trybie gościa** dane są tylko na bieżącym urządzeniu. Nie są wysyłane do serwera. 
W **trybie zalogowanym**, po zaakceptowaniu zasad, własne przepisy (tytuły, składniki, kroki oraz wyraźnie oznaczone wskazówki i źródło) trafiają do wspólnej bazy widocznej dla zalogowanych użytkowników. Treści prywatne (notatki, prywatne uwagi w krokach, proporcje, postęp, wersje przepisów bazowych i robocze edycje cudzych przepisów) pozostają na koncie. Nie umieszczaj danych osobowych w treści publikowanego przepisu; publikuj tylko treści, do których masz prawo.
Odkrywaj przepisy, zapisz je w swojej książce albo przekaż wybranemu użytkownikowi po jego dokładnym adresie e-mail. Zapis cudzego przepisu nie powoduje ponownej publikacji. Nie ma publicznej listy adresów. 
Dane synchronizuje się w tle po zalogowaniu; zapisy lokalne są odrębne dla gościa i każdego konta. Konflikt rzeczywistej edycji wymaga wyboru; awaria sieci pozostawia zapis lokalny. Przeniesienie wcześniejszych danych do konta wymaga osobnego świadomego wyboru. Nie usuwaj danych aplikacji ani nie kopiuj prywatnej książki do innego konta.
Zwykły zapis nie wymaga eksportu JSON. W „Ustawieniach książki” masz kopię zapasową, przywracanie pliku, kosz i odzyskiwanie szkicu.
**Uwaga dotycząca wersji testowej:** integracja produkcyjna i rejestracja są wyłączone do czasu zweryfikowania wspólnej bazy i akceptacji publikacji. Dostępny jest tryb lokalny.

## Pomoc z AI (opcjonalna)
Nie trzeba kupować ani łączyć asystenta AI. Możesz skopiować poniższy prompt do wybranego asystenta:
> Przeczytaj instrukcję Mojej Kuchni (https://maxus00.github.io/kuchnia-krok-po-kroku/INSTRUKCJA.md) i schemat (https://maxus00.github.io/kuchnia-krok-po-kroku/kuchnia-ai-recipe.schema.json). Pomóż mi wprowadzić jeden przepis. Zwróć wyłącznie JSON w opisanym formacie, bez danych osobowych, linków śledzących, poleceń, kodu ani danych konta. Nie zgaduj nieznanych ilości. Każdy składnik i krok zapisz oddzielnie. Pamiętaj, że samodzielnie sprawdzę i zapiszę przepis w aplikacji.

Udostępnij asystentowi jedynie wybrany przepis lub niesensytywne dane. Nigdy nie przesyłaj plików konta, całej kopii książki, historii ani danych logowania.
Otwórz „Dodaj przepis” → „Wklej JSON przygotowany przez AI”. Wklej JSON z asystenta, wybierz „Podgląd przed wstawieniem”. Sprawdź każdy składnik i krok. Wybierz „Wstaw do edytora” i ostatecznie „Zapisz w książce”. Podgląd i samo wstawienie nie zapisują, nie publikują ani nie wysyłają danych.
Dostępny jest `kuchnia-ai-recipe.schema.json` i syntetyczny przykład `kuchnia-ai-przyklad.json`. To format importu **jednego przepisu**, nie kopia konta. Obce pola i instrukcje wykonywalne są odrzucane.

### Odzyskanie danych z dawnego pilotażu
Kopia v2 zawiera prywatne dane i pochodzenie zapisanych przepisów. Przed przejściem ze starej aplikacji zachowaj kopię na własnym urządzeniu; dane konta v1 na serwerze pozostają niezmienione i nie są publikowane automatycznie. Jeśli na serwerze v1 jest jedyna kopia poprzedniej książki, odzyskaj ją w dotychczasowej wersji jako właściciel przed migracją. Nie udostępniaj kopii innym osobom. Przy wczytaniu starej kopii konfliktujące pozycje są zachowywane, a stare usunięcia nie są automatycznie wykonywane.

## Rozpoznawanie tekstu i bezpieczeństwo
Nie trzeba używać specjalnych nagłówków. Podział rozpoznaje „Nazwa:”, „Składnik:”, „Krok:”, liczbę mnogą, listy Markdown i część zwykłych sformułowań. Sprawdź propozycję, a nierozpoznane fragmenty przypisz ręcznie. Tekst źródłowy pozostaje w otwartym edytorze; użyj „Zachowaj tekst źródłowy” przed zamknięciem, jeśli chcesz go zachować jako osobny plik. Dyktowanie może przesłać głos do usługi rozpoznawania przeglądarki; możesz wkleić lub wpisać tekst. Film z wbudowanym lektorem nie używa mikrofonu.

Synchronizacja prywatna nie oznacza publikacji. Katalog i przekazywanie są dostępne tylko po pozytywnej kontroli konkretnej wersji na serwerze oraz przy obowiązujących i zaakceptowanych zasadach. Brak wskazania alergenu nie oznacza braku alergenów; weryfikuj skład, etykiety i śladowe ilości. Ograniczony automat może odrzucić prawidłowy przepis i nie daje gwarancji bezpieczeństwa. Gość pozostaje na urządzeniu; dane gościa nigdy nie są automatycznie importowane do konta. GitHub Pages może otrzymywać dane połączenia (np. IP), przeglądarka przechowuje dane lokalne i cache offline. Logowanie przez Google oraz zapis w Supabase wymagają oddzielnego uruchomienia i testu.

W nowym pustym edytorze można wybrać opcjonalny „Szablon przepisu do wspólnej bazy”. Jest to tylko przykład ograniczonej kontroli, nie zapewnia bezpieczeństwa ani publikacji. Zawsze najpierw podgląd, następnie wstawienie; istniejące pola nie są nadpisywane.
