-- NearMe+: video calls (WebRTC signaling goes through the database).
create table if not exists calls (
  id bigint generated always as identity primary key,
  caller_id bigint not null references users (id) on delete cascade,
  callee_id bigint not null references users (id) on delete cascade,
  status text not null default 'ringing' check (status in ('ringing', 'active', 'ended', 'declined', 'missed')),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  ended_at timestamptz
);
create index if not exists calls_callee_idx on calls (callee_id, status);
create table if not exists call_signals (
  id bigint generated always as identity primary key,
  call_id bigint not null references calls (id) on delete cascade,
  from_id bigint not null references users (id) on delete cascade,
  kind text not null check (kind in ('offer', 'answer', 'ice')),
  payload text not null check (char_length(payload) <= 20000),
  created_at timestamptz not null default now()
);
create index if not exists call_signals_idx on call_signals (call_id, id);
