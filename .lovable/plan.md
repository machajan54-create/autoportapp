# Autoport APP 2.0 – plnohodnotná a co nejvíc automatická verze

Cíl: aplikace bude práci sama hlídat, připomínat a připravovat. Lidé jen potvrzují. Stavím na novém grafitovém vzhledu a stávajících modulech. Postup je v pěti balících a po každém je ověření na počítači i na mobilu.

## Balík A – „Můj den“ a automatický asistent
- Nová úvodní obrazovka podle role: dnešní follow-upy, komu zavolat, dnešní předání, úkoly, úklid a schvalování. Vše jde potvrdit jedním dotykem.
- Každé ráno v 7:00 dostane každý e-mail a upozornění ve zvonečku s plánem dne. Vedoucí dostane plán celého týmu.
- AI ráno projde otevřené případy a navrhne každému prodejci 3 nejdůležitější kroky s důvodem, např. „klient čeká 5 dní na nabídku“.
- Případ bez aktivity 7 dní automaticky dostane follow-up a upozorní vedoucího. Po 30 dnech ho aplikace nabídne k uzavření jako ztracený.

## Balík B – Propojení obchodu, výkupů a zakázek
- Obchodní případ se automaticky spáruje s výkupem a se zakázkou v Evidenci podle VIN, VIS nebo jména klienta. Nejisté shody nabídne k potvrzení.
- Jedna karta zákazníka ukáže všechny jeho případy, vozy, smlouvy a zakázky.
- Časová osa zakázky: přijetí → montáže → mytí → předání. Stav se posouvá sám podle odškrtnutých montáží a mytí.
- Výkup: předávací protokol v PDF vedle smlouvy a plné moci. Údaje se předvyplní podle VIN.
- Provize: měsíční vyúčtování se vytvoří samo k 1. dni v měsíci, přijde majiteli e-mailem a půjde stáhnout do Excelu.

## Balík C – Kalendář předávání s hlídáním montáží
- Denní a týdenní kalendář předání podle hodiny, lokace a předávající osoby. Termíny jde přesouvat tažením.
- Kolize se hlídají automaticky: stejná osoba nebo místo ve stejnou dobu.
- Den předem v 15:00 přijde upozornění, pokud montáž (nabíjení, přezutí, tažné zařízení, polepy) není hotová. Ráno v den předání přijde připomínka předávajícímu.
- Po předání se zakázka sama označí jako předaná a klient dostane děkovný e-mail (lze vypnout).

## Balík D – Příjem poptávek a e-mailů bez ručního přepisování
- Dokončení příjmu ze schránky Seznam Profi: nabídka v kopii nebo přeposlaná poptávka sama založí případ. Přiřadí ho prodejci podle textu „pro: Hykš“ nebo podle kopie, AI ho shrne a nastaví follow-up za 3 dny v 9:00.
- Import z Excelu (kontakty i plán předávání) pozná duplicity a sloupce sám.

## Balík E – Mobil jako pracovní nástroj
- Aplikace se dá nainstalovat na plochu telefonu a posílá upozornění přímo do telefonu.
- Spodní lišta: Můj den, Kalendář, Nový výkup, Závada.
- Rychlé focení vozu a závady s automatickým zmenšením. Fotku lze přiřadit k vozu podle naskenovaného VIN.

## Hlídání aplikace
- Týdenní souhrn pro majitele: obchod, provize, předání, docházka a místo v databázi.
- Číslo verze 2.0.0 a jednorázové okno „Co je nového“.

## Co potřebuji od vás během práce
- Poslat další Excely, které se teď používají. Podle nich plán doplním o propojení a import těchto agend.
- Založit schránku na Seznam Profi a zadat její přihlašovací údaje (balík D).
- Zveřejnit aplikaci, aby automatické e-maily a ranní plány běžely i v ostré verzi.

## Technické detaily
- A: route _authenticated/muj-den.tsx; agregační server fn nad deals, evidence_orders, tasks, cleaning_logs, approvals podle oprávnění volajícího. Managed schedule /api/public/cron/daily-plan (0 6 * * * UTC ≈ 7:00 Praha, 1 běh/den). AI návrhy přes AI Gateway, výsledek uložen do nové tabulky deal_suggestions (GRANT + RLS: vlastník a vedoucí oddělení). Limit dávky a idempotence podle ai-apps-background-batch-jobs.
- B: nullable sloupce deals.vykup_id a deals.evidence_order_id; párovací funkce v *.server.ts s návrhy shod; timeline odvozená z existujících polí montáží a mytí. Měsíční cron provizí (1 běh/měsíc), export přes safeCsvCell / xlsx.
- C: kalendář nad evidence_orders (den, hodina, lokace, kdo_predava); kontrola kolizí na serveru; cron 0 14 * * * a 0 5 * * *; děkovný e-mail přes managed sendTemplateEmail s idempotency key.
- D: zapnutí existujícího cronu seznam-inbox (každých 5 min = 288 běhů/den) po zadání SEZNAM_IMAP_*; parsování „pro:“ v inbound-email.server.ts.
- E: PWA podle skillu pwa (bez service workeru v náhledu), web push; spodní lišta v AdminShell pod md.
- Veškeré texty a chybové hlášky česky; nové moduly zařadit do sekcí menu.

## Optional ideas
- Vlastní MP4 videa a automatické karty skladových vozů na showroomové TV.
- Automatické hodnocení spokojenosti klienta po předání.
