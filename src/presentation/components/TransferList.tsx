import Link from "next/link";
import type { TransferListItem, TransferSide } from "@/modules/transfers/application/ports/transfer-repository";
import { formatDate, kindLabel, playerProfileUrl, positionLabel } from "../format";
import { clubPath } from "../routes";
import { ClubBadge } from "./ClubBadge";

function Side({ side }: { side: TransferSide }) {
  const label = side.name ?? "Sem clube";
  const name = side.clubSlug ? (
    <Link href={clubPath(side.clubSlug)} className="hover:underline">
      {label}
    </Link>
  ) : (
    <span>{label}</span>
  );
  return (
    <>
      <ClubBadge name={side.name} logo={side.logoUrl} size={20} />
      {name}
    </>
  );
}

const KIND_STYLES: Record<string, string> = {
  fee: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  free: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  loan: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  loan_return: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300",
  unknown: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

export function TransferList({ rows, empty }: { rows: TransferListItem[]; empty: string }) {
  if (rows.length === 0) {
    return <p className="rounded-lg border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500 dark:border-zinc-700">{empty}</p>;
  }
  return (
    <ul className="divide-y divide-zinc-200 overflow-hidden rounded-lg border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950">
      {rows.map((t) => (
        <li key={t.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="min-w-0 flex-1">
            <a
              href={playerProfileUrl(t, [t.from.name, t.to.name])}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold hover:underline"
              title={t.playerTransfermarktId === null ? "Buscar jogador no Transfermarkt" : "Ver perfil no Transfermarkt"}
            >
              {t.playerName}
            </a>
            {t.playerPosition && <span className="ml-2 text-xs font-medium uppercase tracking-wide text-zinc-500">{positionLabel(t.playerPosition)}</span>}
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
              <Side side={t.from} />
              <span aria-label="para">→</span>
              <Side side={t.to} />
            </div>
          </div>
          <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1">
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${KIND_STYLES[t.kind] ?? KIND_STYLES.unknown}`}>
              {kindLabel(t.kind, t.feeText)}
            </span>
            <time dateTime={t.date} className="text-xs text-zinc-500">
              {formatDate(t.date)}
            </time>
            {t.sourceUrl && (
              <a href={t.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-emerald-700 hover:underline dark:text-emerald-400">
                anúncio oficial ↗
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function TransferListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800" aria-busy>
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex flex-col gap-2 px-4 py-4">
          <div className="h-4 w-40 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-3 w-64 animate-pulse rounded bg-zinc-100 dark:bg-zinc-900" />
        </li>
      ))}
    </ul>
  );
}
