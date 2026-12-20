-- NearMe+: job board. Businesses (providers with kind = business) post jobs, teens apply.
create table if not exists jobs (
  id bigint generated always as identity primary key,
  business_id bigint not null references users (id) on delete cascade,
  title text not null check (char_length(title) between 2 and 80),
  description text not null default '' check (char_length(description) <= 1000),
  min_age int not null check (min_age between 12 and 99),
  hourly_pay int not null check (hourly_pay between 0 and 500),
  days text not null default '' check (char_length(days) <= 120),
  hours text not null default '' check (char_length(hours) <= 60),
  openings int not null default 1 check (openings between 1 and 50),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);
create index if not exists jobs_business_idx on jobs (business_id, status);
create table if not exists job_applications (
  id bigint generated always as identity primary key,
  job_id bigint not null references jobs (id) on delete cascade,
  applicant_id bigint not null references users (id) on delete cascade,
  message text not null default '' check (char_length(message) <= 500),
  status text not null default 'new' check (status in ('new', 'invited', 'hired', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, applicant_id)
);
create index if not exists job_applications_applicant_idx on job_applications (applicant_id);
create table if not exists job_reports (
  id bigint generated always as identity primary key,
  job_id bigint not null references jobs (id) on delete cascade,
  reporter_id bigint not null references users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (job_id, reporter_id)
);
