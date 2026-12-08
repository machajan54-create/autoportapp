# Vybrané bezpečnostní nálezy

## Opraveno: 20
- Čtyři ochrany dotazů na cizí oprávnění: moduly, schválení účtu, schvalování docházky a vztah vedoucího k oddělení. Vlastní kontroly, administrátor a kontrola vlastního týmu fungují dál.
- Dva úniky interních částek externího nacenění: přímé čtení tabulky externím účtem nevrací záznamy, chráněné čtení vrací pouze bezpečný výběr údajů. Externí zápis mění pouze externí nacenění přiděleného vozu.
- Dvě možnosti veřejného administrátorského demo přístupu: účet zablokován, heslo změněno, role a moduly odebrány; původní veřejná funkce pouze odmítá požadavek. Showroomová TV beze změn, bez přihlášení.
- Čtyři možnosti podvržení schválení při založení nákupu, dodavatele, absence a docházky. Skutečný test běžného zaměstnance odmítl schválené záznamy a povolil běžné žádosti.
- Čtyři nebezpečné exporty: archivovaná docházka, mzdové výkazy, zakázky a kniha jízd. Text nezačne být vykonávaným vzorcem a zůstane uvnitř správné buňky.
- Příjem e-mailů: omezená délka adres a zpracování bez problematického vzoru.
- Dvě podpisové události: nepovolená změna objednávky už nevytvoří událost o vložení nebo odstranění podpisu.
- Hledání v auditu: text hledání nemůže přidávat další podmínky.

## Zbývá: 30
Všechny zbývající nálezy zůstávají aktivní. Žádný nález nebyl ignorován. Nejsou označené jako opravené.

| Oblast | Počet | Co je potřeba potvrdit nebo zachovat |
|---|---:|---|
| Přístup po odebrání modulu a adresář zaměstnanců | 14 | Uživatel potvrdil zachování vlastních a přidělených starších záznamů. Sdílené úkoly a adresář se nemění. Nálezy zůstávají aktivní, nikoli ignorované. |
| Zjišťování účastníků sdílených úkolů | 1 | Ochrana musí zachovat sdílené funkce; změnu jejich dostupnosti potvrdit předem. |
| Stavy zakázek a úhrada DPH | 3 | Uživatel potvrdil schvalování a úhradu DPH také přidělenými pracovníky. Zachováno, nálezy zůstávají aktivní. |
| Příjemci dokumentů, podpisů a absencí | 4 | Výběr příjemce absence uživatel potvrdil zachovat. Omezení příjemců dokumentů a úprav zákaznických e-mailů vyžaduje další potvrzení. |
| Dočasné odkazy na soubory | 3 | Změna délky nebo nahrazení sdílených odkazů ovlivní zákaznické dokumenty. |
| TV odkaz | 1 | Zachovat showroomovou TV bez přihlášení; chránit vydání tajného odkazu, ale vyřešit současnou veřejnou vstupní stránku. |
| Veřejný seznam směn | 1 | Zachovat funkční přihlášení docházky pomocí PIN při omezení veřejných údajů. |
| Nahrávání příloh zákazníkem | 1 | Potvrdit povolené formáty před omezením současné podpory souborů. |
| E-maily komentářů k úkolům | 1 | Scanner označuje záměrné zasílání komentářů účastníkům; vypnutí bez souhlasu není oprava. |
| Zakládání složek na Google Disku | 1 | Scanner označuje administrátorskou volbu nadřazené složky; je potřeba určit, zda tuto funkci omezit. |

## Ověření
- Skutečné testy běžného zaměstnance, vedoucího a administrátora ověřily čtyři chráněné pomocné funkce; legitimní dotazy zůstaly dostupné.
- Externí účet nemohl číst interní částky ani cizí vůz, ani změnit interní finance přes externí zápis. Plný i starší vlastnický přístup zachován.
- Prohlížeč externím účtem uložil cenu 195 000 Kč a po obnovení ji znovu načetl; interní ceny nebyly zobrazeny. Testovací vozy i účty odstraněny.
- 57 testů výkupů, docházky, schvalování a obnovování TV prošlo.
- 12 automatických testů exportů, adres, podpisové ochrany a filtru prošlo.
- Čtyři podvržená schválení byla odmítnuta; čtyři běžné žádosti byly přijaty.
- Testovací záznamy byly odstraněny. Produkční údaje nebyly mazány.
- Kontrola aplikace nehlásí chyby sestavení.

Opravy nejsou plnohodnotným penetračním testem. Po dokončení a zveřejnění je vhodné zopakovat bezpečnostní kontrolu.