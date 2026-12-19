import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireAdmin } from "@/main/admin";
import { getUseCases } from "@/main/web";
import { CLUBS, findClub } from "@/modules/clubs/domain/season-clubs";
import type { ClubOption } from "@/presentation/admin/action-state";
import { CandidateCard } from "@/presentation/components/admin/CandidateCard";
import { ManualTransferForm } from "@/presentation/components/admin/ManualTransferForm";
import { addManualTransferAction, confirmCandidateAction, rejectCandidateAction } from "./actions";

export const metadata: Metadata = { title: "Curadoria", robots: { index: false, follow: false } };

const CLUB_OPTIONS: ClubOption[] = CLUBS.map((c) => ({ slug: c.slug, shortName: c.shortName })).sort((a, b) =>
  a.shortName.localeCompare(b.shortName, "pt-BR"),
);

/** Today in Brasília, YYYY-MM-DD. */
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

async function Panel() {
  // Request-time page: reads the session and the clock.
  await connection();
  const login = await requireAdmin();
  const pending = await getUseCases().listPendingCandidates.execute();
  const date = today();

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-600 dark:text-zinc-400">
        <span>
          Conectado como <strong>{login}</strong>
        </span>
        <Link href="/admin/transfers" className="underline hover:text-zinc-900 dark:hover:text-zinc-100">
          Todas as transferências publicadas
        </Link>
        <form action="/admin/sign-out" method="post">
          <button className="underline hover:text-zinc-900 dark:hover:text-zinc-100">Sair</button>
        </form>
      </div>

      <section>
        <h2 className="mb-1 text-xl font-semibold">Aguardando revisão ({pending.length})</h2>
        <p className="mb-3 text-sm text-zinc-500">
          Notícias dos sites oficiais dos clubes que parecem falar de uma contratação ou saída. Confira o anúncio, ajuste os dados e publique.
        </p>
        {pending.length === 0 ? (
          <p className="rounded-lg border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500 dark:border-zinc-700">
            Nada para revisar agora.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {pending.map((c) => (
              <CandidateCard
                key={c.id}
                candidate={c}
                clubName={findClub(c.clubSlug)?.shortName ?? c.clubSlug}
                clubs={CLUB_OPTIONS}
                today={date}
                confirmAction={confirmCandidateAction}
                rejectAction={rejectCandidateAction}
              />
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-1 text-xl font-semibold">Cadastrar à mão</h2>
        <p className="mb-3 text-sm text-zinc-500">Para anúncios que o coletor não lê, como posts dos clubes nas redes sociais.</p>
        <ManualTransferForm clubs={CLUB_OPTIONS} today={date} action={addManualTransferAction} />
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Curadoria de transferências</h1>
      <Suspense fallback={<p className="text-sm text-zinc-500">Carregando…</p>}>
        <Panel />
      </Suspense>
    </div>
  );
}
