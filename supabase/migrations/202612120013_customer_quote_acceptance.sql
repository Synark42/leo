create function public.leo_customer_quotes(p_actor uuid)
returns jsonb
language plpgsql
security definer
set search_path=leo,public,pg_temp
as $$
begin
  if not exists(select 1 from public.profiles where id=p_actor and role='customer') then
    raise exception 'Customer account required';
  end if;
  return jsonb_build_object(
    'quotes', coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc)
      from (
        select q.id, q.kind, q.accepted_version_id,
          v.id version_id, v.version, v.total_minor, v.currency,
          v.people, v.expires_at, v.scope,
          p.title, d.starts_at,
          e.status enquiry_status, q.created_at
        from leo.quotes q
        join leo.enquiries e on e.id=q.enquiry_id
        join leo.customer_links l on l.contact_id=e.contact_id and l.profile_id=p_actor
        join leo.quote_versions v on v.quote_id=q.id and v.version=q.latest_version
        left join leo.departures d on d.id=q.departure_id
        left join leo.packages p on p.id=d.package_id
        where q.accepted_version_id is null
        order by q.created_at desc
        limit 100
      ) x), '[]'::jsonb)
  );
end $$;

create function public.leo_customer_accept_quote(
  p_actor uuid,
  p_quote_id uuid,
  p_version_id uuid,
  p_note text,
  p_key uuid
) returns jsonb
language plpgsql
security definer
set search_path=leo,public,pg_temp
as $$
declare
  q leo.quotes;
  e leo.enquiries;
  v leo.quote_versions;
  d leo.departures;
  previous leo.command_keys;
  new_result_id uuid;
  used integer;
  fingerprint text;
  payload jsonb;
begin
  if not exists(select 1 from public.profiles where id=p_actor and role='customer') then
    raise exception 'Customer account required';
  end if;
  if p_key is null then raise exception 'Acceptance key required'; end if;
  if length(trim(coalesce(p_note,'')))<10 then raise exception 'Please add acceptance evidence'; end if;
  payload=jsonb_build_object('quote_id',p_quote_id,'version_id',p_version_id,'note',trim(p_note));
  fingerprint=md5(payload::text);
  perform pg_advisory_xact_lock(hashtextextended(p_actor::text||p_key::text,0));
  select * into previous from leo.command_keys where actor_id=p_actor and key=p_key;
  if found then
    if previous.action<>'customer.quote.accept' or previous.fingerprint<>fingerprint then
      raise exception 'Acceptance key already used with different data';
    end if;
    return previous.result;
  end if;

  select * into q from leo.quotes where id=p_quote_id for update;
  if not found then raise exception 'Quote not found'; end if;
  select * into e from leo.enquiries where id=q.enquiry_id for update;
  if not exists(select 1 from leo.customer_links where profile_id=p_actor and contact_id=e.contact_id) then
    raise exception 'Quote is not linked to this customer';
  end if;
  if q.accepted_version_id is not null then
    if q.accepted_version_id<>p_version_id then raise exception 'Another version was accepted'; end if;
    return jsonb_build_object('id',q.result_id,'kind',q.kind,'existing',true);
  end if;
  select * into v from leo.quote_versions where id=p_version_id and quote_id=q.id;
  if not found or v.version<>q.latest_version or v.expires_at<=now() then raise exception 'A valid latest quote version is required'; end if;
  if e.status in('closed','won') then raise exception 'Enquiry is closed or already accepted'; end if;

  if q.kind='tour' then
    select * into d from leo.departures where id=q.departure_id for update;
    if not found or not d.verified_supply or d.status<>'open' then raise exception 'Verified open supply required'; end if;
    select coalesce(sum(seats),0) into used from leo.bookings where departure_id=d.id and status='confirmed';
    select used+coalesce(sum(seats),0) into used from leo.seat_holds where departure_id=d.id and released_at is null and expires_at>now();
    if used+v.people>d.capacity then raise exception 'Insufficient departure capacity'; end if;
    insert into leo.bookings(quote_id,quote_version_id,departure_id,contact_id,seats,value_minor,currency)
      values(q.id,v.id,d.id,e.contact_id,v.people,v.total_minor,v.currency) returning id into new_result_id;
  else
    insert into leo.event_projects(quote_id,quote_version_id,contact_id,owner_id,title,approved_scope,guests,value_minor,currency)
      values(q.id,v.id,e.contact_id,e.owner_id,e.interest,v.scope,v.people,v.total_minor,v.currency) returning id into new_result_id;
  end if;
  update leo.quotes set accepted_version_id=v.id,result_id=new_result_id where id=q.id;
  update leo.enquiries set status='won',next_action='Coordinate delivery and collection',updated_at=now() where id=e.id;
  insert into leo.acceptance_evidence(quote_version_id,recorded_by,note) values(v.id,p_actor,trim(p_note));
  insert into leo.notification_outbox(kind,record_id,payload) values('quote.accepted',new_result_id,jsonb_build_object('quote_id',q.id,'customer_id',p_actor));
  payload=jsonb_build_object('id',new_result_id,'kind',q.kind,'existing',false);
  insert into leo.audit_events(actor_id,action,record_id) values(p_actor,'customer.quote.accept',new_result_id);
  insert into leo.command_keys(actor_id,key,action,fingerprint,result) values(p_actor,p_key,'customer.quote.accept',fingerprint,payload);
  return payload;
end $$;

revoke all on function public.leo_customer_quotes(uuid), public.leo_customer_accept_quote(uuid,uuid,uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.leo_customer_quotes(uuid), public.leo_customer_accept_quote(uuid,uuid,uuid,text,uuid) to service_role;
