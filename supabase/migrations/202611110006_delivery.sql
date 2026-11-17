create extension if not exists btree_gist;
alter table leo.project_tasks add column departure_id uuid references leo.departures(id);
alter table leo.project_tasks alter column project_id drop not null;
alter table leo.project_tasks add check(num_nonnulls(project_id,departure_id)=1);
create table leo.staff_assignments(id uuid primary key default gen_random_uuid(),profile_id uuid not null references public.profiles(id),project_id uuid references leo.event_projects(id),departure_id uuid references leo.departures(id),starts_at timestamptz not null,ends_at timestamptz not null,check(ends_at>starts_at),check(num_nonnulls(project_id,departure_id)=1),exclude using gist(profile_id with =,tstzrange(starts_at,ends_at,'[)')with &&));
create table leo.suppliers(id uuid primary key default gen_random_uuid(),name text not null check(length(name)between 1 and 200),service text not null,created_at timestamptz not null default now());
create table leo.supplier_costs(id uuid primary key default gen_random_uuid(),supplier_id uuid not null references leo.suppliers(id),project_id uuid references leo.event_projects(id),departure_id uuid references leo.departures(id),reference text unique not null,kind text not null check(kind in('commitment','actual')),amount_minor bigint not null check(amount_minor>0 and amount_minor<=9007199254740991),currency text not null check(currency in('INR','USD','EUR','AED')),recorded_by uuid not null references public.profiles(id),created_at timestamptz not null default now(),check(num_nonnulls(project_id,departure_id)=1));
create table leo.guests(id uuid primary key default gen_random_uuid(),project_id uuid references leo.event_projects(id),departure_id uuid references leo.departures(id),name text not null check(length(name)between 1 and 120),check(num_nonnulls(project_id,departure_id)=1));
create table leo.checkins(id uuid primary key,guest_id uuid not null unique references leo.guests(id),actor_id uuid not null references public.profiles(id),created_at timestamptz not null default now());
create table leo.incidents(id uuid primary key,project_id uuid references leo.event_projects(id),departure_id uuid references leo.departures(id),actor_id uuid not null references public.profiles(id),body text not null check(length(body)between 1 and 2000),created_at timestamptz not null default now(),check(num_nonnulls(project_id,departure_id)=1));
alter table leo.staff_assignments enable row level security;alter table leo.suppliers enable row level security;alter table leo.supplier_costs enable row level security;alter table leo.guests enable row level security;alter table leo.checkins enable row level security;alter table leo.incidents enable row level security;
create trigger supplier_cost_immutable before update or delete on leo.supplier_costs for each row execute function leo.reject_mutation();
create function leo.delivery_access(p_actor uuid,p_kind text,p_id uuid)returns boolean language sql stable security definer set search_path=leo,public,pg_temp as $$
 select exists(select 1 from public.profiles where id=p_actor and role<>'customer')and(
 leo.permitted(p_actor,array['owner','finance']::public.app_role[])or
 (p_kind='tour'and exists(select 1 from leo.departures where id=p_id and coordinator_id=p_actor))or
 (p_kind='event'and exists(select 1 from leo.event_projects where id=p_id and owner_id=p_actor))or
 exists(select 1 from leo.staff_assignments where profile_id=p_actor and ((p_kind='tour'and departure_id=p_id)or(p_kind='event'and project_id=p_id))and ends_at>now()));
