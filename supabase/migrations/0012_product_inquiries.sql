-- Product inquiries submitted from individual product pages.
-- Apply to your Supabase project via `supabase db push` or the SQL Editor.

create table if not exists public.product_inquiries (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete set null,
  product_name text,
  name text not null,
  email text not null,
  phone text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists product_inquiries_created_at_idx
  on public.product_inquiries (created_at desc);

create index if not exists product_inquiries_product_id_idx
  on public.product_inquiries (product_id);

alter table public.product_inquiries enable row level security;

grant insert on public.product_inquiries to anon, authenticated;
grant select, update, delete on public.product_inquiries to authenticated;

drop policy if exists "product_inquiries_public_insert" on public.product_inquiries;
create policy "product_inquiries_public_insert" on public.product_inquiries
  for insert with check (true);

drop policy if exists "product_inquiries_admin_read" on public.product_inquiries;
create policy "product_inquiries_admin_read" on public.product_inquiries
  for select using (
    public.is_admin() or public.has_permission('products', 'view')
  );

drop policy if exists "product_inquiries_admin_update" on public.product_inquiries;
create policy "product_inquiries_admin_update" on public.product_inquiries
  for update using (
    public.is_admin() or public.has_permission('products', 'edit')
  )
  with check (
    public.is_admin() or public.has_permission('products', 'edit')
  );

drop policy if exists "product_inquiries_admin_delete" on public.product_inquiries;
create policy "product_inquiries_admin_delete" on public.product_inquiries
  for delete using (
    public.is_admin() or public.has_permission('products', 'delete')
  );
