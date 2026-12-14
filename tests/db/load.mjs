import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
const A = new URL('../../supabase/', import.meta.url).pathname;
export async function boot() {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create schema storage; create schema extensions; create schema cron;
    create table auth.users (id uuid primary key, phone text, email text, raw_user_meta_data jsonb, created_at timestamptz default now());
    create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create or replace function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
    create or replace function auth.role() returns text language sql stable as $$ select current_user::text $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text, owner uuid);
    create or replace function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
    create or replace function cron.schedule(a text, b text, c text) returns bigint language sql as $$ select 1::bigint $$;
    create or replace function cron.unschedule(a text) returns boolean language sql as $$ select true $$;
  `);
  const files = ['schema.sql', ...fs.readdirSync(A + 'migrations').sort().map((f) => 'migrations/' + f)];
  for (const f of files) {
    try { await db.exec(fs.readFileSync(A + f, 'utf8').replace(/create extension[^;]*;/gi, '')); console.log('ok', f); }
    catch (e) { console.log('FAIL', f, e.message.slice(0, 300)); }
  }
  return db;
}
if (process.argv[2] === 'run') await boot();
