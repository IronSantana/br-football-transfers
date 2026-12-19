"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/main/admin";
import { getUseCases } from "@/main/web";
import { CLUBS } from "@/modules/clubs/domain/season-clubs";
import { CandidateReviewError } from "@/modules/curation/domain/transfer-candidate";
import type { ActionState } from "@/presentation/admin/action-state";
import { readConfirmationForm, readSourceUrl } from "@/presentation/admin/confirmation-form";

async function run(task: () => Promise<void>): Promise<ActionState> {
  await requireAdmin();
  try {
    await task();
  } catch (err) {
    if (err instanceof CandidateReviewError) return { error: err.message };
    console.error(err);
    return { error: "Não foi possível salvar. Tente de novo." };
  }
  revalidatePath("/admin");
  return { error: null };
}

const candidateId = (form: FormData) => Number(form.get("candidateId"));

export async function confirmCandidateAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run(() => getUseCases().confirmCandidate.execute(candidateId(form), readConfirmationForm(form, CLUBS)));
}

export async function rejectCandidateAction(_: ActionState, form: FormData): Promise<ActionState> {
  return run(() => getUseCases().rejectCandidate.execute(candidateId(form)));
}

export async function addManualTransferAction(_: ActionState, form: FormData): Promise<ActionState> {
  const clubSlug = String(form.get("clubSlug") ?? "");
  if (!CLUBS.some((c) => c.slug === clubSlug)) return { error: "Escolha o clube que anunciou." };
  return run(() =>
    getUseCases().addManualTransfer.execute({
      clubSlug,
      sourceUrl: readSourceUrl(form),
      details: readConfirmationForm(form, CLUBS),
    }),
  );
}
