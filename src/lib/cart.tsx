import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { clampQuantity, addToCart, type CartItem } from "./cart-math";

type Ctx = { items: CartItem[]; add: (i: CartItem) => void; setQty: (id: string, q: number) => void; remove: (id: string) => void; clear: () => void };
const CartCtx = createContext<Ctx | null>(null);
const KEY = "sakhi-cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => { try { setItems(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch { /* ignore */ } }, []);
  const save = (next: CartItem[]) => { setItems(next); localStorage.setItem(KEY, JSON.stringify(next)); };
  return (
    <CartCtx.Provider value={{
      items,
      add: (i) => save(addToCart(items, i)),
      setQty: (id, q) => save(items.map((i) => i.product_id === id ? { ...i, quantity: clampQuantity(q, i.stock) || i.quantity } : i)),
      remove: (id) => save(items.filter((i) => i.product_id !== id)),
      clear: () => save([]),
    }}>{children}</CartCtx.Provider>
  );
}
export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
