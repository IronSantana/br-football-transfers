import Link from "next/link";
import { Suspense } from "react";
import { DIVISIONS, clubsByDivision, type Division } from "@/config/clubs";
import { TransferList, TransferListSkeleton } from "@/components/TransferList";
import { getLatestTransfers } from "@/lib/queries";

async function LatestFeed() {
  const rows = await getLatestTransfers(30);
  return <TransferList rows={rows} empty="Nenhuma transferência registrada ainda." />;
}

export default function Home() {
  return (
    <div className="flex flex-col gap-10">
      <section>
        <h1 className="text-3xl font-bold tracking-tight">Mercado da bola do futebol brasileiro</h1>
        <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">
          Quem chega e quem sai dos 40 clubes das Séries A e B. Os dados são coletados automaticamente todos os dias.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {(Object.keys(DIVISIONS) as Division[]).map((d) => (
            <Link
              key={d}
              href={`/${DIVISIONS[d].slug}`}
              className="rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-emerald-600 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="text-xl font-semibold">{DIVISIONS[d].label}</div>
              <div className="mt-1 text-sm text-zinc-500">{clubsByDivision(d).length} clubes · temporada 2027</div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Últimas movimentações</h2>
        <Suspense fallback={<TransferListSkeleton />}>
          <LatestFeed />
        </Suspense>
      </section>
    </div>
  );
}
