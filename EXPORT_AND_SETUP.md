# SAKHI – Local setup and data export

## Run locally
1. Install Node 20+ and Bun (or npm).
2. `bun install`
3. Create `.env` from `.env.example` with your backend URL and publishable key.
4. Apply database scripts in `drizzle/migrations/` in order (e.g. `psql "$DATABASE_URL" -f <file>`).
5. `bun run dev` → http://localhost:8080. Tests: `bunx vitest run`.

## First national admin
After registering, run in SQL: `insert into public.user_roles(user_id, role) values ('<your-user-id>', 'national_admin');`

## Exporting from Lovable Cloud (separate from this ZIP)
- **Database records:** open Backend → Database → each table → Export CSV (profiles, user_roles, shgs, shg_members, shg_records, products, services, service_requests, orders, order_items, reviews). Import into your own Postgres after running the migrations.
- **Storage files:** Backend → Storage → download the images bucket; re-upload to your storage with the same paths.
- **Server-side logic:** all lives in the migrations (database functions, triggers, row security) and in `src/` — no separate functions to export.
- **Secrets:** never included. Only the backend URL and publishable key are needed locally; create new keys in your own backend.
