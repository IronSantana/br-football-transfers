"use client";

import type { TransferCandidate } from "@/modules/curation/domain/transfer-candidate";
import { formatDate } from "../../format";
import type { ClubOption, FormAction } from "../../admin/action-state";
import { useAdminForm } from "./use-admin-form";
import { MoveFields } from "./MoveFields";

const DIRECTION_LABELS = { arrival: "chegada", departure: "saída" } as const;

export function CandidateCard({
  candidate,
  clubName,
  clubs,
  today,
  confirmAction,
  rejectAction,
}: {
  candidate: TransferCandidate;
  clubName: string;
  clubs: ClubOption[];
  today: string;
  confirmAction: FormAction;
  rejectAction: FormAction;
}) {
  const { formRef, onSubmit, state, pending, pendingAction } = useAdminForm({ confirm: confirmAction, reject: rejectAction });
  const confirming = pendingAction === "confirm";
  const rejecting = pendingAction === "reject";
  const published = candidate.publishedAt?.slice(0, 10) ?? null;
  const error = state.error;

  return (
    <li className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium dark:bg-zinc-800">
          {clubName} · provável {DIRECTION_LABELS[candidate.direction]}
        </span>
        {published && <time className="text-xs text-zinc-500">{formatDate(published)}</time>}
      </div>
      <p className="mt-2 font-semibold">
        {candidate.sourceUrl ? (
          <a href={candidate.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
            {candidate.headline} ↗
          </a>
        ) : (
          candidate.headline
        )}
      </p>

      <form ref={formRef} onSubmit={onSubmit} className="mt-3 grid gap-3 sm:grid-cols-3">
        <input type="hidden" name="candidateId" value={candidate.id} />
        <MoveFields
          clubs={clubs}
          excludeSlug={candidate.clubSlug}
          playerName={candidate.suggestedPlayerName}
          direction={candidate.direction}
          date={published ?? today}
        />
        <div className="flex items-end gap-2 sm:col-span-3">
          <button
            name="_action"
            value="confirm"
            disabled={pending}
            className="rounded-md bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {confirming ? "Publicando…" : "Confirmar e publicar"}
          </button>
          <button
            name="_action"
            value="reject"
            formNoValidate
            disabled={pending}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            {rejecting ? "Descartando…" : "Não é transferência"}
          </button>
        </div>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </li>
  );
}
