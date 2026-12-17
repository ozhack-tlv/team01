-- NearMe+: users, login sessions and onboarding survey answers.
-- Applied by: npm run db

create table if not exists users (
  id bigint generated always as identity primary key,
  first_name text not null check (char_length(first_name) between 1 and 40),
  last_name text not null check (char_length(last_name) between 1 and 40),
  username text not null check (char_length(username) between 3 and 20),
  email text not null check (char_length(email) between 5 and 120),
  password_hash text not null,
  role text not null check (role in ('customer', 'provider')),
  created_at timestamptz not null default now()
);

create unique index if not exists users_username_key on users (lower(username));
create unique index if not exists users_email_key on users (lower(email));

-- Only a SHA-256 hash of the session token is stored (the real token lives in the cookie).
create table if not exists sessions (
  token_hash text primary key,
  user_id bigint not null references users (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_idx on sessions (user_id);

create table if not exists profiles (
  user_id bigint primary key references users (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  completed_at timestamptz not null default now()
);
