-- Canonical operations model. Additive: legacy public prototype tables are retained, never reset.
create schema if not exists leo;
revoke all on schema leo from public,anon,authenticated;
grant usage on schema leo to service_role;
create table leo.role_grants(profile_id uuid references public.profiles(id),role public.app_role not null,primary key(profile_id,role));
create table leo.contacts(id uuid primary key default gen_random_uuid(),name text not null check(length(trim(name)) between 1 and 120),email text,phone text,timezone text not null default 'Asia/Kolkata',locale text not null default 'en',created_at timestamptz not null default now());
create index contacts_email on leo.contacts(lower(email));
create table leo.packages(id uuid primary key default gen_random_uuid(),slug text unique not null,title text not null,state text not null default 'draft' check(state in('draft','review','published','archived')));
create table leo.departures(id uuid primary key default gen_random_uuid(),package_id uuid not null references leo.packages(id),coordinator_id uuid not null references public.profiles(id),starts_at timestamptz not null,capacity integer not null check(capacity between 1 and 10000),verified_supply boolean not null default false,status text not null default 'open' check(status in('open','closed','cancelled')));
create index departure_schedule on leo.departures(coordinator_id,starts_at);
create table leo.enquiries(id uuid primary key default gen_random_uuid(),contact_id uuid not null references leo.contacts(id),owner_id uuid not null references public.profiles(id),interest text not null,next_action text not null check(length(trim(next_action))>0),channel text not null default 'workspace',status text not null default 'new' check(status in('new','contacted','quoted','won','closed')),created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create index enquiry_owner_queue on leo.enquiries(owner_id,status,updated_at desc,id);
create table leo.quotes(id uuid primary key default gen_random_uuid(),enquiry_id uuid not null references leo.enquiries(id),kind text not null check(kind in('tour','event')),departure_id uuid references leo.departures(id),latest_version integer not null default 0,accepted_version_id uuid,result_id uuid,check((kind='tour' and departure_id is not null)or(kind='event' and departure_id is null)),created_at timestamptz not null default now());
create index quote_enquiry on leo.quotes(enquiry_id);
create table leo.quote_versions(id uuid primary key default gen_random_uuid(),quote_id uuid not null references leo.quotes(id),version integer not null check(version>0),total_minor bigint not null check(total_minor>0 and total_minor<=9007199254740991),currency text not null check(currency ~ '^[A-Z]{3}$'),people integer not null check(people between 1 and 10000),expires_at timestamptz not null,scope text not null check(length(trim(scope))>0),created_by uuid not null references public.profiles(id),created_at timestamptz not null default now(),unique(quote_id,version),unique(id,quote_id));
alter table leo.quotes add foreign key(accepted_version_id,id) references leo.quote_versions(id,quote_id);
create table leo.seat_holds(id uuid primary key default gen_random_uuid(),departure_id uuid not null references leo.departures(id),enquiry_id uuid not null references leo.enquiries(id),seats integer not null check(seats>0),expires_at timestamptz not null,released_at timestamptz);
create index hold_capacity on leo.seat_holds(departure_id,expires_at) where released_at is null;
create table leo.bookings(id uuid primary key default gen_random_uuid(),quote_id uuid not null unique references leo.quotes(id),quote_version_id uuid not null,departure_id uuid not null references leo.departures(id),contact_id uuid not null references leo.contacts(id),seats integer not null check(seats>0),value_minor bigint not null check(value_minor>0),currency text not null,status text not null default 'confirmed' check(status in('confirmed','cancelled')),created_at timestamptz not null default now(),foreign key(quote_version_id,quote_id) references leo.quote_versions(id,quote_id));
create index booking_capacity on leo.bookings(departure_id) include(seats) where status='confirmed';
create table leo.event_projects(id uuid primary key default gen_random_uuid(),quote_id uuid not null unique references leo.quotes(id),quote_version_id uuid not null,contact_id uuid not null references leo.contacts(id),owner_id uuid not null references public.profiles(id),title text not null,approved_scope text not null,guests integer not null check(guests>0),value_minor bigint not null check(value_minor>0),currency text not null,status text not null default 'planning' check(status in('planning','active','completed','cancelled')),created_at timestamptz not null default now(),foreign key(quote_version_id,quote_id) references leo.quote_versions(id,quote_id));
create index events_owner on leo.event_projects(owner_id,status,created_at desc);
create table leo.project_tasks(id uuid primary key default gen_random_uuid(),project_id uuid not null references leo.event_projects(id),owner_id uuid not null references public.profiles(id),title text not null,due_at timestamptz,completed_at timestamptz);
create index tasks_due on leo.project_tasks(owner_id,due_at) where completed_at is null;
create table leo.receipts(id uuid primary key default gen_random_uuid(),reference text not null unique,contact_id uuid not null references leo.contacts(id),amount_minor bigint not null check(amount_minor>0 and amount_minor<=9007199254740991),currency text not null check(currency ~ '^[A-Z]{3}$'),received_at timestamptz not null default now(),recorded_by uuid not null references public.profiles(id));
create table leo.receipt_allocations(id uuid primary key default gen_random_uuid(),receipt_id uuid not null references leo.receipts(id),booking_id uuid references leo.bookings(id),project_id uuid references leo.event_projects(id),amount_minor bigint not null check(amount_minor>0),check(num_nonnulls(booking_id,project_id)=1),unique(receipt_id,booking_id),unique(receipt_id,project_id));
create index allocations_booking on leo.receipt_allocations(booking_id) where booking_id is not null;
create index allocations_project on leo.receipt_allocations(project_id) where project_id is not null;
create table leo.support_cases(id uuid primary key default gen_random_uuid(),contact_id uuid not null references leo.contacts(id),owner_id uuid not null references public.profiles(id),subject text not null,priority text not null default 'normal' check(priority in('normal','urgent')),status text not null default 'open' check(status in('open','resolved')),created_at timestamptz not null default now());
create index cases_owner on leo.support_cases(owner_id,status,created_at desc);
create table leo.audit_events(id bigint generated always as identity primary key,actor_id uuid not null references public.profiles(id),action text not null,record_id uuid not null,created_at timestamptz not null default now());
create index audit_actor on leo.audit_events(actor_id,created_at desc);
create table leo.command_keys(actor_id uuid not null references public.profiles(id),key uuid not null,action text not null,fingerprint text not null,result jsonb not null,created_at timestamptz not null default now(),primary key(actor_id,key));
create table leo.notification_outbox(id uuid primary key default gen_random_uuid(),kind text not null,record_id uuid not null,created_at timestamptz not null default now(),delivered_at timestamptz,attempts integer not null default 0,last_error_code text);
create index outbox_pending on leo.notification_outbox(created_at) where delivered_at is null;
-- No browser policies or schema access; the API calls narrowly granted functions.
do $$ declare t record; begin for t in select tablename from pg_tables where schemaname='leo' loop execute format('alter table leo.%I enable row level security',t.tablename); end loop; end $$;
grant all on all tables in schema leo to service_role;
grant usage,select on all sequences in schema leo to service_role;
create function leo.permitted(actor uuid,roles public.app_role[]) returns boolean language sql stable set search_path='' as $$ select exists(select 1 from public.profiles where id=actor and(role='owner' or role=any(roles))) or exists(select 1 from leo.role_grants where profile_id=actor and role=any(roles)) $$;
revoke all on function leo.permitted(uuid,public.app_role[]) from public,anon,authenticated;
-- Versions, receipts and audit are append-only through authorised application commands.
create function leo.reject_mutation() returns trigger language plpgsql set search_path='' as $$ begin raise exception 'Append-only record'; end $$;
create trigger quote_immutable before update or delete on leo.quote_versions for each row execute function leo.reject_mutation();
create trigger receipt_immutable before update or delete on leo.receipts for each row execute function leo.reject_mutation();
create trigger allocation_immutable before update or delete on leo.receipt_allocations for each row execute function leo.reject_mutation();
create trigger audit_immutable before update or delete on leo.audit_events for each row execute function leo.reject_mutation();
create function public.leo_command(p_actor uuid,p_key uuid,p_action text,p_payload jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare r jsonb; previous leo.command_keys; e leo.enquiries; q leo.quotes; v leo.quote_versions; d leo.departures; b leo.bookings; ep leo.event_projects; c uuid; v_result_id uuid; n integer; used bigint; total bigint; curr text; target_kind text; target_id uuid; fingerprint text; receipts_total bigint;
begin
 if not exists(select 1 from public.profiles where id=p_actor and role<>'customer') then raise exception 'Staff access required'; end if;
 if p_key is null then raise exception 'Command key required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_actor::text||p_key::text,0));
 fingerprint=encode(public.digest(p_payload::text,'sha256'),'hex');
 select * into previous from leo.command_keys where actor_id=p_actor and key=p_key;
 if found then if previous.action<>p_action or previous.fingerprint<>fingerprint then raise exception 'Command key reused with different data'; end if; return previous.result; end if;
 if p_action='enquiry.create' then
  if not leo.permitted(p_actor,array['sales']::public.app_role[]) then raise exception 'Sales permission required'; end if;
  insert into leo.contacts(name,email,phone,timezone,locale) values(trim(p_payload->>'name'),nullif(trim(p_payload->>'email'),''),nullif(trim(p_payload->>'phone'),''),coalesce(p_payload->>'timezone','Asia/Kolkata'),coalesce(p_payload->>'locale','en')) returning contacts.id into c;
  insert into leo.enquiries(contact_id,owner_id,interest,next_action) values(c,p_actor,p_payload->>'interest',p_payload->>'next_action') returning enquiries.id into v_result_id;
 elsif p_action='enquiry.update' then
  select * into e from leo.enquiries where enquiries.id=(p_payload->>'id')::uuid for update;
  if not found or not leo.permitted(p_actor,array['sales']::public.app_role[]) or(e.owner_id<>p_actor and not leo.permitted(p_actor,array['owner']::public.app_role[])) then raise exception 'Assigned sales owner required'; end if;
  if e.status='won' then raise exception 'Use the booking workflow for accepted enquiries'; end if;
  if p_payload->>'status'='won' then raise exception 'Only quote acceptance marks an enquiry won'; end if;
  update leo.enquiries set next_action=p_payload->>'next_action',status=p_payload->>'status',updated_at=now() where enquiries.id=e.id;v_result_id=e.id;
 elsif p_action='departure.create' then
  if not leo.permitted(p_actor,array['coordinator']::public.app_role[]) then raise exception 'Coordinator permission required'; end if;
  insert into leo.departures(package_id,coordinator_id,starts_at,capacity,verified_supply) values((p_payload->>'package_id')::uuid,p_actor,(p_payload->>'starts_at')::timestamptz,(p_payload->>'capacity')::integer,coalesce((p_payload->>'verified_supply')::boolean,false)) returning departures.id into v_result_id;
 elsif p_action='quote.create' then
  select * into e from leo.enquiries where enquiries.id=(p_payload->>'enquiry_id')::uuid for update;
  if not found or not leo.permitted(p_actor,array['sales']::public.app_role[]) or(e.owner_id<>p_actor and not leo.permitted(p_actor,array['owner']::public.app_role[])) then raise exception 'Assigned sales owner required'; end if;
  if e.status in('closed','won') then raise exception 'Enquiry is not open'; end if;
  insert into leo.quotes(enquiry_id,kind,departure_id) values(e.id,p_payload->>'kind',nullif(p_payload->>'departure_id','')::uuid) returning * into q;
  insert into leo.quote_versions(quote_id,version,total_minor,currency,people,expires_at,scope,created_by) values(q.id,1,(p_payload->>'total_minor')::bigint,p_payload->>'currency',(p_payload->>'people')::integer,(p_payload->>'expires_at')::timestamptz,p_payload->>'scope',p_actor) returning * into v;
  if v.expires_at<=now() then raise exception 'Expiry must be in the future'; end if;
  update leo.quotes set latest_version=1 where quotes.id=q.id;
  update leo.enquiries set status='quoted',updated_at=now() where enquiries.id=e.id;v_result_id=q.id;
 elsif p_action='quote.revise' then
  select * into q from leo.quotes where quotes.id=(p_payload->>'id')::uuid for update;
  if not found then raise exception 'Quote not found'; end if;
  select * into e from leo.enquiries where enquiries.id=q.enquiry_id for update;
  if not leo.permitted(p_actor,array['sales']::public.app_role[]) or(e.owner_id<>p_actor and not leo.permitted(p_actor,array['owner']::public.app_role[])) then raise exception 'Assigned sales owner required'; end if;
  if q.accepted_version_id is not null then raise exception 'Accepted quotes cannot be revised'; end if;
  insert into leo.quote_versions(quote_id,version,total_minor,currency,people,expires_at,scope,created_by) values(q.id,q.latest_version+1,(p_payload->>'total_minor')::bigint,p_payload->>'currency',(p_payload->>'people')::integer,(p_payload->>'expires_at')::timestamptz,p_payload->>'scope',p_actor) returning * into v;
  if v.expires_at<=now() then raise exception 'Expiry must be in the future'; end if;
  update leo.quotes set latest_version=v.version where quotes.id=q.id;v_result_id=q.id;
 elsif p_action='quote.accept' then
  select * into q from leo.quotes where quotes.id=(p_payload->>'id')::uuid for update;
  if not found then raise exception 'Quote not found'; end if;
  select * into e from leo.enquiries where enquiries.id=q.enquiry_id for update;
  if not leo.permitted(p_actor,array['sales']::public.app_role[]) or(e.owner_id<>p_actor and not leo.permitted(p_actor,array['owner']::public.app_role[])) then raise exception 'Assigned sales owner required'; end if;
  if q.accepted_version_id is not null then
   if q.accepted_version_id<>(p_payload->>'version_id')::uuid then raise exception 'Another version was accepted'; end if;
   return jsonb_build_object('id',q.result_id,'kind',q.kind,'existing',true);
  end if;
  select * into v from leo.quote_versions where quote_versions.id=(p_payload->>'version_id')::uuid and quote_id=q.id;
  if not found or v.version<>q.latest_version or v.expires_at<=now() then raise exception 'A valid latest quote version is required'; end if;
  if e.status in('closed','won') then raise exception 'Enquiry is closed or already accepted'; end if;
  if length(trim(coalesce(p_payload->>'acceptance_note','')))<10 then raise exception 'Record customer acceptance evidence'; end if;
  if q.kind='tour' then
   select * into d from leo.departures where departures.id=q.departure_id for update;
   if not found or not d.verified_supply or d.status<>'open' then raise exception 'Verified open supply required'; end if;
   select coalesce(sum(seats),0) into used from leo.bookings where departure_id=d.id and status='confirmed';
   select used+coalesce(sum(seats),0) into used from leo.seat_holds where departure_id=d.id and released_at is null and expires_at>now();
   if used+v.people>d.capacity then raise exception 'Insufficient departure capacity'; end if;
   insert into leo.bookings(quote_id,quote_version_id,departure_id,contact_id,seats,value_minor,currency) values(q.id,v.id,d.id,e.contact_id,v.people,v.total_minor,v.currency) returning bookings.id into v_result_id;
  else
   insert into leo.event_projects(quote_id,quote_version_id,contact_id,owner_id,title,approved_scope,guests,value_minor,currency) values(q.id,v.id,e.contact_id,p_actor,e.interest,v.scope,v.people,v.total_minor,v.currency) returning event_projects.id into v_result_id;
  end if;
  update leo.quotes set accepted_version_id=v.id,result_id=v_result_id where quotes.id=q.id;
  update leo.enquiries set status='won',next_action='Coordinate delivery and collection',updated_at=now() where enquiries.id=e.id;
  insert into leo.acceptance_evidence(quote_version_id,recorded_by,note) values(v.id,p_actor,p_payload->>'acceptance_note');
  insert into leo.notification_outbox(kind,record_id) values('quote.accepted',v_result_id);
 elsif p_action='receipt.record' then
  if not leo.permitted(p_actor,array['finance']::public.app_role[]) then raise exception 'Finance permission required'; end if;
  target_kind=p_payload->>'kind';target_id=(p_payload->>'id')::uuid;
  if target_kind='tour' then select * into b from leo.bookings where bookings.id=target_id for update; if not found or b.status<>'confirmed' then raise exception 'Confirmed booking required'; end if;c=b.contact_id;curr=b.currency;total=b.value_minor;
  elsif target_kind='event' then select * into ep from leo.event_projects where event_projects.id=target_id for update; if not found or ep.status='cancelled' then raise exception 'Active project required'; end if;c=ep.contact_id;curr=ep.currency;total=ep.value_minor;
  else raise exception 'Invalid financial target'; end if;
  if p_payload->>'currency'<>curr then raise exception 'Currency mismatch'; end if;
  select coalesce(sum(amount_minor),0) into receipts_total from leo.receipt_allocations where booking_id=target_id or project_id=target_id;
  if (p_payload->>'amount_minor')::bigint>total-receipts_total then raise exception 'Receipt exceeds remaining balance; use a separately approved credit workflow'; end if;
  insert into leo.receipts(reference,contact_id,amount_minor,currency,recorded_by) values(p_payload->>'reference',c,(p_payload->>'amount_minor')::bigint,curr,p_actor) returning receipts.id into v_result_id;
  insert into leo.receipt_allocations(receipt_id,booking_id,project_id,amount_minor) values(v_result_id,case when target_kind='tour' then target_id end,case when target_kind='event' then target_id end,(p_payload->>'amount_minor')::bigint);
 elsif p_action='case.create' then
  if not leo.permitted(p_actor,array['sales']::public.app_role[]) then raise exception 'Support permission required'; end if;
  if not exists(select 1 from leo.enquiries where contact_id=(p_payload->>'contact_id')::uuid and(owner_id=p_actor or leo.permitted(p_actor,array['owner']::public.app_role[]))) then raise exception 'Assigned contact required'; end if;
  insert into leo.support_cases(contact_id,owner_id,subject,priority) values((p_payload->>'contact_id')::uuid,p_actor,p_payload->>'subject',p_payload->>'priority') returning support_cases.id into v_result_id;
 else raise exception 'Unsupported command'; end if;
 r=jsonb_build_object('id',v_result_id,'action',p_action,'existing',false);
 insert into leo.audit_events(actor_id,action,record_id) values(p_actor,p_action,v_result_id);
 insert into leo.command_keys(actor_id,key,action,fingerprint,result) values(p_actor,p_key,p_action,fingerprint,r);
 return r;
end $$;
-- Created after the function to keep this model's acceptance evidence explicit and immutable.
create table leo.acceptance_evidence(id uuid primary key default gen_random_uuid(),quote_version_id uuid not null unique references leo.quote_versions(id),recorded_by uuid not null references public.profiles(id),note text not null check(length(trim(note))>=10),created_at timestamptz not null default now());
alter table leo.acceptance_evidence enable row level security;
grant all on leo.acceptance_evidence to service_role;
create trigger acceptance_immutable before update or delete on leo.acceptance_evidence for each row execute function leo.reject_mutation();
revoke all on function public.leo_command(uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.leo_command(uuid,uuid,text,jsonb) to service_role;
create function public.leo_workspace(p_actor uuid,p_module text,p_limit integer default 25,p_offset integer default 0,p_search text default '') returns jsonb language plpgsql security definer set search_path='' as $$
declare rows jsonb; total bigint; is_owner boolean; is_sales boolean; is_finance boolean; is_ops boolean;
begin
 if p_limit<1 or p_limit>100 or p_offset<0 or p_offset>100000 then raise exception 'Invalid pagination'; end if;
 is_owner=leo.permitted(p_actor,array['owner']::public.app_role[]);
 is_sales=leo.permitted(p_actor,array['sales']::public.app_role[]);
 is_finance=leo.permitted(p_actor,array['finance']::public.app_role[]);
 is_ops=leo.permitted(p_actor,array['coordinator']::public.app_role[]);
 if p_module='capabilities' then
  if not exists(select 1 from public.profiles where id=p_actor and role<>'customer') then raise exception 'Staff access required'; end if;
  return jsonb_build_object('modules',to_jsonb(array_remove(array['settings',case when is_owner or is_sales or is_finance or is_ops then 'overview' end,case when is_sales then 'enquiries' end,case when is_sales then 'quotes' end,case when is_sales or is_ops then 'departures' end,case when is_sales or is_ops or is_finance then 'bookings' end,case when is_sales or is_ops or is_finance then 'events' end,case when is_finance then 'receipts' end,case when is_sales then 'support' end,case when is_owner then 'audit' end,case when leo.permitted(p_actor,array['editor','publisher']::public.app_role[]) then 'content' end,case when is_owner then 'reviews' end,case when is_owner then 'people' end],null)), 'commands',to_jsonb(array_remove(array[case when is_sales then 'enquiry.create' end,case when is_sales then 'quote.create' end,case when is_ops then 'departure.create' end,case when is_finance then 'receipt.record' end,case when is_sales then 'case.create' end],null)));
 end if;
 if not(is_owner or is_sales or is_finance or is_ops) then raise exception 'Workspace permission required'; end if;
 if p_module='overview' then
  return jsonb_build_object('open_enquiries',(select count(*) from leo.enquiries where status not in('won','closed')and(owner_id=p_actor or is_owner)), 'departures',(select count(*) from leo.departures where status='open'and(coordinator_id=p_actor or is_owner)), 'active_projects',(select count(*) from leo.event_projects where status not in('completed','cancelled')and(owner_id=p_actor or is_owner)), 'open_cases',(select count(*) from leo.support_cases where status='open'and(owner_id=p_actor or is_owner)), 'updated_at',now());
 elsif p_module='enquiries' then
  if not is_sales then raise exception 'Sales permission required'; end if;
  select count(*) into total from leo.enquiries e join leo.contacts c on c.id=e.contact_id where(e.owner_id=p_actor or is_owner)and(c.name ilike '%'||p_search||'%'or e.interest ilike '%'||p_search||'%');
  select coalesce(jsonb_agg(to_jsonb(t)),'[]') into rows from(select e.*,c.name,c.email,c.phone,c.locale,c.timezone from leo.enquiries e join leo.contacts c on c.id=e.contact_id where(e.owner_id=p_actor or is_owner)and(c.name ilike '%'||p_search||'%'or e.interest ilike '%'||p_search||'%')order by e.updated_at desc,e.id limit p_limit offset p_offset)t;
 elsif p_module='quotes' then
  if not is_sales then raise exception 'Sales permission required'; end if;
  select count(*) into total from leo.quotes q join leo.enquiries e on e.id=q.enquiry_id join leo.contacts c on c.id=e.contact_id where(e.owner_id=p_actor or is_owner)and c.name ilike '%'||p_search||'%';
  select coalesce(jsonb_agg(to_jsonb(t)),'[]') into rows from(select q.*,c.name,e.interest,v.id version_id,v.version,v.total_minor,v.currency,v.people,v.expires_at,v.scope from leo.quotes q join leo.enquiries e on e.id=q.enquiry_id join leo.contacts c on c.id=e.contact_id join leo.quote_versions v on v.quote_id=q.id and v.version=q.latest_version where(e.owner_id=p_actor or is_owner)and c.name ilike '%'||p_search||'%'order by q.created_at desc,q.id limit p_limit offset p_offset)t;
 elsif p_module='departures' then
  if not(is_ops or is_sales) then raise exception 'Operations permission required'; end if;
  select count(*) into total from leo.departures d join leo.packages p on p.id=d.package_id where(d.coordinator_id=p_actor or is_owner or is_sales)and p.title ilike '%'||p_search||'%';
  select coalesce(jsonb_agg(to_jsonb(t)),'[]') into rows from(select d.*,p.title,(select coalesce(sum(b.seats),0)from leo.bookings b where b.departure_id=d.id and b.status='confirmed')confirmed_seats,(select coalesce(sum(h.seats),0)from leo.seat_holds h where h.departure_id=d.id and released_at is null and expires_at>now())held_seats from leo.departures d join leo.packages p on p.id=d.package_id where(d.coordinator_id=p_actor or is_owner or is_sales)and p.title ilike '%'||p_search||'%'order by starts_at,d.id limit p_limit offset p_offset)t;
 elsif p_module='bookings' then
  select count(*) into total from leo.bookings b join leo.quotes q on q.id=b.quote_id join leo.enquiries e on e.id=q.enquiry_id join leo.departures d on d.id=b.departure_id join leo.contacts c on c.id=b.contact_id where(is_owner or is_finance or e.owner_id=p_actor or d.coordinator_id=p_actor)and c.name ilike '%'||p_search||'%';
  select coalesce(jsonb_agg(to_jsonb(t)),'[]')into rows from(select b.id,b.quote_id,b.departure_id,b.contact_id,b.seats,b.status,b.created_at,c.name,p.title,case when is_finance or is_sales then b.value_minor end value_minor,case when is_finance or is_sales then b.currency end currency,case when is_finance then(select coalesce(sum(a.amount_minor),0)from leo.receipt_allocations a where a.booking_id=b.id)end collected_minor,case when is_finance then b.value_minor-(select coalesce(sum(a.amount_minor),0)from leo.receipt_allocations a where a.booking_id=b.id)end balance_minor from leo.bookings b join leo.quotes q on q.id=b.quote_id join leo.enquiries e on e.id=q.enquiry_id join leo.departures d on d.id=b.departure_id join leo.packages p on p.id=d.package_id join leo.contacts c on c.id=b.contact_id where(is_owner or is_finance or e.owner_id=p_actor or d.coordinator_id=p_actor)and c.name ilike '%'||p_search||'%'order by b.created_at desc,b.id limit p_limit offset p_offset)t;
 elsif p_module='events' then
  select count(*)into total from leo.event_projects ep where(ep.owner_id=p_actor or is_owner or is_finance)and ep.title ilike '%'||p_search||'%';
  select coalesce(jsonb_agg(to_jsonb(t)),'[]')into rows from(select ep.id,ep.contact_id,ep.title,ep.approved_scope,ep.guests,ep.status,c.name,case when is_finance or is_sales then ep.value_minor end value_minor,case when is_finance or is_sales then ep.currency end currency,case when is_finance then(select coalesce(sum(a.amount_minor),0)from leo.receipt_allocations a where a.project_id=ep.id)end collected_minor,case when is_finance then ep.value_minor-(select coalesce(sum(a.amount_minor),0)from leo.receipt_allocations a where a.project_id=ep.id)end balance_minor from leo.event_projects ep join leo.contacts c on c.id=ep.contact_id where(ep.owner_id=p_actor or is_owner or is_finance)and ep.title ilike '%'||p_search||'%'order by ep.created_at desc,ep.id limit p_limit offset p_offset)t;
 elsif p_module='receipts' then
  if not is_finance then raise exception 'Finance permission required'; end if;
  select count(*)into total from leo.receipts r where r.reference ilike '%'||p_search||'%';
  select coalesce(jsonb_agg(to_jsonb(t)),'[]')into rows from(select r.*,c.name from leo.receipts r join leo.contacts c on c.id=r.contact_id where r.reference ilike '%'||p_search||'%'order by r.received_at desc,r.id limit p_limit offset p_offset)t;
 elsif p_module='support' then
  if not is_sales then raise exception 'Support permission required'; end if;
  select count(*)into total from leo.support_cases s where(s.owner_id=p_actor or is_owner)and s.subject ilike '%'||p_search||'%';
  select coalesce(jsonb_agg(to_jsonb(t)),'[]')into rows from(select s.*,c.name from leo.support_cases s join leo.contacts c on c.id=s.contact_id where(s.owner_id=p_actor or is_owner)and s.subject ilike '%'||p_search||'%'order by s.created_at desc,s.id limit p_limit offset p_offset)t;
 elsif p_module='audit' then
  if not is_owner then raise exception 'Owner permission required'; end if;
  select count(*)into total from leo.audit_events a where a.action ilike '%'||p_search||'%';
  select coalesce(jsonb_agg(to_jsonb(t)),'[]')into rows from(select a.*,p.display_name actor from leo.audit_events a join public.profiles p on p.id=a.actor_id where a.action ilike '%'||p_search||'%'order by a.created_at desc,a.id desc limit p_limit offset p_offset)t;
 elsif p_module='packages' then
  select count(*)into total from leo.packages;
  select coalesce(jsonb_agg(to_jsonb(t)),'[]')into rows from(select id,title,state from leo.packages order by title limit p_limit offset p_offset)t;
 else raise exception 'Unknown module'; end if;
 return jsonb_build_object('rows',rows,'total',total,'limit',p_limit,'offset',p_offset,'updated_at',now());
end $$;
revoke all on function public.leo_workspace(uuid,text,integer,integer,text) from public,anon,authenticated;
grant execute on function public.leo_workspace(uuid,text,integer,integer,text) to service_role;
