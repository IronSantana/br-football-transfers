"use client";

import { useActionState } from "react";
import { INITIAL_ACTION_STATE, type ClubOption, type FormAction } from "../../admin/action-state";
import { Field, MoveFields, inputClass } from "./MoveFields";

/** For moves announced where the detector does not look, such as a club's Instagram post. */
export function ManualTransferForm({ clubs, today, action }: { clubs: ClubOption[]; today: string; action: FormAction }) {
  const [state, submit, pending] = useActionState(action, INITIAL_ACTION_STATE);

  return (
    <form action={submit} className="grid gap-3 rounded-lg border border-zinc-200 bg-white p-4 sm:grid-cols-3 dark:border-zinc-800 dark:bg-zinc-950">
      <Field label="Clube que anunciou">
        <select name="clubSlug" required defaultValue="" className={inputClass}>
          <option value="" disabled>
            Escolha o clube
          </option>
          {clubs.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.shortName}
            </option>
          ))}
        </select>
      </Field>
      <div className="sm:col-span-2">
        <Field label="Link do anúncio (opcional)">
          <input name="sourceUrl" type="url" placeholder="https://" className={inputClass} />
        </Field>
      </div>
      <MoveFields clubs={clubs} date={today} />
      <div className="flex items-center gap-3 sm:col-span-3">
        <button
          disabled={pending}
          className="rounded-md bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {pending ? "Publicando…" : "Publicar transferência"}
        </button>
        {state.error && (
          <p role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}
