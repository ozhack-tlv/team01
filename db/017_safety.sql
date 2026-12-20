-- NearMe+: safety. Admins (the team), suspended accounts and reports about users.
alter table users add column if not exists is_admin boolean not null default false;
alter table users add column if not exists suspended boolean not null default false;

create table if not exists user_reports (
  id bigint generated always as identity primary key,
  reported_id bigint not null references users (id) on delete cascade,
  reporter_id bigint not null references users (id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 300),
  created_at timestamptz not null default now(),
  unique (reported_id, reporter_id)
);
