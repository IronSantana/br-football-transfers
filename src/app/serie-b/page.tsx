import type { Metadata } from "next";
import { SEASON } from "@/modules/clubs/domain/season-clubs";
import { DivisionPage } from "@/presentation/components/DivisionPage";

export const metadata: Metadata = { title: "Série B" };

export default function Page() {
  return <DivisionPage division="B" season={SEASON} />;
}
