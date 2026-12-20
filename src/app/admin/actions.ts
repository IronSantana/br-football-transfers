"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/main/admin";
import { getUseCases } from "@/main/web";
import { CLUBS } from "@/modules/clubs/domain/season-clubs";
import { CandidateReviewError } from "@/modules/curation/domain/transfer-candidate";
import { TransferEditError } from "@/modules/transfers/domain/transfer-edit";
import { TransferNotFoundError } from "@/modules/transfers/application/use-cases/moderate-transfers";
import type { ActionState } from "@/presentation/admin/action-state";
import { readConfirmationForm, readSourceUrl } from "@/presentation/admin/confirmation-form";
import { readTransferEditForm } from "@/presentation/admin/transfer-edit-form";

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

async function setVisibility(form: FormData, hidden: boolean): Promise<void> {
  await requireAdmin();
  const id = String(form.get("transferId") ?? "");
  const useCases = getUseCases();
  try {
    await (hidden ? useCases.hideTransfer : useCases.restoreTransfer).execute(id);
  } catch (err) {
    // A move removed in another tab is already gone; the list refreshes either way.
    if (!(err instanceof TransferNotFoundError)) throw err;
  }
  revalidatePath("/admin/transfers");
}

export async function hideTransferAction(form: FormData): Promise<void> {
  await setVisibility(form, true);
}

export async function restoreTransferAction(form: FormData): Promise<void> {
  await setVisibility(form, false);
}

export async function editTransferAction(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    await getUseCases().editTransfer.execute(String(form.get("transferId") ?? ""), readTransferEditForm(form, CLUBS));
  } catch (err) {
    if (err instanceof TransferEditError) return { error: err.message };
    if (err instanceof TransferNotFoundError) return { error: "Esta transferência não existe mais." };
    console.error(err);
    return { error: "Não foi possível salvar. Tente de novo." };
  }
  revalidatePath("/admin/transfers");
  redirect("/admin/transfers");
}
