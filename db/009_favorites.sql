create table if not exists favorites (
  user_id bigint not null references users (id) on delete cascade,
  provider_id bigint not null references users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, provider_id)
);
