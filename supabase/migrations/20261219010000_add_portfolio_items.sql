create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 2 and 160),
  category text not null check (char_length(category) between 2 and 80),
  location text not null default 'India' check (char_length(location) between 2 and 100),
  year text not null default '' check (char_length(year) <= 12),
  format text not null default 'Reel' check (format in ('Reel', 'Post')),
  image_url text not null check (char_length(image_url) between 1 and 2048),
  video_url text check (video_url is null or char_length(video_url) <= 2048),
  alt_text text not null default '' check (char_length(alt_text) <= 280),
  instagram_url text check (instagram_url is null or char_length(instagram_url) <= 2048),
  enquiry_category text not null default 'Brand partnership' check (char_length(enquiry_category) between 2 and 80),
  summary text not null default '' check (char_length(summary) <= 600),
  challenge text not null default '' check (char_length(challenge) <= 1500),
  execution text not null default '' check (char_length(execution) <= 1500),
  deliverables text[] not null default '{}',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists portfolio_items_published_order_idx
  on public.portfolio_items (is_published, sort_order asc, created_at desc);

alter table public.portfolio_items enable row level security;

revoke all on table public.portfolio_items from public, anon, authenticated;
grant select, insert, update, delete on table public.portfolio_items to service_role;
