import type { Club } from "./club";

/**
 * Clubs tracked by the site in the current season.
 *
 * Update once a year after promotions and relegations. The 2027 list comes from
 * the final 2026 tables (Série A relegated: Internacional, Botafogo, Remo,
 * Chapecoense; promoted from Série B: Novorizontino, Juventude, Vila Nova, Fortaleza).
 */
export const SEASON = 2027;

export const CLUBS: Club[] = [
  // ---- Série A ----
  { slug: "athletico-pr", name: "Athletico Paranaense", shortName: "Athletico-PR", state: "PR", division: "A" },
  { slug: "atletico-mg", name: "Atlético Mineiro", shortName: "Atlético-MG", state: "MG", division: "A" },
  { slug: "bahia", name: "Bahia", shortName: "Bahia", state: "BA", division: "A" },
  { slug: "bragantino", name: "Red Bull Bragantino", shortName: "Bragantino", state: "SP", division: "A" },
  { slug: "corinthians", name: "Corinthians", shortName: "Corinthians", state: "SP", division: "A" },
  { slug: "coritiba", name: "Coritiba", shortName: "Coritiba", state: "PR", division: "A" },
  { slug: "cruzeiro", name: "Cruzeiro", shortName: "Cruzeiro", state: "MG", division: "A" },
  { slug: "flamengo", name: "Flamengo", shortName: "Flamengo", state: "RJ", division: "A" },
  { slug: "fluminense", name: "Fluminense", shortName: "Fluminense", state: "RJ", division: "A" },
  { slug: "fortaleza", name: "Fortaleza", shortName: "Fortaleza", state: "CE", division: "A" },
  { slug: "gremio", name: "Grêmio", shortName: "Grêmio", state: "RS", division: "A" },
  { slug: "juventude", name: "Juventude", shortName: "Juventude", state: "RS", division: "A" },
  { slug: "mirassol", name: "Mirassol", shortName: "Mirassol", state: "SP", division: "A" },
  { slug: "novorizontino", name: "Novorizontino", shortName: "Novorizontino", state: "SP", division: "A" },
  { slug: "palmeiras", name: "Palmeiras", shortName: "Palmeiras", state: "SP", division: "A" },
  { slug: "santos", name: "Santos", shortName: "Santos", state: "SP", division: "A" },
  { slug: "sao-paulo", name: "São Paulo", shortName: "São Paulo", state: "SP", division: "A" },
  { slug: "vasco", name: "Vasco da Gama", shortName: "Vasco", state: "RJ", division: "A" },
  { slug: "vila-nova", name: "Vila Nova", shortName: "Vila Nova", state: "GO", division: "A" },
  { slug: "vitoria", name: "Vitória", shortName: "Vitória", state: "BA", division: "A" },

  // ---- Série B ----
  { slug: "athletic", name: "Athletic Club", shortName: "Athletic", state: "MG", division: "B" },
  { slug: "atletico-go", name: "Atlético Goianiense", shortName: "Atlético-GO", state: "GO", division: "B" },
  { slug: "botafogo", name: "Botafogo", shortName: "Botafogo", state: "RJ", division: "B" },
  { slug: "botafogo-sp", name: "Botafogo-SP", shortName: "Botafogo-SP", state: "SP", division: "B" },
  { slug: "ceara", name: "Ceará", shortName: "Ceará", state: "CE", division: "B" },
  { slug: "chapecoense", name: "Chapecoense", shortName: "Chapecoense", state: "SC", division: "B" },
  { slug: "crb", name: "CRB", shortName: "CRB", state: "AL", division: "B" },
  { slug: "criciuma", name: "Criciúma", shortName: "Criciúma", state: "SC", division: "B" },
  { slug: "cuiaba", name: "Cuiabá", shortName: "Cuiabá", state: "MT", division: "B" },
  { slug: "ferroviaria", name: "Ferroviária", shortName: "Ferroviária", state: "SP", division: "B" },
  { slug: "goias", name: "Goiás", shortName: "Goiás", state: "GO", division: "B" },
  { slug: "inter-de-limeira", name: "Inter de Limeira", shortName: "Inter de Limeira", state: "SP", division: "B" },
  { slug: "internacional", name: "Internacional", shortName: "Internacional", state: "RS", division: "B" },
  { slug: "maringa", name: "Maringá", shortName: "Maringá", state: "PR", division: "B" },
  { slug: "nautico", name: "Náutico", shortName: "Náutico", state: "PE", division: "B" },
  { slug: "operario", name: "Operário Ferroviário", shortName: "Operário-PR", state: "PR", division: "B" },
  { slug: "remo", name: "Remo", shortName: "Remo", state: "PA", division: "B" },
  { slug: "santa-cruz", name: "Santa Cruz", shortName: "Santa Cruz", state: "PE", division: "B" },
  { slug: "sao-bernardo", name: "São Bernardo", shortName: "São Bernardo", state: "SP", division: "B" },
  { slug: "sport", name: "Sport Recife", shortName: "Sport", state: "PE", division: "B" },
];

export function findClub(slug: string): Club | undefined {
  return CLUBS.find((c) => c.slug === slug);
}

export function clubsByDivision(division: Club["division"]): Club[] {
  return CLUBS.filter((c) => c.division === division).sort((a, b) =>
    a.shortName.localeCompare(b.shortName, "pt-BR"),
  );
}
