-- Add lead attribution & quantity fields to product_inquiries,
-- and create shipping_quotes table for landed-cost / freight quote leads.
-- Apply via `supabase db push` or the Supabase SQL Editor.

alter table public.product_inquiries
  add column if not exists quantity text,
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists referrer text;

create table if not exists public.shipping_quotes (
  id uuid primary key default gen_random_uuid(),
  origin_hub text not null check (origin_hub in ('dubai', 'china', 'uk')),
  shipping_method text not null check (shipping_method in ('air', 'sea')),
  weight_kg numeric,
  cbm numeric,
  estimated_cost_usd numeric,
  name text not null,
  email text not null,
  phone text not null,
  notes text,
  status text not null default 'new' check (status in ('new', 'quoted', 'closed')),
  utm_source text,
  utm_medium text,
  utm_campaign text,
  created_at timestamptz not null default now()
);

create index if not exists shipping_quotes_created_at_idx
  on public.shipping_quotes (created_at desc);

alter table public.shipping_quotes enable row level security;

grant insert on public.shipping_quotes to anon, authenticated;
grant select, update, delete on public.shipping_quotes to authenticated;

drop policy if exists "shipping_quotes_public_insert" on public.shipping_quotes;
create policy "shipping_quotes_public_insert" on public.shipping_quotes
  for insert with check (true);

drop policy if exists "shipping_quotes_admin_read" on public.shipping_quotes;
create policy "shipping_quotes_admin_read" on public.shipping_quotes
  for select using (
    public.is_admin() or public.has_permission('shipments', 'view')
  );

drop policy if exists "shipping_quotes_admin_update" on public.shipping_quotes;
create policy "shipping_quotes_admin_update" on public.shipping_quotes
  for update using (
    public.is_admin() or public.has_permission('shipments', 'edit')
  )
  with check (
    public.is_admin() or public.has_permission('shipments', 'edit')
  );

drop policy if exists "shipping_quotes_admin_delete" on public.shipping_quotes;
create policy "shipping_quotes_admin_delete" on public.shipping_quotes
  for delete using (
    public.is_admin() or public.has_permission('shipments', 'delete')
  );
