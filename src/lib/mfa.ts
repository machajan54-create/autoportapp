// Pravidlo pro dvoufázové ověření.
//
// Ověřovací služba hlásí dvě úrovně:
//  - currentLevel: čím se uživatel právě prokázal (aal1 = jen heslo, aal2 = heslo + kód)
//  - nextLevel:    čeho by mohl dosáhnout, když by zadal kód
//
// Kód po uživateli chceme tehdy, když má nastavený ověřovací faktor, ale v této
// session se prokázal jen heslem. To je přesně stav aal1 -> aal2.

// Ověřovací služba vrací vlastní typ úrovně, který je v knihovně rozšířený o
// libovolný řetězec, proto počítáme s řetězcem a porovnáváme jen konkrétní hodnoty.
export type AalLevel = string | null | undefined;

export type AalState = {
  currentLevel?: AalLevel;
  nextLevel?: AalLevel;
};

export function needsSecondFactor(aal: AalState | null | undefined): boolean {
  return aal?.currentLevel === "aal1" && aal?.nextLevel === "aal2";
}

// Uživatel je uvnitř aplikace bezpečně, už má za sebou i kód.
export function hasSecondFactor(aal: AalState | null | undefined): boolean {
  return aal?.currentLevel === "aal2";
}
