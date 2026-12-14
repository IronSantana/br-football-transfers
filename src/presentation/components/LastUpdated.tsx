import { connection } from "next/server";
import { getUseCases } from "@/main/web";
import { formatDateTime } from "../format";

export async function LastUpdated() {
  await connection();
  const at = await getUseCases().getLastUpdate.execute();
  if (!at) return <span>Aguardando a primeira coleta de dados</span>;
  return <span>Atualizado em {formatDateTime(at)}</span>;
}
