create table leo.customer_links(profile_id uuid not null references public.profiles(id),contact_id uuid not null references leo.contacts(id),linked_by uuid not null references public.profiles(id),created_at timestamptz not null default now(),primary key(profile_id,contact_id));
create table leo.support_messages(id uuid primary key default gen_random_uuid(),case_id uuid not null references leo.support_cases(id),actor_id uuid not null references public.profiles(id),body text not null check(length(body)between 1 and 2000),created_at timestamptz not null default now());
alter table leo.customer_links enable row level security;alter table leo.support_messages enable row level security;
create function public.leo_customer_workspace(p_actor uuid,p_action text default 'list',p_payload jsonb default '{}',p_key uuid default null)returns jsonb language plpgsql security definer set search_path=leo,public,pg_temp as $$
declare contact uuid; result uuid; e leo.enquiries; v_booking leo.bookings; v_event leo.event_projects;existing leo.command_keys;fingerprint text:=md5(p_action||p_payload::text);case_row leo.support_cases;
begin
 if not exists(select 1 from public.profiles where id=p_actor and role='customer')then raise exception 'Customer account required';end if;
 if p_action='list' then return jsonb_build_object(
 'bookings',coalesce((select jsonb_agg(to_jsonb(x))from(select b.id,b.seats,b.status,b.value_minor,b.currency,d.starts_at,p.title,v.scope,(select coalesce(sum(a.amount_minor),0)from leo.receipt_allocations a where a.booking_id=b.id)collected_minor from leo.bookings b join leo.customer_links l on l.contact_id=b.contact_id and l.profile_id=p_actor join leo.departures d on d.id=b.departure_id join leo.packages p on p.id=d.package_id join leo.quote_versions v on v.id=b.quote_version_id order by b.created_at desc limit 100)x),'[]'::jsonb),
 'events',coalesce((select jsonb_agg(to_jsonb(x))from(select ep.id,ep.title,ep.approved_scope scope,ep.guests,ep.status,ep.value_minor,ep.currency,(select coalesce(sum(a.amount_minor),0)from leo.receipt_allocations a where a.project_id=ep.id)collected_minor from leo.event_projects ep join leo.customer_links l on l.contact_id=ep.contact_id and l.profile_id=p_actor order by ep.created_at desc limit 100)x),'[]'::jsonb),
 'cases',coalesce((select jsonb_agg(to_jsonb(x))from(select s.*,(select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'body',m.body,'mine',m.actor_id=p_actor,'created_at',m.created_at)order by m.created_at,m.id),'[]'::jsonb)from leo.support_messages m where m.case_id=s.id)messages from leo.support_cases s join leo.customer_links l on l.contact_id=s.contact_id and l.profile_id=p_actor order by s.created_at desc limit 100)x),'[]'::jsonb));end if;
 if p_key is null then raise exception 'Retry key required';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text||p_key::text,0));
 select * into existing from leo.command_keys where actor_id=p_actor and key=p_key;
 if found then if existing.fingerprint<>fingerprint then raise exception 'Retry key already used';end if;return existing.result;end if;
 if p_action in('review','support.create') then
 if p_payload->>'kind'='tour' then select * into v_booking from leo.bookings where id=(p_payload->>'id')::uuid;contact:=v_booking.contact_id;
 elsif p_payload->>'kind'='event' then select * into v_event from leo.event_projects where id=(p_payload->>'id')::uuid;contact:=v_event.contact_id;
 else raise exception 'Invalid record type';end if;
 if contact is null or not exists(select 1 from leo.customer_links where profile_id=p_actor and contact_id=contact)then raise exception 'Booking not found';end if;
 if p_action='review' then
 if (v_booking.id is not null and not exists(select 1 from leo.departures where id=v_booking.departure_id and starts_at<now()))or(v_event.id is not null and v_event.status<>'completed')then raise exception 'Reviews open after your experience';end if;
 insert into leo.reviews(booking_id,project_id,display_name,rating,body)values(v_booking.id,v_event.id,p_payload->>'display_name',(p_payload->>'rating')::integer,p_payload->>'body')returning id into result;
 else
 select * into e from leo.enquiries where contact_id=contact order by created_at desc limit 1;
 if e.owner_id is null then raise exception 'Support routing unavailable';end if;
 insert into leo.support_cases(contact_id,owner_id,subject,priority)values(contact,e.owner_id,p_payload->>'subject',p_payload->>'priority')returning id into result;
 end if;
 elsif p_action='support.reply' then
 select * into case_row from leo.support_cases where id=(p_payload->>'id')::uuid for update;
 if case_row.id is null or not exists(select 1 from leo.customer_links where profile_id=p_actor and contact_id=case_row.contact_id)then raise exception 'Support case not found';end if;
 if case_row.status<>'open' then raise exception 'Case is resolved';end if;
 insert into leo.support_messages(case_id,actor_id,body)values(case_row.id,p_actor,p_payload->>'body')returning id into result;
 else raise exception 'Unknown customer action';end if;
 insert into leo.command_keys(actor_id,key,action,fingerprint,result)values(p_actor,p_key,p_action,fingerprint,jsonb_build_object('id',result));
 return jsonb_build_object('id',result);
