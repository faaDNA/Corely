-- Corely schema — skema penuh: tabel, trigger, index, RLS, purge cron.
-- Semua perintah idempotent (if not exists / drop if exists) — aman dijalankan berulang.
-- Tabel diubah kelak? Edit blok terkait, jalankan ulang. (ponytail: kalau DB sudah ada data produksi, tambahkan file migration terpisah alih-alih edit in-place.)

-- Extensions
create extension if not exists "pgcrypto";

-- Enums
do $$ begin
  create type task_status as enum ('TODO', 'COMPLETED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type task_priority as enum ('LOW', 'MEDIUM', 'HIGH');
exception when duplicate_object then null; end $$;

do $$ begin
  create type task_date_mode as enum ('deadline', 'schedule');
exception when duplicate_object then null; end $$;

-- updated_at helper
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- profiles (1:1 auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  nickname text not null,
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  on_hold boolean not null default false,
  archived boolean not null default false,
  deadline date,
  technologies text[],
  repo_url text,
  deploy_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  status task_status not null default 'TODO',
  priority task_priority not null default 'MEDIUM',
  due_date date,
  due_time time,
  date_mode task_date_mode not null default 'deadline',
  project_id uuid references public.projects(id) on delete set null,
  tags text[],
  completed_at date,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- due_inherited: tanggal tugas ikut deadline proyek (berubah otomatis saat deadline proyek diubah).
-- false = tanggal diset user sendiri, tidak disentuh. Kolom + isi awal hanya sekali (saat kolom belum ada):
-- tugas TODO proyek ber-deadline yang belum bertanggal / tanggalnya sama dengan deadline → ikut proyek.
do $inh$ begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'tasks' and column_name = 'due_inherited') then
    alter table public.tasks add column due_inherited boolean not null default false;
    update public.tasks t
       set due_inherited = true,
           due_date = p.deadline,
           date_mode = case when t.due_date is null then 'deadline'::task_date_mode else t.date_mode end
      from public.projects p
     where t.project_id = p.id and p.deadline is not null
       and t.status = 'TODO' and t.deleted_at is null
       and (t.due_date is null or t.due_date = p.deadline);
  end if;
end $inh$;

-- Deadline proyek berubah → tugas TODO yang tanggalnya ikut proyek ikut berubah. Tugas selesai = riwayat, tak disentuh.
create or replace function public.sync_inherited_task_due()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.deadline is distinct from old.deadline then
    update public.tasks
       set due_date = new.deadline
     where project_id = new.id and due_inherited
       and status = 'TODO' and deleted_at is null;
  end if;
  return new;
end $$;
drop trigger if exists projects_sync_task_due on public.projects;
create trigger projects_sync_task_due
  after update of deadline on public.projects
  for each row execute function public.sync_inherited_task_due();

-- notes
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  content text not null default '',
  category text not null,
  tags text[],
  pinned boolean not null default false,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- bookmarks
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  url text not null,
  description text,
  category text not null,
  tags text[],
  favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- habits
create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  frequency text not null default 'daily',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- habit_logs (streak dihitung dari sini)
create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  logged_date date not null default current_date,
  created_at timestamptz not null default now(),
  unique (habit_id, logged_date)
);

-- push_subscriptions (Web Push — 1 baris per perangkat)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['profiles','projects','tasks','notes','bookmarks','habits'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- index
create index if not exists tasks_user_active_idx on public.tasks (user_id, deleted_at);
create index if not exists tasks_project_idx on public.tasks (project_id);
-- Cron pengingat tiap menit hanya mencari TODO aktif: index parsial lebih kecil & cepat.
drop index if exists public.tasks_due_idx;
create index if not exists tasks_due_todo_idx on public.tasks (due_date) where status = 'TODO' and deleted_at is null;
-- tasks_completed_idx tidak dipakai filter mana pun (completed_at hanya di-select) → beban tulis saja.
drop index if exists public.tasks_completed_idx;
create index if not exists projects_user_idx on public.projects (user_id);
create index if not exists notes_user_idx on public.notes (user_id);
create index if not exists bookmarks_user_idx on public.bookmarks (user_id);
create index if not exists habits_user_idx on public.habits (user_id);
-- habit_logs_habit_idx redundan: unique (habit_id, logged_date) sudah jadi index dengan habit_id di depan.
drop index if exists public.habit_logs_habit_idx;

create index if not exists push_subs_user_idx on public.push_subscriptions (user_id);

-- auto-profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, nickname, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', 'User'),
    coalesce(new.raw_user_meta_data->>'nickname', 'User'),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.push_subscriptions enable row level security;

-- RLS: satu pola untuk semua tabel
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.notes enable row level security;
alter table public.bookmarks enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;

-- (select auth.uid()) bukan auth.uid(): dievaluasi sekali per query (initPlan), bukan per baris.
-- Lint Supabase "auth_rls_initplan".
drop policy if exists "own push subs" on public.push_subscriptions;
create policy "own push subs" on public.push_subscriptions for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own profiles" on public.profiles;
create policy "own profiles" on public.profiles for all using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "own projects" on public.projects;
create policy "own projects" on public.projects for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- with check juga memastikan project_id milik user sendiri (FK saja tidak cek pemilik).
drop policy if exists "own tasks" on public.tasks;
create policy "own tasks" on public.tasks for all using ((select auth.uid()) = user_id) with check (
  (select auth.uid()) = user_id
  and (project_id is null or exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid())))
);

