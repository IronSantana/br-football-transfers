/**
 * Clubs tracked by the site, by division, for the current season.
 *
 * Update this list once a year after promotions and relegations.
 * The 2027 season list was taken from the final 2026 tables
 * (Série A relegated: Internacional, Botafogo, Remo, Chapecoense;
 * promoted from Série B: Novorizontino, Juventude, Vila Nova, Fortaleza).
 *
 * `apiSearch` is the term sent to API-Football's `/teams?search=` endpoint,
 * and `apiNames` lists the team names we accept as a match (accents and case
 * are ignored). Once a club is matched, its API id is stored in the database.
 * Set `apiFootballId` to pin an id by hand when the search is ambiguous.
 */

export type Division = "A" | "B";

export interface ClubConfig {
  slug: string;
  name: string;
  shortName: string;
  state: string;
  division: Division;
  apiSearch: string;
  apiNames: string[];
  apiFootballId?: number;
}

export const SEASON = 2027;

export const CLUBS: ClubConfig[] = [
  // ---- Série A ----
  { slug: "athletico-pr", name: "Athletico Paranaense", shortName: "Athletico-PR", state: "PR", division: "A", apiSearch: "Athletico", apiNames: ["Athletico Paranaense", "Atletico Paranaense", "Athletico-PR"] },
  { slug: "atletico-mg", name: "Atlético Mineiro", shortName: "Atlético-MG", state: "MG", division: "A", apiSearch: "Atletico", apiNames: ["Atletico-MG", "Atletico Mineiro"] },
  { slug: "bahia", name: "Bahia", shortName: "Bahia", state: "BA", division: "A", apiSearch: "Bahia", apiNames: ["Bahia", "EC Bahia"] },
  { slug: "bragantino", name: "Red Bull Bragantino", shortName: "Bragantino", state: "SP", division: "A", apiSearch: "Bragantino", apiNames: ["RB Bragantino", "Red Bull Bragantino", "Bragantino"] },
  { slug: "corinthians", name: "Corinthians", shortName: "Corinthians", state: "SP", division: "A", apiSearch: "Corinthians", apiNames: ["Corinthians"] },
  { slug: "coritiba", name: "Coritiba", shortName: "Coritiba", state: "PR", division: "A", apiSearch: "Coritiba", apiNames: ["Coritiba"] },
  { slug: "cruzeiro", name: "Cruzeiro", shortName: "Cruzeiro", state: "MG", division: "A", apiSearch: "Cruzeiro", apiNames: ["Cruzeiro"] },
  { slug: "flamengo", name: "Flamengo", shortName: "Flamengo", state: "RJ", division: "A", apiSearch: "Flamengo", apiNames: ["Flamengo"] },
  { slug: "fluminense", name: "Fluminense", shortName: "Fluminense", state: "RJ", division: "A", apiSearch: "Fluminense", apiNames: ["Fluminense"] },
  { slug: "fortaleza", name: "Fortaleza", shortName: "Fortaleza", state: "CE", division: "A", apiSearch: "Fortaleza", apiNames: ["Fortaleza EC", "Fortaleza"] },
  { slug: "gremio", name: "Grêmio", shortName: "Grêmio", state: "RS", division: "A", apiSearch: "Gremio", apiNames: ["Gremio"] },
  { slug: "juventude", name: "Juventude", shortName: "Juventude", state: "RS", division: "A", apiSearch: "Juventude", apiNames: ["Juventude"] },
  { slug: "mirassol", name: "Mirassol", shortName: "Mirassol", state: "SP", division: "A", apiSearch: "Mirassol", apiNames: ["Mirassol"] },
  { slug: "novorizontino", name: "Novorizontino", shortName: "Novorizontino", state: "SP", division: "A", apiSearch: "Novorizontino", apiNames: ["Novorizontino", "Gremio Novorizontino"] },
  { slug: "palmeiras", name: "Palmeiras", shortName: "Palmeiras", state: "SP", division: "A", apiSearch: "Palmeiras", apiNames: ["Palmeiras"] },
  { slug: "santos", name: "Santos", shortName: "Santos", state: "SP", division: "A", apiSearch: "Santos", apiNames: ["Santos"] },
  { slug: "sao-paulo", name: "São Paulo", shortName: "São Paulo", state: "SP", division: "A", apiSearch: "Sao Paulo", apiNames: ["Sao Paulo"] },
  { slug: "vasco", name: "Vasco da Gama", shortName: "Vasco", state: "RJ", division: "A", apiSearch: "Vasco", apiNames: ["Vasco DA Gama", "Vasco da Gama", "Vasco"] },
  { slug: "vila-nova", name: "Vila Nova", shortName: "Vila Nova", state: "GO", division: "A", apiSearch: "Vila Nova", apiNames: ["Vila Nova"] },
  { slug: "vitoria", name: "Vitória", shortName: "Vitória", state: "BA", division: "A", apiSearch: "Vitoria", apiNames: ["Vitoria"] },

  // ---- Série B ----
  { slug: "athletic", name: "Athletic Club", shortName: "Athletic", state: "MG", division: "B", apiSearch: "Athletic", apiNames: ["Athletic Club", "Athletic"] },
  { slug: "atletico-go", name: "Atlético Goianiense", shortName: "Atlético-GO", state: "GO", division: "B", apiSearch: "Atletico", apiNames: ["Atletico Goianiense", "Atletico-GO"] },
  { slug: "botafogo", name: "Botafogo", shortName: "Botafogo", state: "RJ", division: "B", apiSearch: "Botafogo", apiNames: ["Botafogo"] },
  { slug: "botafogo-sp", name: "Botafogo-SP", shortName: "Botafogo-SP", state: "SP", division: "B", apiSearch: "Botafogo", apiNames: ["Botafogo SP", "Botafogo-SP"] },
  { slug: "ceara", name: "Ceará", shortName: "Ceará", state: "CE", division: "B", apiSearch: "Ceara", apiNames: ["Ceara"] },
  { slug: "chapecoense", name: "Chapecoense", shortName: "Chapecoense", state: "SC", division: "B", apiSearch: "Chapecoense", apiNames: ["Chapecoense-sc", "Chapecoense"] },
  { slug: "crb", name: "CRB", shortName: "CRB", state: "AL", division: "B", apiSearch: "CRB", apiNames: ["CRB"] },
  { slug: "criciuma", name: "Criciúma", shortName: "Criciúma", state: "SC", division: "B", apiSearch: "Criciuma", apiNames: ["Criciuma"] },
  { slug: "cuiaba", name: "Cuiabá", shortName: "Cuiabá", state: "MT", division: "B", apiSearch: "Cuiaba", apiNames: ["Cuiaba"] },
  { slug: "ferroviaria", name: "Ferroviária", shortName: "Ferroviária", state: "SP", division: "B", apiSearch: "Ferroviaria", apiNames: ["Ferroviaria"] },
  { slug: "goias", name: "Goiás", shortName: "Goiás", state: "GO", division: "B", apiSearch: "Goias", apiNames: ["Goias"] },
  { slug: "inter-de-limeira", name: "Inter de Limeira", shortName: "Inter de Limeira", state: "SP", division: "B", apiSearch: "Limeira", apiNames: ["Inter De Limeira", "Internacional de Limeira"] },
  { slug: "internacional", name: "Internacional", shortName: "Internacional", state: "RS", division: "B", apiSearch: "Internacional", apiNames: ["Internacional"] },
  { slug: "maringa", name: "Maringá", shortName: "Maringá", state: "PR", division: "B", apiSearch: "Maringa", apiNames: ["Maringa"] },
  { slug: "nautico", name: "Náutico", shortName: "Náutico", state: "PE", division: "B", apiSearch: "Nautico", apiNames: ["Nautico"] },
  { slug: "operario", name: "Operário Ferroviário", shortName: "Operário-PR", state: "PR", division: "B", apiSearch: "Operario", apiNames: ["Operario-PR", "Operario Ferroviario"] },
  { slug: "remo", name: "Remo", shortName: "Remo", state: "PA", division: "B", apiSearch: "Remo", apiNames: ["Remo"] },
  { slug: "santa-cruz", name: "Santa Cruz", shortName: "Santa Cruz", state: "PE", division: "B", apiSearch: "Santa Cruz", apiNames: ["Santa Cruz"] },
  { slug: "sao-bernardo", name: "São Bernardo", shortName: "São Bernardo", state: "SP", division: "B", apiSearch: "Sao Bernardo", apiNames: ["Sao Bernardo", "Sao Bernardo FC"] },
  { slug: "sport", name: "Sport Recife", shortName: "Sport", state: "PE", division: "B", apiSearch: "Sport Recife", apiNames: ["Sport Recife"] },
];

export const DIVISIONS: Record<Division, { slug: string; label: string }> = {
  A: { slug: "serie-a", label: "Série A" },
  B: { slug: "serie-b", label: "Série B" },
};

export function clubsByDivision(division: Division): ClubConfig[] {
  return CLUBS.filter((c) => c.division === division).sort((a, b) =>
    a.shortName.localeCompare(b.shortName, "pt-BR"),
  );
}

export function findClub(slug: string): ClubConfig | undefined {
  return CLUBS.find((c) => c.slug === slug);
}
