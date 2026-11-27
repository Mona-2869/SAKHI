export type CartItem = { product_id: string; name: string; price: number; quantity: number; seller_id: string; stock: number; image_url?: string | null };

export function cartTotal(items: CartItem[]) {
  return items.reduce((s, i) => s + i.price * i.quantity, 0);
}
/** Checkout creates one order per seller, so the cart is shown grouped the same way. */
export function groupBySeller(items: CartItem[]) {
  const map = new Map<string, CartItem[]>();
  for (const i of items) map.set(i.seller_id, [...(map.get(i.seller_id) ?? []), i]);
  return [...map.entries()].map(([seller_id, list]) => ({ seller_id, items: list, subtotal: cartTotal(list) }));
}
export function clampQuantity(quantity: number, stock: number) {
  if (!Number.isFinite(quantity) || !Number.isFinite(stock) || stock < 1) return 0;
  return Math.max(1, Math.min(Math.floor(quantity), Math.floor(stock)));
}
export function addToCart(items: CartItem[], item: CartItem): CartItem[] {
  if (clampQuantity(item.quantity, item.stock) === 0) return items;
  const existing = items.find((i) => i.product_id === item.product_id);
  if (!existing) return [...items, { ...item, quantity: clampQuantity(item.quantity, item.stock) }];
  return items.map((i) => i.product_id === item.product_id ? { ...i, quantity: clampQuantity(i.quantity + item.quantity, item.stock) } : i);
}
