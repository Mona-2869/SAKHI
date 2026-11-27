import { describe, expect, it } from "vitest";
import { clampQuantity } from "@/lib/cart-math";
describe("Cart quantities", () => {
  it("never exceeds stock", () => expect(clampQuantity(20, 3)).toBe(3));
  it("does not allow fractional units", () => expect(clampQuantity(2.8, 10)).toBe(2));
  it("rejects invalid quantities", () => expect(clampQuantity(NaN, 10)).toBe(0));
  it("does not add out-of-stock items", () => expect(clampQuantity(1, 0)).toBe(0));
});