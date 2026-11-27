import { describe, expect, it } from "vitest";
import { addToCart, cartTotal, groupBySeller, type CartItem } from "@/lib/cart-math";

const item = (o: Partial<CartItem>): CartItem => ({ product_id: "p1", name: "Pickle", price: 100, quantity: 1, seller_id: "s1", stock: 3, ...o });

describe("cart", () => {
  it("never lets quantity exceed stock", () => {
    const c = addToCart(addToCart([], item({ quantity: 2 })), item({ quantity: 5 }));
    expect(c[0]?.quantity).toBe(3);
  });
  it("splits the cart into one group per seller", () => {
    const g = groupBySeller([item({}), item({ product_id: "p2", seller_id: "s2", price: 50, quantity: 2 })]);
    expect(g).toHaveLength(2);
    expect(g.find((x) => x.seller_id === "s2")?.subtotal).toBe(100);
  });
  it("totals price times quantity", () => {
    expect(cartTotal([item({ quantity: 2 }), item({ product_id: "p2", price: 30 })])).toBe(230);
  });
});
