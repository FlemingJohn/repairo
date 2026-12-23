create table help_links (
  code text primary key,
  target_url text not null,
  created_at timestamptz not null default now()
);

alter table help_links enable row level security;
