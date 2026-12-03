create schema club_app;
revoke all on schema club_app from public, anon, authenticated;

create table club_app.records (
  sequence bigint generated always as identity unique,
  kind text not null check (length(kind) > 0),
  id text not null check (length(id) > 0),
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (kind, id)
);
create table club_app.imports (
  run_id uuid primary key references club_private.import_runs(id),
  imported_at timestamptz not null default now(),
  counts jsonb not null
);
create index app_records_kind_sequence on club_app.records(kind, sequence);
create index app_records_kind_updated on club_app.records(kind, updated_at desc);
alter table club_app.records enable row level security;
alter table club_app.imports enable row level security;
revoke all on all tables in schema club_app from public, anon, authenticated;
revoke all on all sequences in schema club_app from public, anon, authenticated;
