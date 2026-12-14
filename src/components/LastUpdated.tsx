import { getLastRun } from "@/lib/queries";
import { formatDateTime } from "@/lib/format";

export async function LastUpdated() {
  const run = await getLastRun();
  if (!run?.finished_at) return <span>Aguardando a primeira coleta de dados</span>;
  return <span>Atualizado em {formatDateTime(run.finished_at)}</span>;
}
