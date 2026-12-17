-- NearMe+: one promo video (animated ad) per provider.
create table if not exists provider_videos (
  user_id bigint primary key references users (id) on delete cascade,
  prompt text not null check (char_length(prompt) between 1 and 800),
  theme text not null default 'violet' check (char_length(theme) <= 20),
  script jsonb not null,
  updated_at timestamptz not null default now()
);
