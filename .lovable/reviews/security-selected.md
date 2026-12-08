# Vybrané bezpečnostní nálezy

## Opraveno: 14
- Dvě možnosti veřejného administrátorského demo přístupu: účet zablokován, heslo změněno, role a moduly odebrány; původní veřejná funkce pouze odmítá požadavek. Showroomová TV beze změn, bez přihlášení.
- Čtyři možnosti podvržení schválení při založení nákupu, dodavatele, absence a docházky. Skutečný test běžného zaměstnance odmítl schválené záznamy a povolil běžné žádosti.
- Čtyři nebezpečné exporty: archivovaná docházka, mzdové výkazy, zakázky a kniha jízd. Text nezačne být vykonávaným vzorcem a zůstane uvnitř správné buňky.
- Příjem e-mailů: omezená délka adres a zpracování bez problematického vzoru.
- Dvě podpisové události: nepovolená změna objednávky už nevytvoří událost o vložení nebo odstranění podpisu.
- Hledání v auditu: text hledání nemůže přidávat další podmínky.

## Zbývá: 36
Všechny zbývající nálezy zůstávají aktivní. Žádný nález nebyl ignorován. Nejsou označené jako opravené.

| Oblast | Počet | Co je potřeba potvrdit nebo zachovat |
|---|---:|---|
| Přístup po odebrání modulu a adresář zaměstnanců | 14 | Má odebrání modulu odebrat i přístup k vlastním a přiděleným starším záznamům? Úkoly jsou dnes sdílené i bez samostatného přístupu. |
| Zjišťování přístupů a vztahů jiných uživatelů | 5 | Je třeba zachovat ověřování oddělení, schvalovatelů a účastníků pro legitimní vedení; rozsah nové ochrany souvisí s potvrzenými přístupy. |
| Stavy zakázek a úhrada DPH | 3 | Omezení pouze na administrátory by prodejcům a přiděleným pracovníkům odebralo současné úkony. |
| Příjemci dokumentů, podpisů a absencí | 4 | Omezení příjemců a úprav zákaznických e-mailů může změnit běžné předávání dokumentů. |
| Dočasné odkazy na soubory | 3 | Změna délky nebo nahrazení sdílených odkazů ovlivní zákaznické dokumenty. |
| Externí nacenění | 2 | Oddělit interní ceny od externího přístupu při zachování údajů potřebných pro nacenění. |
| TV odkaz | 1 | Zachovat showroomovou TV bez přihlášení; chránit vydání tajného odkazu, ale vyřešit současnou veřejnou vstupní stránku. |
| Veřejný seznam směn | 1 | Zachovat funkční přihlášení docházky pomocí PIN při omezení veřejných údajů. |
| Nahrávání příloh zákazníkem | 1 | Potvrdit povolené formáty před omezením současné podpory souborů. |
| E-maily komentářů k úkolům | 1 | Scanner označuje záměrné zasílání komentářů účastníkům; vypnutí bez souhlasu není oprava. |
| Zakládání složek na Google Disku | 1 | Scanner označuje administrátorskou volbu nadřazené složky; je potřeba určit, zda tuto funkci omezit. |

## Ověření
- 12 automatických testů exportů, adres, podpisové ochrany a filtru prošlo.
- Čtyři podvržená schválení byla odmítnuta; čtyři běžné žádosti byly přijaty.
- Testovací záznamy byly odstraněny. Produkční údaje nebyly mazány.
- Kontrola aplikace nehlásí chyby sestavení.

Opravy nejsou plnohodnotným penetračním testem. Po dokončení a zveřejnění je vhodné zopakovat bezpečnostní kontrolu.