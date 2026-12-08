# Autoport APP 2.0 – návrh

Verze 2.0 navazuje na nový grafitový vzhled. Přidává funkce, které vedení a prodejci využijí každý den. Navrhuji ji udělat ve čtyřech balících. Můžete schválit všechny, nebo jen vybrané.

## Balík A – Ranní přehled „Můj den“ (pro každého uživatele)
- Nová úvodní obrazovka po přihlášení, na které každý vidí jen svou práci: dnešní follow-upy, komu dnes zavolat, dnešní předání vozů z Evidence zakázek, své úkoly, přidělený úklid a čekající schvalování.
- Úkol nebo úklid půjde odškrtnout jedním dotykem i na mobilu.
- Vedoucí uvidí totéž za celý svůj tým.

## Balík B – Propojení obchodu a vozů
- Obchodní případ půjde propojit s výkupem i se zakázkou v Evidenci zakázek. Z případu se pak dostanete na vůz a smlouvu a ze zakázky zpět na zákazníka.
- Na zakázce bude časová osa: přijetí, montáže, mytí, předání.
- U výkupu bude předávací protokol v PDF vedle kupní smlouvy a plné moci.
- Měsíční přehled provizí s vyúčtováním do Excelu.

## Balík C – Kalendář předávání
- Týdenní a denní kalendář předání podle dne, hodiny, lokace a předávající osoby.
- Barevně odlišené zakázky, kterým chybí montáž (nabíjení, přezutí, tažné zařízení).
- Upozornění den předem, pokud je montáž stále nehotová.

## Balík D – Mobil jako pracovní nástroj
- Spodní lišta na mobilu se čtyřmi nejčastějšími akcemi: Můj den, Evidence, Nový výkup, Hlášení závady.
- Aplikaci půjde nainstalovat na plochu telefonu jako ikonu.
- Rychlé focení vozu a závady rovnou z lišty.

## Na závěr
- Číslo verze se změní na 2.0.0 a v aplikaci se jednou zobrazí okno „Co je nového“.
- Každý balík ověřím na počítači i na mobilu.

## Technické detaily
- A: nová stránka _authenticated/muj-den.tsx, server funkce, která skládá data z existujících modulů (deals, evidence_orders, tasks, cleaning_logs, approvals) podle oprávnění volajícího; žádné nové tabulky.
- B: migrace přidá do deals nullable sloupce vykup_id a evidence_order_id (plain uuid, RLS beze změny, čtení přes existující scoped funkce); protokol přes stávající pdf-lib generátor; export přes safeCsvCell / xlsx.
- C: čte evidence_orders (den, hodina, lokace, kdo_predava, montaze); připomínka přes existující managed e-mail a zvoneček.
- D: PWA podle skillu pwa (manifest už existuje), spodní lišta v AdminShell pod md.
- APP_VERSION v src/lib/version.ts na 2.0.0; okno „Co je nového“ si pamatuje zobrazení v localStorage.

## Optional ideas
- AI shrnutí týdne pro majitele v e-mailovém reportu.
- Vlastní MP4 videa a karty skladových vozů na showroomové TV.
