import type { Metadata } from "next";
import { DivisionPage } from "@/components/DivisionPage";

export const metadata: Metadata = { title: "Série A" };

export default function Page() {
  return <DivisionPage division="A" />;
}
