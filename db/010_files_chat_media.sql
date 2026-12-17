-- NearMe+: files stored in the database (photos, documents, voice), chat attachments, presence.
create table if not exists files (
  id bigint generated always as identity primary key,
  owner_id bigint not null references users (id) on delete cascade,
  mime text not null,
  name text not null check (char_length(name) <= 120),
  size int not null,
  data bytea not null,
  created_at timestamptz not null default now()
);
alter table users add column if not exists avatar_file_id bigint references files (id) on delete set null;
alter table users add column if not exists last_seen_at timestamptz;
alter table users add column if not exists typing_to bigint;
alter table users add column if not exists typing_at timestamptz;
alter table messages add column if not exists file_id bigint references files (id) on delete set null;
alter table messages add column if not exists kind text not null default 'text';
alter table messages drop constraint if exists messages_body_check;
alter table messages add constraint messages_body_check check (char_length(body) between 0 and 1000);
create table if not exists provider_media (
  id bigint generated always as identity primary key,
  provider_id bigint not null references users (id) on delete cascade,
  file_id bigint not null references files (id) on delete cascade,
  kind text not null check (kind in ('gallery', 'resume', 'certificate', 'portfolio')),
  title text not null default '' check (char_length(title) <= 80),
  created_at timestamptz not null default now()
);
create index if not exists provider_media_idx on provider_media (provider_id, kind);
