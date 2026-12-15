/**
 * How to find each tracked club in API-Football.
 *
 * `search` is sent to `/teams?search=` and `names` lists the team names accepted
 * as a match (accents and case are ignored). Set `id` to pin a team id by hand
 * when the search is ambiguous.
 */
export interface TeamHint {
  search: string;
  names: string[];
  id?: number;
}

export const TEAM_HINTS: Record<string, TeamHint> = {
  // Pinned: the search for "Athletico" only returns youth and women's teams.
  "athletico-pr": { search: "Athletico", names: ["Athletico Paranaense", "Atletico Paranaense", "Athletico-PR"], id: 134 },
  // Pinned: 117 "Atletico Mineiro" is a duplicate entry with no crest.
  "atletico-mg": { search: "Atletico", names: ["Atletico-MG", "Atletico Mineiro"], id: 1062 },
  "bahia": { search: "Bahia", names: ["Bahia", "EC Bahia"] },
  "bragantino": { search: "Bragantino", names: ["RB Bragantino", "Red Bull Bragantino", "Bragantino"] },
  "corinthians": { search: "Corinthians", names: ["Corinthians"] },
  "coritiba": { search: "Coritiba", names: ["Coritiba"] },
  "cruzeiro": { search: "Cruzeiro", names: ["Cruzeiro"] },
  "flamengo": { search: "Flamengo", names: ["Flamengo"] },
  "fluminense": { search: "Fluminense", names: ["Fluminense"] },
  "fortaleza": { search: "Fortaleza", names: ["Fortaleza EC", "Fortaleza"] },
  "gremio": { search: "Gremio", names: ["Gremio"] },
  "juventude": { search: "Juventude", names: ["Juventude"] },
  "mirassol": { search: "Mirassol", names: ["Mirassol"] },
  "novorizontino": { search: "Novorizontino", names: ["Novorizontino", "Gremio Novorizontino"] },
  "palmeiras": { search: "Palmeiras", names: ["Palmeiras"] },
  "santos": { search: "Santos", names: ["Santos"] },
  "sao-paulo": { search: "Sao Paulo", names: ["Sao Paulo"] },
  "vasco": { search: "Vasco", names: ["Vasco DA Gama", "Vasco da Gama", "Vasco"] },
  "vila-nova": { search: "Vila Nova", names: ["Vila Nova"] },
  "vitoria": { search: "Vitoria", names: ["Vitoria"] },
  "athletic": { search: "Athletic", names: ["Athletic Club", "Athletic"] },
  "atletico-go": { search: "Atletico", names: ["Atletico Goianiense", "Atletico-GO"] },
  "botafogo": { search: "Botafogo", names: ["Botafogo"] },
  "botafogo-sp": { search: "Botafogo", names: ["Botafogo SP", "Botafogo-SP"] },
  "ceara": { search: "Ceara", names: ["Ceara"] },
  "chapecoense": { search: "Chapecoense", names: ["Chapecoense-sc", "Chapecoense"] },
  "crb": { search: "CRB", names: ["CRB"] },
  "criciuma": { search: "Criciuma", names: ["Criciuma"] },
  "cuiaba": { search: "Cuiaba", names: ["Cuiaba"] },
  "ferroviaria": { search: "Ferroviaria", names: ["Ferroviaria"] },
  "goias": { search: "Goias", names: ["Goias"] },
  "inter-de-limeira": { search: "Limeira", names: ["Inter De Limeira", "Internacional de Limeira"] },
  "internacional": { search: "Internacional", names: ["Internacional"] },
  "maringa": { search: "Maringa", names: ["Maringa"] },
  // Pinned: "Nautico Recife".
  "nautico": { search: "Nautico", names: ["Nautico"], id: 755 },
  // Pinned: "Operario-PR"; 2217 "Operario Ferroviario" is another club's crest.
  "operario": { search: "Operario", names: ["Operario-PR", "Operario Ferroviario"], id: 1223 },
  "remo": { search: "Remo", names: ["Remo"] },
  // Pinned: 753 and 13974 are both "Santa Cruz" with the same crest; 753 is the long-standing entry.
  "santa-cruz": { search: "Santa Cruz", names: ["Santa Cruz"], id: 753 },
  "sao-bernardo": { search: "Sao Bernardo", names: ["Sao Bernardo", "Sao Bernardo FC"] },
  "sport": { search: "Sport Recife", names: ["Sport Recife"] },
};
