-- NearMe+: "I need someone now" requests and the providers who answered them.
create table if not exists sos_requests (
  id bigint generated always as identity primary key,
  customer_id bigint not null references users (id) on delete cascade,
  category text not null check (char_length(category) between 1 and 40),
  details text not null default '' check (char_length(details) <= 500),
  city text not null default '' check (char_length(city) <= 60),
  neighborhood text not null default '' check (char_length(neighborhood) <= 60),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);
create index if not exists sos_requests_customer_idx on sos_requests (customer_id);

create table if not exists sos_responses (
  id bigint generated always as identity primary key,
  request_id bigint not null references sos_requests (id) on delete cascade,
  provider_id bigint not null references users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (request_id, provider_id)
);
