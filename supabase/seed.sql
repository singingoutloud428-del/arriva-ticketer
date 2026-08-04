-- Run after schema.sql. Replace the UUID values with real Supabase Auth user IDs.
-- insert into public.profiles(id,full_name,employee_number,role,depot) values
-- ('AUTH-USER-UUID','Operations Admin','ADM001','admin','Head Office');

insert into public.fares(name,price_pence,payment_methods) values
('Adult single',350,array['cash','card']),
('Child single',175,array['cash','card']),
('Adult return',550,array['cash','card']),
('Day ticket',700,array['cash','card']),
('Concession',0,array['pass'])
on conflict do nothing;
