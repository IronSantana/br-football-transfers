"use client";

import Link from "next/link";
import type { ModeratedTransfer } from "@/modules/transfers/application/ports/transfer-moderation";
import type { TransferSide } from "@/modules/transfers/application/ports/transfer-repository";
import type { ClubOption, FormAction } from "../../admin/action-state";
import { KIND_OPTIONS } from "../../admin/confirmation-form";
import { playerProfileUrl } from "../../format";
import { Field, PositionField, inputClass } from "./MoveFields";
import { useAdminForm } from "./use-admin-form";

function SideFields({ prefix, label, side, clubs }: { prefix: "from" | "to"; label: string; side: TransferSide; clubs: ClubOption[] }) {
  return (
    <>
      <Field label={`${label} (da lista)`}>
        <select name={`${prefix}ClubSlug`} defaultValue={side.clubSlug ?? ""} className={inputClass}>
          <option value="">— outro, digitar ao lado —</option>
          {clubs.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.shortName}
            </option>
          ))}
        </select>
      </Field>
      <Field label={`${label} (nome)`}>
        <input name={`${prefix}Name`} defaultValue={side.clubSlug ? "" : (side.name ?? "")} placeholder="Ex.: Nacional-PB" className={inputClass} />
      </Field>
    </>
  );
}

/** Corrects a published move, from any source. */
export function EditTransferForm({ transfer: t, clubs, action }: { transfer: ModeratedTransfer; clubs: ClubOption[]; action: FormAction }) {
  const { formRef, onSubmit, state, pending } = useAdminForm({ save: action });
  const tmUrl = t.playerTransfermarktId === null ? "" : playerProfileUrl(t, []);

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      className="grid gap-3 rounded-lg border border-zinc-200 bg-white p-4 sm:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-950"
    >
      <input type="hidden" name="transferId" value={t.id} />
      <Field label="Jogador">
        <input name="playerName" required defaultValue={t.playerName} className={inputClass} />
      </Field>
      <PositionField position={t.playerPosition} />
      <Field label="Data">
        <input type="date" name="date" required defaultValue={t.date} className={inputClass} />
      </Field>
      <Field label="Modalidade">
        <select name="kind" defaultValue={t.kind} className={inputClass}>
          {KIND_OPTIONS.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </select>
      </Field>
      <SideFields prefix="from" label="Clube de origem" side={t.from} clubs={clubs} />
      <SideFields prefix="to" label="Clube de destino" side={t.to} clubs={clubs} />
      <Field label="Jogador no Transfermarkt (opcional)">
        <input
          name="transfermarktUrl"
          defaultValue={tmUrl}
          placeholder="https://www.transfermarkt.com.br/.../profil/spieler/123"
          className={inputClass}
        />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Link do anúncio (opcional)">
          <input name="sourceUrl" type="url" defaultValue={t.sourceUrl ?? ""} placeholder="https://" className={inputClass} />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button
          disabled={pending}
          className="rounded-md bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {pending ? "Salvando…" : "Salvar alterações"}
        </button>
        <Link href="/admin/transfers" className="text-sm text-zinc-500 underline hover:text-zinc-900 dark:hover:text-zinc-100">
          Cancelar
        </Link>
        {state.error && (
          <p role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}
