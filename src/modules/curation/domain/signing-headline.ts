export type MoveDirection = "arrival" | "departure";

/** What a club news headline seems to say about a player move. */
export interface SigningHeadline {
  /** Seen from the club that published the news. */
  direction: MoveDirection;
  /** Best guess of the player's name, or null when the headline does not make it clear. */
  playerName: string | null;
}

/** Lowercase, without accents, so keyword checks ignore spelling variants. */
const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

// News that mentions signings but is not about a first-team player move.
const IGNORED = [/\brenov/, /\bfeminin/, /\bsub-?\d/, /\btecnico\b/, /\btreinador\b/, /\bauxiliar\b/, /\bdiretor\b/, /\bingresso/];

const DEPARTURE = [/\bdeixa\b/, /\bse despede\b/, /\bdespedida\b/, /\brescis/, /\brescind/, /\bemprestad[oa]\b/, /\bvendid[oa]\b/, /\bnegociad[oa]\b/, /\bsaida\b/];

const ARRIVAL = [/\bcontrat/, /\breforco\b/, /\bacerta com\b/, /\bchega\b/, /\bchegada\b/, /\be o novo\b/, /\boficializa\b/, /\bbem-vind[oa]\b/, /\bboas-vindas\b/, /\bassina com\b/];

const POSITION_WORDS = ["atacante", "centroavante", "zagueiro", "lateral-direito", "lateral-esquerdo", "lateral", "volante", "meio-campista", "meia-atacante", "meia", "goleiro", "ponta", "extremo"];
const POSITIONS = POSITION_WORDS
  // Case-sensitive regex, so allow a capital first letter by hand.
  .map((p) => `[${p[0]}${p[0].toUpperCase()}]${p.slice(1)}`)
  .join("|");
// "Clube anuncia o zagueiro Fulano" is an arrival even without a signing keyword.
const ANNOUNCES_PLAYER = new RegExp(`\\banuncia\\b.*\\b(?:${POSITION_WORDS.join("|")})\\b`);

const NAME_WORD = "\\p{Lu}[\\p{L}'.-]*";
const PLAYER_AFTER_POSITION = new RegExp(`(?:${POSITIONS})\\s+(${NAME_WORD}(?:\\s+(?:d[aeo]s?\\s+)?${NAME_WORD})*)`, "u");

function guessPlayerName(title: string): string | null {
  const match = PLAYER_AFTER_POSITION.exec(title);
  if (!match) return null;
  return match[1].trim();
}

/**
 * Reads a club news headline and tells whether it looks like a player signing or departure.
 * It is a coarse filter: an admin reviews every result before it reaches the site.
 */
export function readSigningHeadline(title: string): SigningHeadline | null {
  const text = normalize(title);
  if (IGNORED.some((re) => re.test(text))) return null;
  const direction: MoveDirection | null = DEPARTURE.some((re) => re.test(text))
    ? "departure"
    : ARRIVAL.some((re) => re.test(text)) || ANNOUNCES_PLAYER.test(text)
      ? "arrival"
      : null;
  if (direction === null) return null;

  return { direction, playerName: guessPlayerName(title) };
}
