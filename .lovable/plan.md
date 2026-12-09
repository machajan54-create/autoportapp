# Vizuální, mobilní a UX update (v1.9)

Cíl: aplikace má působit jednotně, rychle se v ní pracuje na počítači i v telefonu a uživatel vždy ví, co se děje a co má udělat dál.

## 1. Grafika
- Přihlášení, obnova hesla, úvodní stránka a docházkový terminál převést do grafitového vzhledu (dnes jediné obrazovky se starými barvami).
- Jednotná hlavička každé stránky: název, krátký popis, hlavní tlačítko vpravo, drobečková navigace u detailů.
- Jednotné stavové štítky (barva + tečka) pro obchodní případy, výkupy, zakázky, závady, úkoly a absence.
- Prázdné stavy s ikonou, vysvětlením a tlačítkem („Zatím žádný výkup — Přidat výkup").
- Načítání pomocí kostry obsahu místo prázdné obrazovky nebo spinneru.
- Jemné přechody u otevírání dialogů a karet, decentní zvýraznění řádků.

## 2. Mobil a tablet
- Spodní lišta v telefonu: Přehled, Obchod, Vozy, Úkoly, Menu.
- Tabulky se na telefonu mění v přehledné karty (obchodní případy, výkupy, evidence zakázek, závady, úkoly, docházka).
- Filtry na telefonu schované do vysouvacího panelu s počtem aktivních filtrů.
- Dialogy a formuláře na telefonu přes celou obrazovku, tlačítko Uložit stále dole na dosah palce.
- Detail výkupu (nejdelší obrazovka) rozdělit do záložek: Vůz, Klient, Cena a provize, Fotky, Dokumenty.
- Větší dotykové plochy (min. 44 px) a správné klávesnice (číselná pro ceny, km, telefon).

## 3. UX
- Potvrzení po každé akci a možnost „Zpět" u mazání a změny stavu.
- Neuložené změny: upozornění při odchodu z formuláře.
- Validace přímo u pole, česky, s jasným popisem co opravit.
- Rychlé akce v řádcích (zavolat, změnit stav, naplánovat follow-up) bez otevírání detailu.
- Seznamy si pamatují filtry, řazení a hledání po návratu z detailu.
- Hledání (Ctrl+K) rozšířit o přímé akce: „Nový výkup", „Nový případ", „Dnešní předání".
- Klávesové zkratky na počítači (N = nový záznam, / = hledat).
- Zobrazení počtu záznamů a stránkování u dlouhých seznamů.

## 4. Kontrola
- Projít všechny obrazovky na 390, 768 a 1280 px (bez přetékání, čitelnost, kontrast).
- Základní přístupnost: popisky tlačítek s ikonou, ovládání klávesnicí, viditelný fokus.
- Showroomová TV zůstává beze změny.

## Technické detaily
- Nové sdílené komponenty: PageHeader, StatusBadge (mapa stav→token), EmptyState, ListSkeleton, ResponsiveList (tabulka ≥ md, karty < md), MobileBottomNav v AdminShell, FilterSheet, StickyFormFooter.
- Stav filtrů v URL search params (TanStack Router validateSearch), aby přežil návrat.
- useUnsavedChangesGuard přes useBlocker.
- Toast s akcí Zpět: odložené provedení mutace (5 s) nebo inverzní mutace.
- auth.tsx, reset-password.tsx, index.tsx, terminal.tsx: nahradit slate/white třídy tokeny ze src/styles.css; přihlašovací logika beze změny.
- vykupy/$id.tsx (1463 řádků) rozdělit na podkomponenty podle záložek, logika beze změny.
- Bez změn databáze.

## Postup
1. Sdílené komponenty + spodní lišta.
2. Převod seznamů a filtrů (obchod, výkupy, evidence, závady, úkoly, docházka).
3. Detail výkupu a formuláře.
4. Přihlášení, úvod, terminál.
5. UX doplňky (Zpět, neuložené změny, zkratky, Ctrl+K).
6. Kontrola na třech šířkách obrazovky.
