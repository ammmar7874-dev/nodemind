-- NodeMind seed — demo user + the three seeded sheets (node/edge detail lives in src/lib/seed.ts)
insert into users (id, email, display_name)
values ('00000000-0000-4000-8000-000000000001', 'demo@nodemind.app', 'Demo Drafter')
on conflict (email) do nothing;

insert into flows (owner_id, name, description, sample_input) values
  ('00000000-0000-4000-8000-000000000001', 'Support ticket triage',
   'Reads a ticket, pulls the matching policy, classifies urgency, drafts the reply.',
   'Subject: Drill arrived cracked, need it Friday'),
  ('00000000-0000-4000-8000-000000000001', 'Research brief generator',
   'Searches the demo web index, writes a sourced brief, checks reading time.',
   'solid-state batteries pilot production cost and timeline'),
  ('00000000-0000-4000-8000-000000000001', 'Invoice data extractor',
   'Pulls structured fields from a messy invoice and cross-checks the 17% GST.',
   'TAX INVOICE — Crescent Print & Pack, Lahore')
on conflict do nothing;

insert into corpus_docs (corpus, title, body, source) values
  ('halden-policies', 'Returns window — 45 days, no questions',
   'Customers may return any unused item within 45 days of delivery for a full refund.', 'halden-policies/returns'),
  ('halden-policies', 'Damaged or defective on arrival',
   'We ship a replacement the same business day and email a prepaid return label.', 'halden-policies/damage'),
  ('halden-policies', 'Escalation — when to page a human lead',
   'Page the duty lead for safety hazards, legal threats or regulator mentions.', 'halden-policies/escalation')
on conflict do nothing;
