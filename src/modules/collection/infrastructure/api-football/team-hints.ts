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
  "athletico-pr": { search: "Athletico", names: ["Athletico Paranaense", "Atletico Paranaense", "Athletico-PR"] },
  "atletico-mg": { search: "Atletico", names: ["Atletico-MG", "Atletico Mineiro"] },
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
  "nautico": { search: "Nautico", names: ["Nautico"] },
  "operario": { search: "Operario", names: ["Operario-PR", "Operario Ferroviario"] },
  "remo": { search: "Remo", names: ["Remo"] },
  "santa-cruz": { search: "Santa Cruz", names: ["Santa Cruz"] },
  "sao-bernardo": { search: "Sao Bernardo", names: ["Sao Bernardo", "Sao Bernardo FC"] },
  "sport": { search: "Sport Recife", names: ["Sport Recife"] },
};
