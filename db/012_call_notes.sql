-- NearMe+: what was said in a call (live captions), used for an automatic summary.
alter table calls add column if not exists transcript text not null default '';
