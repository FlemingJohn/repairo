alter table service_tickets add column repair_steps jsonb not null default '[]'::jsonb;

alter table marked_help add column appliance_type text not null default 'air_conditioner';
alter table marked_help alter column appliance_type drop default;
alter table marked_help add column marked_at timestamptz;