$$;
create function public.leo_delivery(p_actor uuid,p_kind text,p_id uuid,p_action text default 'list',p_payload jsonb default '{}',p_key uuid default null)returns jsonb language plpgsql security definer set search_path=leo,public,pg_temp as $$
declare finance boolean:=leo.permitted(p_actor,array['finance']::public.app_role[]);manager boolean;project uuid;departure uuid;result uuid;prev leo.command_keys;fingerprint text:=md5(p_kind||p_id::text||p_action||p_payload::text);v_guest leo.guests;
begin
 if p_kind not in('tour','event')or not leo.delivery_access(p_actor,p_kind,p_id)then raise exception 'Assigned project access required';end if;
 if p_kind='tour' then departure:=p_id;else project:=p_id;end if;
 manager:=leo.permitted(p_actor,array['owner']::public.app_role[])or exists(select 1 from leo.departures where id=departure and coordinator_id=p_actor)or exists(select 1 from leo.event_projects where id=project and owner_id=p_actor);
 if p_action='list' then return jsonb_build_object('manager',manager,'finance',finance,
 'tasks',coalesce((select jsonb_agg(to_jsonb(t) order by due_at nulls last)from leo.project_tasks t where t.project_id=project or t.departure_id=departure),'[]'::jsonb),
 'staff',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'name',p.display_name,'starts_at',a.starts_at,'ends_at',a.ends_at))from leo.staff_assignments a join public.profiles p on p.id=a.profile_id where a.project_id=project or a.departure_id=departure),'[]'::jsonb),
 'guests',case when manager or exists(select 1 from leo.staff_assignments where profile_id=p_actor and(project_id=project or departure_id=departure)and ends_at>now())then coalesce((select jsonb_agg(jsonb_build_object('id',g.id,'name',g.name,'checked_in',exists(select 1 from leo.checkins where guest_id=g.id)))from leo.guests g where g.project_id=project or g.departure_id=departure),'[]'::jsonb)else '[]'::jsonb end,
 'costs',case when finance then coalesce((select jsonb_agg(to_jsonb(x))from(select c.*,s.name from leo.supplier_costs c join leo.suppliers s on s.id=c.supplier_id where c.project_id=project or c.departure_id=departure order by c.created_at desc)x),'[]'::jsonb)else '[]'::jsonb end,
 'incidents',coalesce((select jsonb_agg(to_jsonb(i) order by created_at desc)from leo.incidents i where i.project_id=project or i.departure_id=departure),'[]'::jsonb),
 'suppliers',case when finance then coalesce((select jsonb_agg(to_jsonb(s))from leo.suppliers s),'[]'::jsonb)else '[]'::jsonb end,
 'profiles',case when manager then coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name))from public.profiles p where role in('owner','coordinator','field')),'[]'::jsonb)else '[]'::jsonb end);end if;
 if p_key is null then raise exception 'Retry key required';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text||p_key::text,0));
 select * into prev from leo.command_keys where actor_id=p_actor and key=p_key;
 if found then if prev.fingerprint<>fingerprint then raise exception 'Retry key already used';end if;return prev.result;end if;
 if p_action='task.create' then
 if not manager then raise exception 'Project manager required';end if;
 insert into leo.project_tasks(project_id,departure_id,owner_id,title,due_at)values(project,departure,p_actor,p_payload->>'title',nullif(p_payload->>'due_at','')::timestamptz)returning id into result;
 elsif p_action='task.complete' then
 update leo.project_tasks set completed_at=coalesce(completed_at,now())where id=(p_payload->>'id')::uuid and(project_id=project or departure_id=departure)and(manager or owner_id=p_actor)returning id into result;
 if result is null then raise exception 'Task not found or not assigned';end if;
 elsif p_action='staff.assign' then
 if not manager then raise exception 'Project manager required';end if;
 if not exists(select 1 from public.profiles where id=(p_payload->>'profile_id')::uuid and role in('owner','coordinator','field'))then raise exception 'Eligible staff member required';end if;
 insert into leo.staff_assignments(project_id,departure_id,profile_id,starts_at,ends_at)values(project,departure,(p_payload->>'profile_id')::uuid,(p_payload->>'starts_at')::timestamptz,(p_payload->>'ends_at')::timestamptz)returning id into result;
 elsif p_action='guest.create' then
 if not manager then raise exception 'Project manager required';end if;
 insert into leo.guests(project_id,departure_id,name)values(project,departure,p_payload->>'name')returning id into result;
 elsif p_action='checkin' then
 if not manager and not exists(select 1 from leo.staff_assignments where profile_id=p_actor and(project_id=project or departure_id=departure)and starts_at<=now()and ends_at>now())then raise exception 'Active assignment required';end if;
 select * into v_guest from leo.guests where id=(p_payload->>'id')::uuid and(project_id=project or departure_id=departure);
 if not found then raise exception 'Guest not found';end if;
 insert into leo.checkins(id,guest_id,actor_id)values(p_key,v_guest.id,p_actor)on conflict(guest_id)do nothing;
 select id into result from leo.checkins where guest_id=v_guest.id;
 elsif p_action='incident' then insert into leo.incidents(id,project_id,departure_id,actor_id,body)values(p_key,project,departure,p_actor,p_payload->>'body')returning id into result;
 elsif p_action='supplier.create' then
 if not finance then raise exception 'Finance access required';end if;
 insert into leo.suppliers(name,service)values(p_payload->>'name',p_payload->>'service')returning id into result;
 elsif p_action='cost.record' then
 if not finance then raise exception 'Finance access required';end if;
 insert into leo.supplier_costs(supplier_id,project_id,departure_id,reference,kind,amount_minor,currency,recorded_by)values((p_payload->>'supplier_id')::uuid,project,departure,p_payload->>'reference',p_payload->>'kind',(p_payload->>'amount_minor')::bigint,p_payload->>'currency',p_actor)returning id into result;
 else raise exception 'Unknown delivery action';end if;
 insert into leo.audit_events(actor_id,action,record_id)values(p_actor,p_action,result);
 insert into leo.command_keys(actor_id,key,action,fingerprint,result)values(p_actor,p_key,p_action,fingerprint,jsonb_build_object('id',result));
 return jsonb_build_object('id',result);
