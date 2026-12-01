-- NMB : table des sauvegardes (une ligne par joueur).
-- À coller dans Supabase → SQL Editor → Run.
create table if not exists public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.saves enable row level security;

-- Chacun ne peut lire, créer, modifier et supprimer que SA sauvegarde.
create policy "lire sa sauvegarde" on public.saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "créer sa sauvegarde" on public.saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "modifier sa sauvegarde" on public.saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "supprimer sa sauvegarde" on public.saves for delete to authenticated using ((select auth.uid()) = user_id);
