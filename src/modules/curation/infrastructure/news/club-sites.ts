import type { ClubSite } from "@/modules/curation/domain/club-site";

/**
 * Official websites whose news feeds are checked for signings.
 *
 * Only clubs whose official address could be confirmed are listed. Clubs left out
 * (Mirassol, Novorizontino, Vila Nova, Atlético-GO, Botafogo-SP, CRB, Cuiabá,
 * Ferroviária, Maringá, Operário-PR, São Bernardo, Criciúma) can be added once
 * their address is checked; until then their moves can be entered by hand in the
 * admin panel. A site without a feed shows up as a warning in the detection log.
 */
export const CLUB_SITES: ClubSite[] = [
  // ---- Série A ----
  { clubSlug: "athletico-pr", url: "https://athletico.com.br/" },
  { clubSlug: "atletico-mg", url: "https://atletico.com.br/" },
  { clubSlug: "bahia", url: "https://www.esporteclubebahia.com.br/" },
  { clubSlug: "bragantino", url: "https://www.redbullbragantino.com.br/" },
  { clubSlug: "corinthians", url: "https://www.corinthians.com.br/" },
  { clubSlug: "coritiba", url: "https://www.coritiba.com.br/" },
  { clubSlug: "cruzeiro", url: "https://www.cruzeiro.com.br/" },
  { clubSlug: "flamengo", url: "https://www.flamengo.com.br/" },
  { clubSlug: "fluminense", url: "https://www.fluminense.com.br/" },
  { clubSlug: "fortaleza", url: "https://www.fortaleza1918.com.br/" },
  { clubSlug: "gremio", url: "https://gremio.net/" },
  { clubSlug: "juventude", url: "https://www.juventude.com.br/" },
  { clubSlug: "palmeiras", url: "https://www.palmeiras.com.br/" },
  { clubSlug: "santos", url: "https://www.santosfc.com.br/" },
  { clubSlug: "sao-paulo", url: "https://www.saopaulofc.net/" },
  { clubSlug: "vasco", url: "https://vasco.com.br/" },
  { clubSlug: "vitoria", url: "https://www.ecvitoria.com.br/" },

  // ---- Série B ----
  { clubSlug: "athletic", url: "https://athleticclub.com.br/" },
  { clubSlug: "botafogo", url: "https://www.botafogo.com.br/" },
  { clubSlug: "ceara", url: "https://www.cearasc.com/" },
  { clubSlug: "chapecoense", url: "https://chapecoense.com/" },
  { clubSlug: "goias", url: "https://goiasec.com.br/" },
  { clubSlug: "inter-de-limeira", url: "https://interdelimeira.com/" },
  { clubSlug: "internacional", url: "https://internacional.com.br/" },
  { clubSlug: "nautico", url: "https://www.nautico-pe.com.br/" },
  { clubSlug: "remo", url: "https://clubedoremo.com.br/" },
  { clubSlug: "santa-cruz", url: "https://www.santacruzpe.com.br/" },
  { clubSlug: "sport", url: "https://sportrecife.com.br/" },
];