end $$;
create function public.leo_people(p_actor uuid,p_action text default 'list',p_payload jsonb default '{}')returns jsonb language plpgsql security definer set search_path=leo,public,pg_temp as $$
declare target uuid;
begin
 if not leo.permitted(p_actor,array['owner']::public.app_role[])then raise exception 'Owner access required';end if;
 if p_action='list' then return jsonb_build_object('profiles',coalesce((select jsonb_agg(to_jsonb(x))from(select id,display_name,role from public.profiles order by display_name limit 200)x),'[]'::jsonb),'contacts',coalesce((select jsonb_agg(to_jsonb(x))from(select id,name,email from leo.contacts order by created_at desc limit 200)x),'[]'::jsonb),'links',coalesce((select jsonb_agg(to_jsonb(l))from leo.customer_links l),'[]'::jsonb));end if;
 target:=(p_payload->>'profile_id')::uuid;
 if p_action='link' then
 if not exists(select 1 from public.profiles where id=target and role='customer')then raise exception 'Choose a customer profile';end if;
 insert into leo.customer_links(profile_id,contact_id,linked_by)values(target,(p_payload->>'contact_id')::uuid,p_actor)on conflict do nothing;
 elsif p_action='unlink' then delete from leo.customer_links where profile_id=target and contact_id=(p_payload->>'contact_id')::uuid;
 else raise exception 'Unknown access action';end if;
 insert into leo.audit_events(actor_id,action,record_id)values(p_actor,'customer_access.'||p_action,target);
 return jsonb_build_object('saved',true);
end $$;
revoke all on function public.leo_customer_workspace(uuid,text,jsonb,uuid),public.leo_people(uuid,text,jsonb)from public,anon,authenticated;
grant execute on function public.leo_customer_workspace(uuid,text,jsonb,uuid),public.leo_people(uuid,text,jsonb)to service_role;
revoke all on all tables in schema leo from anon,authenticated;
grant all on all tables in schema leo to service_role;
create function public.leo_support(p_actor uuid,p_action text default 'list',p_payload jsonb default '{}',p_key uuid default null)returns jsonb language plpgsql security definer set search_path=leo,public,pg_temp as $$
declare v_case leo.support_cases; result uuid; prev leo.command_keys;fingerprint text:=md5(p_action||p_payload::text);
begin
 if not leo.permitted(p_actor,array['sales']::public.app_role[])then raise exception 'Support access required';end if;
 if p_action='list' then return jsonb_build_object('cases',coalesce((select jsonb_agg(to_jsonb(x))from(select s.*,c.name,(select coalesce(jsonb_agg(jsonb_build_object('id',m.id,'body',m.body,'actor',p.display_name,'created_at',m.created_at)order by m.created_at,m.id),'[]'::jsonb)from leo.support_messages m join public.profiles p on p.id=m.actor_id where m.case_id=s.id)messages from leo.support_cases s join leo.contacts c on c.id=s.contact_id where s.owner_id=p_actor or leo.permitted(p_actor,array['owner']::public.app_role[])order by s.created_at desc limit 100)x),'[]'::jsonb));end if;
 if p_key is null then raise exception 'Retry key required';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text||p_key::text,0));
 select * into prev from leo.command_keys where actor_id=p_actor and key=p_key;
 if found then if prev.fingerprint<>fingerprint then raise exception 'Retry key already used';end if;return prev.result;end if;
 select * into v_case from leo.support_cases where id=(p_payload->>'id')::uuid for update;
 if v_case.id is null or(v_case.owner_id<>p_actor and not leo.permitted(p_actor,array['owner']::public.app_role[]))then raise exception 'Case not found';end if;
 if p_action='reply' then
 if v_case.status<>'open' then raise exception 'Case resolved';end if;
 insert into leo.support_messages(case_id,actor_id,body)values(v_case.id,p_actor,p_payload->>'body')returning id into result;
 elsif p_action='resolve' then update leo.support_cases set status='resolved'where id=v_case.id;result:=v_case.id;
 elsif p_action='reopen' then update leo.support_cases set status='open'where id=v_case.id;result:=v_case.id;
 else raise exception 'Unknown support action';end if;
 insert into leo.audit_events(actor_id,action,record_id)values(p_actor,'support.'||p_action,v_case.id);
 insert into leo.command_keys(actor_id,key,action,fingerprint,result)values(p_actor,p_key,p_action,fingerprint,jsonb_build_object('id',result));
 return jsonb_build_object('id',result);
end $$;
revoke all on function public.leo_support(uuid,text,jsonb,uuid)from public,anon,authenticated;
grant execute on function public.leo_support(uuid,text,jsonb,uuid)to service_role;
