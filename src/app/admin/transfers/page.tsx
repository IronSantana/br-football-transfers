import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireAdmin } from "@/main/admin";
import { getUseCases } from "@/main/web";
import { CLUBS, findClub } from "@/modules/clubs/domain/season-clubs";
import type { ModeratedTransfer } from "@/modules/transfers/application/ports/transfer-moderation";
import { sourceLabel } from "@/presentation/admin/source-label";
import { formatDate, kindLabel, positionLabel } from "@/presentation/format";
import { hideTransferAction, restoreTransferAction } from "../actions";

export const metadata: Metadata = { title: "Transferências publicadas", robots: { index: false, follow: false } };

const CLUB_OPTIONS = [...CLUBS].sort((a, b) => a.shortName.localeCompare(b.shortName, "pt-BR"));

function Row({ transfer: t }: { transfer: ModeratedTransfer }) {
  return (
    <li
      className={`flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-zinc-200 px-3 py-2 text-sm last:border-0 dark:border-zinc-800 ${t.hidden ? "opacity-60" : ""}`}
    >
      <time className="w-24 shrink-0 text-zinc-500">{formatDate(t.date)}</time>
      <div className="min-w-48 flex-1">
        <p className={`font-medium ${t.hidden ? "line-through" : ""}`}>
          {t.playerName}
          {t.playerPosition && <span className="ml-2 text-xs font-normal text-zinc-500">{positionLabel(t.playerPosition)}</span>}
        </p>
        <p className="text-xs text-zinc-500">
          {t.from.name ?? "?"} → {t.to.name ?? "?"} · {kindLabel(t.kind, t.feeText)}
        </p>
      </div>
      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">
        {sourceLabel(t.source)}
        {t.sourceUrl && (
          <>
            {" · "}
            <a href={t.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">
              anúncio
            </a>
          </>
        )}
      </span>
      <Link
        href={`/admin/transfers/${t.id}`}
        className="rounded-md border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
      >
        Editar
      </Link>
      <form action={t.hidden ? restoreTransferAction : hideTransferAction}>
        <input type="hidden" name="transferId" value={t.id} />
        {t.hidden ? (
          <button className="rounded-md border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900">
            Restaurar
          </button>
        ) : (
          <button className="rounded-md border border-red-300 px-2 py-1 text-xs text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950">
            Remover do site
          </button>
        )}
      </form>
    </li>
  );
}

async function TransferReview({ searchParams }: { searchParams: Promise<{ club?: string }> }) {
  await connection();
  await requireAdmin();
  const { club } = await searchParams;
  const clubSlug = club && findClub(club) ? club : undefined;
  const transfers = await getUseCases().listTransfersForReview.execute({ clubSlug });
  const hidden = transfers.filter((t) => t.hidden).length;

  return (
    <div className="flex flex-col gap-4">
      <form className="flex flex-wrap items-end gap-2 text-sm">
        <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
          Clube
          <select
            name="club"
            defaultValue={clubSlug ?? ""}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          >
            <option value="">Todos</option>
            {CLUB_OPTIONS.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.shortName}
              </option>
            ))}
          </select>
        </label>
        <button className="rounded-md border border-zinc-300 px-3 py-1.5 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900">
          Filtrar
        </button>
      </form>
      <p className="text-sm text-zinc-500">
        {transfers.length} {transfers.length === 1 ? "transferência" : "transferências"}
        {hidden > 0 && `, ${hidden} ${hidden === 1 ? "removida" : "removidas"} do site`}. Uma transferência removida continua fora do site mesmo
        que a API-Football a envie de novo, até você restaurá-la.
      </p>
      {transfers.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Nenhuma transferência nesta janela.
        </p>
      ) : (
        <ul className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
          {transfers.map((t) => (
            <Row key={t.id} transfer={t} />
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AdminTransfersPage({ searchParams }: { searchParams: Promise<{ club?: string }> }) {
  return (
    <div>
      <p className="mb-2 text-sm">
        <Link href="/admin" className="text-zinc-500 underline hover:text-zinc-900 dark:hover:text-zinc-100">
          ← Curadoria
        </Link>
      </p>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Transferências publicadas</h1>
      <Suspense fallback={<p className="text-sm text-zinc-500">Carregando…</p>}>
        <TransferReview searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
