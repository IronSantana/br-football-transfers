import { KIND_OPTIONS } from "../../admin/confirmation-form";
import type { ClubOption } from "../../admin/action-state";

const input =
  "w-full rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
      {label}
      {children}
    </label>
  );
}

export { input as inputClass };

/** The fields that describe a move, shared by the review and the manual entry forms. */
export function MoveFields({
  clubs,
  excludeSlug,
  playerName,
  direction,
  date,
}: {
  clubs: ClubOption[];
  excludeSlug?: string;
  playerName?: string | null;
  direction?: "arrival" | "departure";
  date: string;
}) {
  return (
    <>
      <Field label="Jogador">
        <input name="playerName" required defaultValue={playerName ?? ""} className={input} />
      </Field>
      <Field label="Tipo de movimento">
        <select name="direction" defaultValue={direction ?? "arrival"} className={input}>
          <option value="arrival">Chegada ao clube</option>
          <option value="departure">Saída do clube</option>
        </select>
      </Field>
      <Field label="Outro clube (da lista)">
        <select name="otherClubSlug" defaultValue="" className={input}>
          <option value="">— outro, digitar ao lado —</option>
          {clubs
            .filter((c) => c.slug !== excludeSlug)
            .map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.shortName}
              </option>
            ))}
        </select>
      </Field>
      <Field label="Outro clube (nome)">
        <input name="otherClubName" placeholder="Ex.: Nacional-PB" className={input} />
      </Field>
      <Field label="Data">
        <input type="date" name="date" required defaultValue={date} className={input} />
      </Field>
      <Field label="Jogador no Transfermarkt (opcional)">
        <input name="transfermarktUrl" placeholder="https://www.transfermarkt.com.br/.../profil/spieler/123" className={input} />
      </Field>
      <Field label="Modalidade">
        <select name="kind" defaultValue="unknown" className={input}>
          {KIND_OPTIONS.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}
