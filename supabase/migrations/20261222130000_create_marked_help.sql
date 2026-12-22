create table marked_help (
  token uuid primary key,
  ticket_id text not null,
  photo_jpeg bytea not null,
  steps jsonb not null,
  created_at timestamptz not null default now()
);