end $$;
create function public.leo_reports(p_actor uuid)returns jsonb language plpgsql security definer set search_path=leo,public,pg_temp as $$
begin
 if not leo.permitted(p_actor,array['finance']::public.app_role[])then raise exception 'Finance permission required';end if;
 return jsonb_build_object('updated_at',now(),'currencies',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb)from(select currency,
 (select coalesce(sum(value_minor),0)from leo.bookings where status='confirmed'and currency=c.currency)+(select coalesce(sum(value_minor),0)from leo.event_projects where status<>'cancelled'and currency=c.currency)confirmed_minor,
 (select coalesce(sum(amount_minor),0)from leo.receipts where currency=c.currency)collections_minor,
 (select coalesce(sum(amount_minor),0)from leo.supplier_costs where currency=c.currency and kind='commitment')commitments_minor,
 (select coalesce(sum(amount_minor),0)from leo.supplier_costs where currency=c.currency and kind='actual')actual_costs_minor
 from(select distinct currency from leo.bookings union select distinct currency from leo.event_projects union select distinct currency from leo.receipts union select distinct currency from leo.supplier_costs)c)x),
 'departures',(select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb)from(select d.id,p.title,d.capacity,d.starts_at,(select coalesce(sum(seats),0)from leo.bookings where departure_id=d.id and status='confirmed')confirmed_seats from leo.departures d join leo.packages p on p.id=d.package_id where d.status='open' order by starts_at limit 100)x));
end $$;
revoke all on function public.leo_delivery(uuid,text,uuid,text,jsonb,uuid),public.leo_reports(uuid)from public,anon,authenticated;
grant execute on function public.leo_delivery(uuid,text,uuid,text,jsonb,uuid),public.leo_reports(uuid)to service_role;
revoke all on all tables in schema leo from anon,authenticated;
grant all on all tables in schema leo to service_role;
create function public.leo_worklist(p_actor uuid)returns jsonb language plpgsql security definer set search_path=leo,public,pg_temp as $$
begin
 if not exists(select 1 from public.profiles where id=p_actor and role<>'customer')then raise exception 'Staff account required';end if;
 return jsonb_build_object('projects',coalesce((select jsonb_agg(to_jsonb(x))from(select id,title,'event'kind from leo.event_projects where leo.delivery_access(p_actor,'event',id)union all select d.id,p.title,'tour'kind from leo.departures d join leo.packages p on p.id=d.package_id where leo.delivery_access(p_actor,'tour',d.id))x),'[]'::jsonb),'finance',leo.permitted(p_actor,array['finance']::public.app_role[]));
end $$;
revoke all on function public.leo_worklist(uuid)from public,anon,authenticated;
grant execute on function public.leo_worklist(uuid)to service_role;
alter function public.leo_workspace(uuid,text,integer,integer,text)rename to leo_workspace_base;
create function public.leo_workspace(p_actor uuid,p_module text,p_limit integer default 25,p_offset integer default 0,p_search text default '')returns jsonb language plpgsql security definer set search_path=leo,public,pg_temp as $$
declare result jsonb;
begin
 result:=public.leo_workspace_base(p_actor,p_module,p_limit,p_offset,p_search);
 if p_module='capabilities' then result:=jsonb_set(result,'{modules}',(result->'modules')||'"delivery"'::jsonb);
 if leo.permitted(p_actor,array['finance']::public.app_role[])then result:=jsonb_set(result,'{modules}',(result->'modules')||'"reports"'::jsonb);end if;
 if leo.permitted(p_actor,array['publisher']::public.app_role[])and not(result->'modules'?'reviews')then result:=jsonb_set(result,'{modules}',(result->'modules')||'"reviews"'::jsonb);end if;end if;
 return result;
end $$;
revoke all on function public.leo_workspace(uuid,text,integer,integer,text)from public,anon,authenticated;
grant execute on function public.leo_workspace(uuid,text,integer,integer,text)to service_role;
