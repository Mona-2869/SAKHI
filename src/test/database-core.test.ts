// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const db = new PGlite();
const buyer = "00000000-0000-0000-0000-000000000001";
const seller = "00000000-0000-0000-0000-000000000002";
const coordinator = "00000000-0000-0000-0000-000000000003";
const product = "10000000-0000-0000-0000-000000000001";
async function identity(id: string) {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
}
async function checkout(items: unknown) {
  return db.query<{ ids: string[] }>("select public.place_order($1::jsonb,'Buyer','9000000000','Test address',null) ids", [JSON.stringify(items)]);
}
beforeAll(async () => {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create schema storage;
    create table auth.users(id uuid primary key,raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create table storage.objects(id uuid,name text,bucket_id text);
    create function storage.foldername(text) returns text[] language sql as $$ select string_to_array($1,'/') $$;
    grant usage on schema public,auth to anon,authenticated;
    grant execute on function auth.uid() to anon,authenticated;
  `);
  for (const file of readdirSync("drizzle/migrations").filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(`drizzle/migrations/${file}`, "utf8"));
  }
  await db.query("insert into auth.users(id,raw_user_meta_data) values($1,'{\"role\":\"buyer\"}'),($2,'{\"role\":\"member\"}'),($3,'{\"role\":\"national_admin\"}')", [buyer, seller, coordinator]);
  await db.query("insert into public.products(id,seller_id,name,category,price,stock) values($1,$2,'Test basket','Handicrafts',125.50,10)", [product, seller]);
}, 30000);
afterAll(() => db.close());

describe("Core database rules", () => {
  it("does not grant an administrative role from signup metadata", async () => {
    const result = await db.query<{ role: string }>("select role from public.user_roles where user_id=$1", [coordinator]);
    expect(result.rows[0]?.role).toBe("member");
  });
  it("creates a priced order atomically and deducts stock", async () => {
    await identity(buyer);
    const result = await checkout([{ product_id: product, quantity: 2 }]);
    expect(result.rows[0]?.ids).toHaveLength(1);
    const order = await db.query<{ total: string }>("select total from public.orders where id=$1", [result.rows[0]?.ids[0]]);
    expect(Number(order.rows[0]?.total)).toBe(251);
    const stock = await db.query<{ stock: number }>("select stock from public.products where id=$1", [product]);
    expect(stock.rows[0]?.stock).toBe(8);
  });
  it("rejects unavailable products instead of silently dropping them", async () => {
    await identity(buyer);
    await expect(checkout([{ product_id: "10000000-0000-0000-0000-000000000099", quantity: 1 }])).rejects.toThrow("Product no longer exists");
  });
  it("rejects duplicate items", async () => {
    await expect(checkout([{ product_id: product, quantity: 1 }, { product_id: product, quantity: 1 }])).rejects.toThrow("Duplicate cart items");
  });
  it("rejects a quantity exceeding available stock", async () => {
    await expect(checkout([{ product_id: product, quantity: 99 }])).rejects.toThrow("in stock");
  });
  it("rejects purchases of the caller's own product", async () => {
    await identity(seller);
    await expect(checkout([{ product_id: product, quantity: 1 }])).rejects.toThrow("own product");
  });
  it("prevents skipping order fulfilment steps", async () => {
    await identity(seller);
    await expect(db.exec("update public.orders set status='delivered'")).rejects.toThrow("Invalid order status transition");
  });
  it("allows buyers to cancel only placed orders and restores stock once", async () => {
    await identity(buyer);
    await db.exec("update public.orders set status='cancelled'");
    await db.exec("update public.orders set status='cancelled'");
    const stock = await db.query<{ stock: number }>("select stock from public.products where id=$1", [product]);
    expect(stock.rows[0]?.stock).toBe(10);
    await expect(db.exec("update public.orders set status='placed'")).rejects.toThrow("Buyers can only cancel placed orders");
  });
  it("does not grant public access to phone numbers or village addresses", async () => {
    const result = await db.query<{ phone: boolean; village: boolean; name: boolean }>("select has_column_privilege('anon','public.profiles','phone','SELECT') phone,has_column_privilege('authenticated','public.profiles','village','SELECT') village,has_column_privilege('anon','public.profiles','full_name','SELECT') name");
    expect(result.rows[0]).toEqual({ phone: false, village: false, name: true });
  });
  it("reads private profile fields only for the signed-in caller", async () => {
    await identity(buyer);
    const result = await db.query<{ id: string }>("select id from public.my_profile()");
    expect(result.rows.map((r) => r.id)).toEqual([buyer]);
  });
  it("prevents self-assignment of a coordinator during SHG registration", async () => {
    await expect(db.query("insert into public.shgs(name,state,district,created_by,coordinator_id) values('Test','Punjab','Ludhiana',$1,$1)", [seller])).rejects.toThrow("assigned by an administrator");
  });
  it("returns only assigned SHGs in coordinator management", async () => {
    await db.query("insert into public.shgs(name,state,district,created_by,status) values('Assigned','Punjab','Ludhiana',$1,'approved'),('Other','Punjab','Amritsar',$1,'approved')", [seller]);
    await db.query("insert into public.user_roles(user_id,role) values($1,'coordinator')", [coordinator]);
    await db.query("insert into public.user_roles(user_id,role) values($1,'national_admin')", [buyer]);
    await identity(buyer);
    await db.query("update public.shgs set coordinator_id=$1 where name='Assigned'", [coordinator]);
    await identity(coordinator);
    const result = await db.query<{ name: string }>("select name from public.managed_shgs()");
    expect(result.rows.map((r) => r.name)).toEqual(["Assigned"]);
  });
});