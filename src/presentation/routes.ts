import type { Division } from "@/modules/clubs/domain/club";

export const DIVISION_PATHS: Record<Division, string> = {
  A: "/serie-a",
  B: "/serie-b",
};

export const clubPath = (slug: string) => `/clubes/${slug}`;
