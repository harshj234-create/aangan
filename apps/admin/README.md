# Aangan operations desk

Next.js admin console (1440px, Courtyard tokens). Uses the same **Mumbai Supabase** project as the Expo app. Writes go through Next.js route handlers that require `profiles.is_admin`. Bank penny-drop is never simulated.

## Run locally

```bash
cd apps/admin
cp .env.example .env.local   # add NEXT_PUBLIC_SUPABASE_URL + ANON_KEY when ready
npm run dev
```

Open **http://localhost:3100**

- Without Supabase env (development only): password `demo-admin`
- With Supabase: sign in with an account whose `profiles.is_admin` is true

Then run `supabase/migrations/003_admin_desk.sql` on the Mumbai project.

## Scripts

- `npm run dev` — port 3100
- `npm run typecheck`
- `npm run build`
- `npm run start` — production on 3100
