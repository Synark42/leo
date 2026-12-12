-- Phase 2 capacity lifecycle: expiring holds, safe release, and cancellation.
-- Payment/refund settlement remains a separate approved finance workflow.
create or replace function public.leo_capacity_command(
  p_actor uuid,
  p_key uuid,
  p_action text,
  p_payload jsonb
) returns jsonb
language plpgsql
security definer
set search_path=leo,public,pg_temp
as $$
declare
  previous leo.command_keys;
  hold_row leo.seat_holds;
  booking_row leo.bookings;
  departure_row leo.departures;
  enquiry_owner uuid;
  result_id uuid;
  fingerprint text := md5(p_action || p_payload::text);
  used_seats bigint;
  requested_seats integer;
begin
  if p_key is null then raise exception 'Retry key required'; end if;
  if not exists(select 1 from public.profiles where id=p_actor and role<>'customer') then
    raise exception 'Staff account required';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_actor::text||p_key::text,0));
  select * into previous from leo.command_keys where actor_id=p_actor and key=p_key;
  if found then
    if previous.action<>p_action or previous.fingerprint<>fingerprint then
      raise exception 'Retry key already used with different data';
    end if;
    return previous.result;
  end if;

  if p_action='hold.acquire' then
    if not leo.permitted(p_actor,array['sales','coordinator']::public.app_role[]) then
      raise exception 'Sales or coordinator permission required';
    end if;
    requested_seats:=(p_payload->>'seats')::integer;
    if requested_seats is null or requested_seats<1 then raise exception 'Positive seat count required'; end if;
    select * into departure_row from leo.departures where id=(p_payload->>'departure_id')::uuid for update;
    if not found or departure_row.status<>'open' or not departure_row.verified_supply then
      raise exception 'Verified open supply required';
    end if;
    if not exists(select 1 from leo.enquiries where id=(p_payload->>'enquiry_id')::uuid) then
      raise exception 'Enquiry not found';
    end if;
    if (p_payload->>'expires_at')::timestamptz<=now() then raise exception 'Hold expiry must be in the future'; end if;
    if leo.permitted(p_actor,array['sales']::public.app_role[]) and not leo.permitted(p_actor,array['owner']::public.app_role[]) and
       not exists(select 1 from leo.enquiries where id=(p_payload->>'enquiry_id')::uuid and owner_id=p_actor) then
      raise exception 'Assigned sales owner required';
    end if;
    update leo.seat_holds set released_at=now()
    where departure_id=departure_row.id and released_at is null and expires_at<=now();
    select coalesce(sum(seats),0) into used_seats from leo.bookings where departure_id=departure_row.id and status='confirmed';
    select used_seats+coalesce(sum(seats),0) into used_seats from leo.seat_holds where departure_id=departure_row.id and released_at is null and expires_at>now();
    if used_seats+requested_seats>departure_row.capacity then raise exception 'Insufficient departure capacity'; end if;
    insert into leo.seat_holds(departure_id,enquiry_id,seats,expires_at)
    values(departure_row.id,(p_payload->>'enquiry_id')::uuid,requested_seats,(p_payload->>'expires_at')::timestamptz)
    returning id into result_id;
  elsif p_action='hold.release' then
    if not leo.permitted(p_actor,array['sales','coordinator']::public.app_role[]) then
      raise exception 'Sales or coordinator permission required';
    end if;
    select * into hold_row from leo.seat_holds where id=(p_payload->>'hold_id')::uuid for update;
    if not found then raise exception 'Seat hold not found'; end if;
    select owner_id into enquiry_owner from leo.enquiries where id=hold_row.enquiry_id;
    if not leo.permitted(p_actor,array['owner']::public.app_role[]) and
       enquiry_owner<>p_actor and not exists(select 1 from leo.departures where id=hold_row.departure_id and coordinator_id=p_actor) then
      raise exception 'Assigned access required';
    end if;
    update leo.seat_holds set released_at=coalesce(released_at,now()) where id=hold_row.id returning id into result_id;
  elsif p_action='booking.cancel' then
    if not leo.permitted(p_actor,array['sales','coordinator']::public.app_role[]) then
      raise exception 'Sales or coordinator permission required';
    end if;
    select * into booking_row from leo.bookings where id=(p_payload->>'booking_id')::uuid for update;
    if not found then raise exception 'Booking not found'; end if;
    select e.owner_id into enquiry_owner from leo.quotes q join leo.enquiries e on e.id=q.enquiry_id where q.id=booking_row.quote_id;
    if not leo.permitted(p_actor,array['owner']::public.app_role[]) and
       enquiry_owner<>p_actor and not exists(select 1 from leo.departures where id=booking_row.departure_id and coordinator_id=p_actor) then
      raise exception 'Assigned access required';
    end if;
    if booking_row.status='cancelled' then
      result_id:=booking_row.id;
    else
      update leo.bookings set status='cancelled' where id=booking_row.id returning id into result_id;
      insert into leo.notification_outbox(kind,record_id,payload)
      values('booking.cancelled',result_id,jsonb_build_object('reason',p_payload->>'reason'));
    end if;
  else
    raise exception 'Unknown capacity action';
  end if;

  insert into leo.audit_events(actor_id,action,record_id) values(p_actor,p_action,result_id);
  insert into leo.command_keys(actor_id,key,action,fingerprint,result)
  values(p_actor,p_key,p_action,fingerprint,jsonb_build_object('id',result_id,'action',p_action));
  return jsonb_build_object('id',result_id,'action',p_action,'existing',false);
end $$;

revoke all on function public.leo_capacity_command(uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.leo_capacity_command(uuid,uuid,text,jsonb) to service_role;
