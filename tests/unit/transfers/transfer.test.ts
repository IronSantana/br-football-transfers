import { describe, expect, it } from "vitest";
import { isMeaningfulTransfer } from "@/modules/transfers/domain/transfer";

const side = (externalId: number | null) => ({ externalId, name: null, logoUrl: null });

describe("isMeaningfulTransfer", () => {
  it("accepts a move between two clubs or from/to an unknown club", () => {
    expect(isMeaningfulTransfer({ from: side(1), to: side(2) })).toBe(true);
    expect(isMeaningfulTransfer({ from: side(null), to: side(2) })).toBe(true);
  });

  it("rejects a move with no known side or within the same club", () => {
    expect(isMeaningfulTransfer({ from: side(null), to: side(null) })).toBe(false);
    expect(isMeaningfulTransfer({ from: side(3), to: side(3) })).toBe(false);
  });
});
