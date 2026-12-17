-- NearMe+: gender, chosen at sign-up (used for Hebrew wording and the promo video voice).
alter table users add column if not exists gender text check (gender in ('male', 'female'));
