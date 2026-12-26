-- NearMe+: failed sign-in attempts, used to slow down password guessing.
-- "key" is a SHA-256 hash (of the login and/or the network address), never the value itself.
create table if not exists login_attempts (
  id bigint generated always as identity primary key,
  key text not null,
  created_at timestamptz not null default now()
);
create index if not exists login_attempts_idx on login_attempts (key, created_at);
