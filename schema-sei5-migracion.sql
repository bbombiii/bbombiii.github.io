-- Migracion ADITIVA para SEI 5.0.12. No modifica ni borra nada existente.
begin;
create table if not exists public.sala_settings (key text primary key, value text, updated_at timestamptz not null default now());
create table if not exists public.jp_learning (user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade, payload jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
create table if not exists public.sport_sessions (id uuid primary key default gen_random_uuid(), day date not null default current_date, minutes integer, km numeric, note text, created_at timestamptz not null default now());
create table if not exists public.salud_push (id bigint generated always as identity primary key, fecha date, pasos integer, km numeric, kcal numeric, cinta_min numeric, cinta_km numeric, cinta_kcal numeric, ekcal numeric, created_at timestamptz not null default now());
create table if not exists public.food_items (id uuid primary key default gen_random_uuid(), name text not null, kind text, note text, kcal integer, grams integer, fav boolean not null default false, mine boolean not null default true, created_at timestamptz not null default now());
create table if not exists public.push_subscriptions (endpoint text primary key, p256dh text, auth text, user_agent text, created_at timestamptz not null default now());
do $$ declare t text; begin
  foreach t in array array['sala_settings','jp_learning','sport_sessions','salud_push','food_items','push_subscriptions'] loop
    execute format('alter table public.%I enable row level security', t);
    if not exists (select 1 from pg_policies where schemaname='public' and tablename=t and policyname='solo samuel') then
      execute format($p$create policy "solo samuel" on public.%I for all using ((auth.jwt() ->> 'email') = any (array['samuelvillamancueto18@gmail.com','samuelvillamancueto@gmail.com'])) with check ((auth.jwt() ->> 'email') = any (array['samuelvillamancueto18@gmail.com','samuelvillamancueto@gmail.com']))$p$, t);
    end if;
  end loop;
end $$;
commit;
