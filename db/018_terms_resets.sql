-- NearMe+: terms acceptance and password reset requests (the team gives a temporary password, there is no email service).
alter table users add column if not exists terms_accepted_at timestamptz;

create table if not exists password_resets (
  id bigint generated always as identity primary key,
  user_id bigint not null references users (id) on delete cascade,
  created_at timestamptz not null default now(),
  handled_at timestamptz
);
create index if not exists password_resets_open_idx on password_resets (handled_at) where handled_at is null;
