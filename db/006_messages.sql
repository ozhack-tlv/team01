-- NearMe+: chat messages between a customer and a provider.
create table if not exists messages (
  id bigint generated always as identity primary key,
  sender_id bigint not null references users (id) on delete cascade,
  receiver_id bigint not null references users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists messages_pair_idx on messages (sender_id, receiver_id, created_at);
create index if not exists messages_receiver_idx on messages (receiver_id, read_at);
