create table spare_parts (
  id bigint generated always as identity primary key,
  appliance_type text not null,
  part_key text not null,
  part_name text not null,
  part_price_rupees integer,
  visit_charge_rupees integer,
  unique (appliance_type, part_key)
);

create table technicians (
  id bigint generated always as identity primary key,
  name text not null,
  phone text not null unique,
  service_area text not null,
  appliance_types text[] not null,
  is_active boolean not null default true
);

create table service_tickets (
  ticket_id text primary key,
  customer_phone text not null,
  appliance_type text not null,
  model text not null,
  error_code text not null,
  error_code_meaning text not null,
  problem_description text not null,
  warranty_status text,
  likely_part text,
  repair_action text not null,
  ticket_status text not null,
  technician_id bigint references technicians (id),
  part_used text,
  rating integer,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index service_tickets_customer_fault_index
  on service_tickets (customer_phone, appliance_type, error_code, created_at);

create table agent_traces (
  id bigint generated always as identity primary key,
  ticket_id text not null,
  agent_name text not null,
  tool_name text not null,
  step text not null,
  input jsonb not null,
  output jsonb,
  status text not null,
  error_message text,
  duration_ms integer not null,
  created_at timestamptz not null default now()
);

create index agent_traces_ticket_index on agent_traces (ticket_id, created_at);

alter table spare_parts enable row level security;
alter table technicians enable row level security;
alter table service_tickets enable row level security;
alter table agent_traces enable row level security;
