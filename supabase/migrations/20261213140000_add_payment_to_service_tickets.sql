alter table service_tickets
  add column payment_link_id text,
  add column payment_link_url text,
  add column payment_status text,
  add column amount_paid_rupees integer;
