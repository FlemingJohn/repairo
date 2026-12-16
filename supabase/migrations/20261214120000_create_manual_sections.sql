create table manual_sections (
  id bigint generated always as identity primary key,
  appliance_type text not null,
  model_series text not null,
  topic text not null,
  content text not null,
  unique (appliance_type, model_series, topic)
);

alter table manual_sections enable row level security;
