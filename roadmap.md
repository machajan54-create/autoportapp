# Roadmap
- [x] Pracovní report: reporty celého týmu vidí i vedoucí oddělení (nejen administrátor); ověřeno přihlášením vedoucího (4 položek, filtr zaměstnanců, tabulka „Čas podle zaměstnance“) i zaměstnance (3 vlastní položky, cizí nevidí).
- [x] Pracovní report: zadání činností a minut, vložení seznamu z e-mailu, přehled a dashboard; ověřeno uložení 21 položek, opětovné načtení, úprava a smazání, týmový přehled správce i odebrání přístupu; 6 testů prošlo.
- [x] Nastavit připomínky task-reminders a autoport-followup-reminders a pravidelné obnovování administrace na 60 minut; oba plány potvrzeny, 2 testy prošly a přehled, e-maily, úkoly i docházka ověřeny na testovacím účtu.
- [x] Evidence zakázek: tři jména ve výběru Kdo a šest lokací ve formuláři a tabulce; vytvoření, úprava i opětovné načtení ověřeny na stránce, 13 testů prošlo.
- [x] Opravit 6 dalších vybraných nálezů: 4 ochrany dotazů na cizí oprávnění a 2 úniky interních částek externího nacenění; skutečné testy rolí a uložení ceny přes stránku prošly.
- [ ] Další rizikové změny: příjemci dokumentů, formáty veřejných příloh a délka sdílených odkazů čekají na potvrzení. Výběr příjemce absence uživatel potvrdil zachovat; TV a sdílené funkce neměnit.
- [x] Opravit 12 z vybraných bezpečnostních nálezů: podvržení schválení při založení, exporty, zpracování e-mailů, podpisové události a hledání v auditu; ověřeno testy a čtyřmi skutečnými pokusy zaměstnance.
- [x] Vypnout veřejné administrátorské demo: blokace účtu, změna hesla, odebrání rolí a modulů, odmítnutí původní funkce; zachovat veřejnou showroomovou TV.
- [ ] Zbývajících 30 vybraných nálezů ponecháno aktivních: část odpovídá potvrzeným pravidlům (starší vlastní/přidělené záznamy a schvalování přidělenými pracovníky), ostatní zasahují do sdílení nebo čekají na potvrzení; žádný nebyl ignorován.
- [x] Rozšířit Evidenci zakázek na plán předávání podle přiložené tabulky, včetně montáží, úprav a importu; ověřeno ukládání a opětovné načtení.
- [x] Přenést 44 unikátních zakázek s termíny roku 2026 (potvrzeno uživatelem); existující záznamy zachovány, dvě duplicity vynechány.
- [x] E-mailová upozornění na nové případy a případy k řešení.
- [x] Denní shrnutí práce za předchozí den a týdenní report obchodních případů.
- [x] Nastavit samostatné reporty pro Kláru Hanouskovou (obchod) a Patrika Hrubého (celá firma); první skutečné e-maily odeslány a hodinové kontroly vytvořeny.
- [ ] Zveřejnit aktualizaci aplikace: pravidelné e-maily čekají na nasazení nových stránek pro odesílání (zveřejněná verze zatím vrací 404).
- [x] Upozornění vedoucím na nové obchodní případy a případy k řešení.
- [ ] Příjem nabídek ze Seznam Profi: čeká na založení schránky a zadání přihlašovacích údajů, pak zapnout kontrolu každých 5 minut.
- [ ] Přeposlání poptávky vedoucím s přiřazením prodejci („pro: Hykš“ / kopie): uživatel se k tomu vrátí.

## Vizuální a UX update v1.9 – zbývá
- Filtry v URL a vysouvací panel filtrů na mobilu
- Detail výkupu rozdělit do záložek
- „Zpět“ u mazání, upozornění na neuložené změny

## Dvoufázové ověření (2FA)
- [x] Stránka Zabezpečení: zapnutí kódu z autentizační aplikace (QR + tajný klíč), ověření kódu, vypnutí. Dobrovolné pro všechny schválené uživatele, nikdo nucený. Vypnuto: přihlášení vyzváno ke kódu, špatný kód odmítnut, správný kód vpuštěn, vypnutí na stránce, pak přihlášení bez kódu.

## Modul Fotky
- [x] Focení vozů přímo na Google Disk: VIN (i přečtení foťákem), složka podle VIN, průvodce 21 kroků, kontrola a třídění; ověřeno v prohlížeči se zkušební složkou.
- [ ] Administrátor musí vybrat hlavní složku na Disku a přidělit modul Fotky uživatelům.
## Modul Přebírání vozů
- [x] Přebírání vozů: doplněno 8 povinných pohledů na celé auto z exteriéru (předek, záď, oba boky a čtyři rohy), aby bylo zpětně poznat poškození; původní názvy souborů zůstávají rozpoznané, zobrazení ověřeno na existujícím převzetí a 6 testů prošlo.
- [x] Samostatný modul pro převzetí od přepravce: VIN, složka na Disku, 6 základních fotek, poškození a přepravní list; v prohlížeči ověřeno založení, 8 nahrání, stav Hotovo, náhled po obnovení, mobil a smazání záznamu. 5 testů prošlo.
- [ ] Administrátor musí pro Přebírání vozů vybrat hlavní složku na Disku a přidělit modul uživatelům.
## Velký test aplikace (28. 12. 2026)
- [x] Průchod všech stránek na počítači i telefonu, 186 testů, kontrola kódu, zabezpečení a plánovaných úloh; opraven pád detailu objednávky předváděcího vozu, anglická hláška u neplatného odkazu k podpisu a nahrání fotek, čas na terminálu a neexistující výkup.

## Kontrola rolí (1. 1. 2027)
- [x] Hlavní moduly otevřeny jako zaměstnanec a vedoucí oddělení na počítači i telefonu, jen čtení.
- [x] Vedoucí oddělení vidí a schvaluje nákupy, dodavatele, docházku a absence svého oddělení a vidí historii fází svých případů.
- [x] Opraveno: čtení upozornění pro nadřízené, hláška o přístupu v Nastavení, nenalezená objednávka předváděcího vozu, autoři ve Fotkách a Přebírání, text v Zabezpečení, fáze na telefonu.

## Vylepšení z 1. 1. 2027
- [ ] Zálohy: pokrytí všech novějších dat a skutečná obnova
- [ ] Jednotný seznam modulů
- [ ] Jednotný výpočet v Ziscích a bezpečné typy bonusů
- [ ] Filtry v adrese a vysouvací panel na telefonu
- [ ] Detail výkupu v záložkách
- [ ] „Zpět“ u mazání a upozornění na neuložené změny
