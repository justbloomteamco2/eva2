create table if not exists public.site_settings (
  id text primary key check (id = 'default'),
  email text not null default '' check (char_length(email) <= 254),
  whatsapp text not null default '' check (char_length(whatsapp) <= 24),
  city text not null default '' check (char_length(city) <= 120),
  address text not null default '' check (char_length(address) <= 300),
  instagram text not null default '' check (instagram = '' or instagram ~ '^https://'),
  founder_instagram text not null default '' check (founder_instagram = '' or founder_instagram ~ '^https://'),
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;
revoke all on public.site_settings from public, anon, authenticated;
grant select, insert, update on public.site_settings to service_role;

insert into public.site_settings (id, instagram, founder_instagram)
values (
  'default',
  'https://www.instagram.com/bardapure_production_official/',
  'https://www.instagram.com/sagar_bardapure_official/'
)
on conflict (id) do nothing;

grant delete on public.community_reviews to service_role;
grant delete on public.review_replies to service_role;
