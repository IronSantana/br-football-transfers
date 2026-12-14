import Link from "next/link";
import { Suspense } from "react";
import { DIVISIONS, clubsByDivision, type Division } from "@/config/clubs";
import { getDivisionSummary, getLatestTransfers } from "@/lib/queries";
import { ClubBadge } from "./ClubBadge";
import { TransferList, TransferListSkeleton } from "./TransferList";

async function ClubGrid({ division }: { division: Division }) {
  const summary = await getDivisionSummary(division);
  return <ClubGridView division={division} summary={summary} />;
}

function ClubGridView({ division, summary }: { division: Division; summary?: Awaited<ReturnType<typeof getDivisionSummary>> }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {clubsByDivision(division).map((club) => {
        const s = summary?.get(club.slug);
        return (
          <li key={club.slug}>
            <Link
              href={`/clubes/${club.slug}`}
              className="flex h-full items-center gap-3 rounded-lg border border-zinc-200 bg-white p-3 transition hover:border-emerald-600 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <ClubBadge name={club.shortName} logo={s?.logo_url ?? null} size={32} />
              <div className="min-w-0">
                <div className="truncate font-medium">{club.shortName}</div>
                <div className="text-xs text-zinc-500">
                  {s ? (
                    <>
                      <span className="text-emerald-700 dark:text-emerald-400">+{s.arrivals}</span>
                      {" / "}
                      <span className="text-red-700 dark:text-red-400">−{s.departures}</span>
                    </>
                  ) : (
                    club.state
                  )}
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

async function DivisionFeed({ division }: { division: Division }) {
  const rows = await getLatestTransfers(40, division);
  return <TransferList rows={rows} empty="Nenhuma transferência registrada ainda nesta série." />;
}

export function DivisionPage({ division }: { division: Division }) {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{DIVISIONS[division].label} 2027</h1>
        <p className="mt-1 text-sm text-zinc-500">Chegadas (+) e saídas (−) registradas por clube.</p>
      </div>
      <Suspense fallback={<ClubGridView division={division} />}>
        <ClubGrid division={division} />
      </Suspense>
      <section>
        <h2 className="mb-3 text-xl font-semibold">Movimentações recentes</h2>
        <Suspense fallback={<TransferListSkeleton />}>
          <DivisionFeed division={division} />
        </Suspense>
      </section>
    </div>
  );
}
