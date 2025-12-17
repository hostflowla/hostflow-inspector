-- HOSTFLOW Inspector schema (Supabase / Postgres)

-- 1) Jobs table
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  unit_name text not null,
  address text,
  host_email text,
  scheduled_at timestamptz,
  status text not null default 'open' check (status in ('open','in_progress','finalized')),
  score integer,
  report_pdf_url text,
  template_json jsonb,
  finalized_at timestamptz,
  created_at timestamptz not null default now()
);

-- 2) Job items table (per checklist item)
create table if not exists public.job_items (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  section_id text not null,
  item_id text not null,
  label text not null,
  status text not null default 'na' check (status in ('pass','fail','na')),
  note text,
  photo_urls text[] not null default '{}',
  updated_at timestamptz not null default now(),
  unique(job_id, item_id)
);

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_job_items_updated_at on public.job_items;
create trigger trg_job_items_updated_at
before update on public.job_items
for each row execute function public.set_updated_at();

-- 3) Storage buckets:
--   job-photos  (public)
--   job-reports (public)
-- Create these in Supabase Storage UI.

-- 4) RLS (simple MVP)
alter table public.jobs enable row level security;
alter table public.job_items enable row level security;

-- For MVP: allow authenticated users full access
drop policy if exists "jobs_auth_all" on public.jobs;
create policy "jobs_auth_all" on public.jobs
for all to authenticated
using (true)
with check (true);

drop policy if exists "job_items_auth_all" on public.job_items;
create policy "job_items_auth_all" on public.job_items
for all to authenticated
using (true)
with check (true);

-- Storage policies: set buckets to public OR create policies for authenticated.
