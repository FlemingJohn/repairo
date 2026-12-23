create table issue_diagnoses (
  id bigint generated always as identity primary key,
  customer_phone text not null,
  appliance_type text not null,
  status text not null check (status in ('thinking', 'done', 'failed')),
  result jsonb,
  error_message text,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);

create index issue_diagnoses_customer_recent on issue_diagnoses (customer_phone, appliance_type, created_at desc);

alter table issue_diagnoses enable row level security;
