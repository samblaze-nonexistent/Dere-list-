-- Run this in the Supabase SQL Editor.
-- This starter allows public reading and public submissions.
-- Public submissions are intentionally append-only: do not enable public UPDATE/DELETE
-- unless you add authenticated ownership checks and moderation.

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  username text not null check (char_length(username) between 1 and 32),
  dere_id text not null check (dere_id in (
    'tsundere','yandere','kuudere','dandere','deredere','bakadere','himedere',
    'kamidere','mayadere','hajidere','sadodere','undere','gurodere','ojoudere',
    'gandere','tsuntere','kurodere','shittodere','tsunshun','shundere','utsudere',
    'deretsun','butsudere','amadere','darudere','hinedere','goudere','usodere',
    'dorodere','menhera'
  )),
  avatar_url text not null default '',
  created_at timestamptz not null default now()
);

alter table public.members enable row level security;

drop policy if exists "Anyone can view members" on public.members;
create policy "Anyone can view members"
on public.members for select
to anon, authenticated
using (true);

drop policy if exists "Anyone can add members" on public.members;
create policy "Anyone can add members"
on public.members for insert
to anon, authenticated
with check (
  char_length(username) between 1 and 32
  and char_length(avatar_url) <= 2048
);

-- Public image bucket for member profile pictures. Limit file size to 3 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('member-avatars', 'member-avatars', true, 3145728, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;

drop policy if exists "Public can upload member avatars" on storage.objects;
create policy "Public can upload member avatars"
on storage.objects for insert
to anon, authenticated
with check (bucket_id = 'member-avatars');

drop policy if exists "Public can view member avatars" on storage.objects;
create policy "Public can view member avatars"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'member-avatars');
