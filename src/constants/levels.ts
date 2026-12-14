// Système scolaire sénégalais (francophone)
export const LEVELS = [
  "Sixième", "Cinquième", "Quatrième", "Troisième",
  "Seconde", "Première", "Terminale",
] as const;

// Séries possibles (selon le niveau, surtout lycée)
export const SERIES = [
  "S1", "S2", "S3", "S4", "S5",
  "L", "L1", "L2", "L'1", "L'2",
  "ES", "G", "STIDD", "T1", "T2",
] as const;

// Groupes (lettres pour scinder une même série)
export const GROUPS = [
  "A", "B", "C", "D", "E", "F", "G", "H", "I", "J",
  "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T",
] as const;

export const composeClassName = (level: string, serie?: string | null, groupe?: string | null) =>
  [level, serie, groupe].filter(Boolean).join(" ").trim();
