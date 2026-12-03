# Agent notes

- Do not commit `.env`, Blizzard API secrets, or Supabase keys.
- Keep Blizzard and Supabase credentials server-side only. Supabase is accessed exclusively from server functions via `src/lib/supabase.server.ts` (cookie session, RLS as the signed-in user); never add a service-role key to client code.
- Database schema lives in `supabase/migrations/`. Migrations must be additive; create new files with `npx supabase migration new <name>`.
- Character lookups use Forever EU namespaces (`profile-forever-eu`, etc.) and `{firstname}-{lastname}` slugs.
