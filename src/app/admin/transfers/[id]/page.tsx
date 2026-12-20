import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireAdmin } from "@/main/admin";
import { getUseCases } from "@/main/web";
import { CLUBS } from "@/modules/clubs/domain/season-clubs";
import { CURATED_SOURCE } from "@/modules/transfers/domain/transfer";
import { TransferNotFoundError } from "@/modules/transfers/application/use-cases/moderate-transfers";
import type { ClubOption } from "@/presentation/admin/action-state";
import { sourceLabel } from "@/presentation/admin/source-label";
import { EditTransferForm } from "@/presentation/components/admin/EditTransferForm";
import { editTransferAction } from "../../actions";

export const metadata: Metadata = { title: "Editar transferência", robots: { index: false, follow: false } };

const CLUB_OPTIONS: ClubOption[] = CLUBS.map((c) => ({ slug: c.slug, shortName: c.shortName })).sort((a, b) =>
  a.shortName.localeCompare(b.shortName, "pt-BR"),
);

async function Editor({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireAdmin();
  const { id } = await params;
  const transfer = await getUseCases()
    .getTransferForEdit.execute(id)
    .catch((err: unknown) => {
      if (err instanceof TransferNotFoundError) notFound();
      throw err;
    });

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-zinc-500">
        Fonte: {sourceLabel(transfer.source)}
        {transfer.source !== CURATED_SOURCE && ". Depois de editada, a próxima coleta da API-Football não muda mais esta transferência."}
      </p>
      <EditTransferForm transfer={transfer} clubs={CLUB_OPTIONS} action={editTransferAction} />
    </div>
  );
}

export default function EditTransferPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div>
      <p className="mb-2 text-sm">
        <Link href="/admin/transfers" className="text-zinc-500 underline hover:text-zinc-900 dark:hover:text-zinc-100">
          ← Transferências publicadas
        </Link>
      </p>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">Editar transferência</h1>
      <Suspense fallback={<p className="text-sm text-zinc-500">Carregando…</p>}>
        <Editor params={params} />
      </Suspense>
    </div>
  );
}
