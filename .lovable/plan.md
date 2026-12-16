# Modul „Fotky" – focení vozů přímo na Google Disk

## Co vznikne

Nová položka **Fotky** v menu. Fotky se ukládají jen na Google Disk, který už je s aplikací propojený (dnes ho používají zálohy). V aplikaci zůstane jen krátký záznam o voze (VIN, odkaz na složku, kdo a kdy fotil) a náhledy se načítají přímo z Disku. Kapacitu aplikace fotky nezaberou.

## Jak bude průvodce fungovat

```text
1. VIN           ->  2. Složka        ->  3. Focení krok za krokem  ->  4. Kontrola a třídění
   namířit foťák     vytvoří se sama      obrys + rada ke každé         náhledy ze složky,
   nebo napsat       na Google Disku      fotce, hned se nahrává        přefotit / smazat
```

1. **VIN** – uživatel namíří foťák na VIN (štítek, sklo, technický průkaz) a aplikace ho přečte a vyplní. Vždy ho ukáže k potvrzení a jde přepsat ručně. Kontroluje se délka 17 znaků a nepovolená písmena I, O, Q.
2. **Složka** – ve zvolené hlavní složce na Disku se vytvoří složka pojmenovaná VIN (volitelně s modelem, např. `VF7XXXXXXXXXXXXXX – C5 Aircross`). Když už složka pro VIN existuje, pokračuje se v ní.
3. **Focení** – na telefonu se otevře foťák, u každého kroku je název, krátká rada a ukazatel postupu (např. 5 / 19). Fotka se hned nahraje na Disk s pořadovým názvem (`01_predni-tri-ctvrte.jpg`), takže je složka seřazená i mimo aplikaci. Krok lze přeskočit, přefotit, focení přerušit a později dokončit.
4. **Kontrola** – mřížka náhledů z Disku, u každé fotky přefotit, smazat, přesunout na jiný krok. Tlačítko „Otevřít složku na Disku".

Seznam vozů: hledání podle VIN, stav (rozfoceno / hotovo), počet fotek, kdo fotil.

## Návrh prodejních fotek

Pořadí je zvolené tak, aby fotograf obešel auto jednou dokola a pak si sedl dovnitř.

**Exteriér**
1. Přední tříčtvrteční pohled ze strany řidiče – hlavní fotka inzerátu
2. Předek zpříma
3. Levý bok
4. Zadní tříčtvrteční pohled zleva
5. Záď zpříma
6. Pravý bok
7. Přední tříčtvrteční pohled zprava
8. Detail kola a disku
9. Detail předního světlometu

**Interiér**
10. Palubní deska od dveří řidiče
11. Volant a přístrojový štít se stavem km (zapnuté zapalování)
12. Středový displej a konzole
13. Přední sedadla
14. Zadní sedadla
15. Zavazadlový prostor
16. Motorový prostor

**Doklady a detaily**
17. VIN štítek
18. Klíče
19. Servisní knížka (nepovinné)
20. Vady a poškození – libovolný počet fotek
21. Další fotky navíc – libovolný počet

Kroky 1–7, 10, 11, 13–15 budou povinné, ostatní půjdou přeskočit. Rady v průvodci: fotit na šířku, z výšky pasu, celé auto v záběru s místem okolo, čisté sklo, přední kola mírně natočená k foťáku, nefotit proti slunci.

## Přístup a nastavení

- Nový modul **Fotky** v Uživatelích; přiděluje ho administrátor jako ostatní moduly.
- Administrátor v nastavení modulu vybere hlavní složku na Disku (stejný výběr složky jako u záloh).
- Mazat celé focení smí jen administrátor; fotit a třídit každý, kdo má modul.
- Všechny hlášky česky.

## Technické detaily

- Google Drive: stávající propojení přes gateway (`GOOGLE_DRIVE_API_KEY`), sdílený `driveFetch` vytáhnout z `google-drive.functions.ts` do `src/lib/drive.server.ts` a použít i pro nový modul.
- Tabulky: `photo_sets` (vin unikátní, model, drive_folder_id, status, created_by) a `photo_settings` (singleton, root_folder_id). Seznam fotek se neukládá – čte se z Disku (`files?q='folderId' in parents`), krok se pozná z názvu souboru. RLS: modul `photos` nebo admin; DELETE jen admin. Nová hodnota `photos` v enumu `app_module`.
- Nahrávání: v prohlížeči zmenšit fotku na max. cca 2560 px JPEG (1–2 MB), poslat serverové funkci, ta ji přes gateway uloží multipart uploadem do složky. Prvním krokem ověřit limit velikosti požadavku; pokud nestačí, použít resumable upload po částech.
- Náhledy: serverová routa s ověřením přihlášení a modulu, která streamuje `thumbnailLink` / `alt=media` z Disku; nic se neukládá do úložiště aplikace.
- Čtení VIN: serverová funkce přes AI Gateway SDK (obrazový model), výstup jen 17znakový řetězec, validace v `src/lib/photos.ts` (délka, znaky, kontrolní číslice jako varování). Každé rozpoznání stojí malé množství AI kreditů.
- Seznam kroků průvodce jako jeden katalog v `src/lib/photos.ts` (klíč, název, rada, povinné, prefix souboru) – používá průvodce, třídění i názvy souborů.
- Foťák: `<input type="file" accept="image/*" capture="environment">` – spolehlivé na iPhonu i Androidu, bez zvláštních oprávnění.
- Registrace modulu na třech místech: AdminShell, CommandPalette, `admin/users.tsx` (+ `claims.functions.ts`). Tabulku `photo_sets` přidat do `backup-tables.ts`.
- Testy: validace VIN, název souboru z kroku a zpětné rozpoznání kroku, stav „hotovo" podle povinných kroků.
- Ověření: projít průvodce v prohlížeči na dočasném účtu se zkušební složkou na Disku a po testu ji smazat.

## Co je potřeba vědět předem

- Fotky zaberou místo na Google Disku účtu, který je s aplikací propojený (cca 1–2 MB na fotku, tedy asi 30–40 MB na vůz).
- Když někdo fotky přejmenuje nebo přesune přímo na Disku, aplikace je zobrazí jako „nezařazené" a půjdou znovu přiřadit ke kroku.

## Volitelné nápady

- Obrysová šablona auta přes hledáček u každého kroku.
- Odkaz na fotky u vozu ve Výkupech nebo Evidenci zakázek podle VIN.
- Stažení celé sady jako ZIP pro inzerci.