drop policy if exists "own notes" on public.notes;
create policy "own notes" on public.notes for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own bookmarks" on public.bookmarks;
create policy "own bookmarks" on public.bookmarks for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "own habits" on public.habits;
create policy "own habits" on public.habits for all using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- with check juga memastikan habit_id milik user sendiri: tanpa ini log palsu atas habit
-- orang lain bisa memblokir centang korban (unique habit_id+logged_date).
drop policy if exists "own habit logs" on public.habit_logs;
create policy "own habit logs" on public.habit_logs for all using ((select auth.uid()) = user_id) with check (
  (select auth.uid()) = user_id
  and exists (select 1 from public.habits h where h.id = habit_id and h.user_id = (select auth.uid()))
);

-- Purge sampah task setiap tanggal 1, 00:30 UTC (07:30 WIB) — floor = awal bulan WIB (now - 4 bulan)
-- (5 bulan termasuk bulan ini, ikut window Analitik — sama dengan retentionFloor() di apps/web/lib/task-retention.ts).
-- pg_cron wajib di-enable dulu di Dashboard Supabase; kalau belum, blok ini dilewati tanpa menggagalkan file.
do $cron$ begin
  create extension if not exists pg_cron;
  perform cron.unschedule('purge-deleted-tasks-5m');
exception when others then
  raise notice 'pg_cron unschedule lewati: %', sqlerrm;
end $cron$;

do $cron$ begin
  perform cron.schedule(
    'purge-deleted-tasks-5m',
    '30 0 1 * *',
    $job$ delete from public.tasks
       where deleted_at is not null
         and deleted_at < (date_trunc('month', (now() at time zone 'Asia/Jakarta') - interval '4 months')
                           at time zone 'Asia/Jakarta'); $job$
  );
exception when others then
  raise notice 'cron schedule lewati — aktifkan pg_cron di Dashboard: %', sqlerrm;
end $cron$;

-- Penanda pengingat push sudah terkirim (dedupe per tugas/jenis/tanggal).
-- Service-role only: RLS aktif tanpa policy → user biasa tidak bisa baca/tulis.
create table if not exists public.reminder_sent (
  task_id uuid not null references public.tasks(id) on delete cascade,
  kind text not null check (kind in ('H', 'H1')),
  due_date date not null,
  primary key (task_id, kind, due_date)
);
alter table public.reminder_sent enable row level security;

-- Pengingat tenggat/jadwal (H & H-1) — pg_cron + pg_net memanggil endpoint Next.js.
-- Dipakai Hobby Vercel (cron Vercel maks 1x/hari). Interval tiap menit.
-- URL & secret disimpan di tabel config (GUC butuh superuser yang tidak dimiliki
-- role SQL Editor Supabase). Isi config SETELAH file ini dijalankan:
--   insert into public.cron_config(key, value) values
--     ('url', 'https://APP-KAMU.vercel.app'),
--     ('secret', 'SAMA DENGAN CRON_SECRET DI VERCEL')
--   on conflict (key) do update set value = excluded.value;
-- lalu jalankan file ini lagi sekali agar jadwal benar-benar terdaftar.
create table if not exists public.cron_config (
  key text primary key,
  value text not null
);
alter table public.cron_config enable row level security;
-- RLS tanpa policy: user app tidak bisa baca; owner SQL Editor & pg_cron tetap bisa.

do $cron$ begin
  perform cron.unschedule('corely-reminders');
exception when others then
  raise notice 'unschedule corely-reminders lewati: %', sqlerrm;
end $cron$;

do $cron$ begin
  if (select count(*) from public.cron_config where key in ('url', 'secret')) < 2 then
    raise notice 'Pengingat BELUM dijadwalkan — isi dulu public.cron_config (lihat komentar di atas), lalu jalankan file ini lagi';
    return;
  end if;
  create extension if not exists pg_net;
  perform cron.schedule(
    'corely-reminders',
    '* * * * *',
    $job$ select net.http_post(
        url := (select value from public.cron_config where key = 'url') || '/api/cron/reminders',
        headers := jsonb_build_object('Authorization',
          'Bearer ' || (select value from public.cron_config where key = 'secret')),
        body := '{}'::jsonb
      );
    $job$
  );
exception when others then
  raise notice 'pg_cron/pg_net lewati — aktifkan di Dashboard: %', sqlerrm;
end $cron$;