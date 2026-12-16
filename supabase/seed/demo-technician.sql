insert into technicians (name, phone, service_area, appliance_types, is_active)
values (
  'Karthik (demo technician)',
  '+910000000101',
  'Chennai',
  array['air_conditioner', 'refrigerator', 'washing_machine', 'television', 'inverter'],
  true
)
on conflict (phone) do nothing;
