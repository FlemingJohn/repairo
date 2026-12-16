alter table service_tickets
  add column visit_slot text check (visit_slot in ('morning', 'afternoon', 'evening')),
  add column visit_note text,
  add column is_working boolean,
  add column feedback_comment text;
