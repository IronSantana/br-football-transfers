import type { Metadata } from "next";
import { DivisionPage } from "@/components/DivisionPage";

export const metadata: Metadata = { title: "Série B" };

export default function Page() {
  return <DivisionPage division="B" />;
}
