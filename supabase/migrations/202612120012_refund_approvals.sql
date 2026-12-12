-- Finance phase: auditable refund requests and two-person approval.
-- Approval authorises a refund; it does not claim that a gateway paid it.
create table leo.refund_requests(
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references leo.bookings(id),
  project_id uuid references leo.event_projects(id),
  amount_minor bigint not null check(amount_minor>0 and amount_minor<=9007199254740991),
  currency text not null check(currency in('INR','USD','EUR','AED')),
  reason text not null check(length(trim(reason)) between 10 and 1000),
  requested_by uuid not null references public.profiles(id),
  status text not null default 'pending' check(status in('pending','approved','rejected')),
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  check(num_nonnulls(booking_id,project_id)=1),
  check(status<>'approved' or(approved_by is not null and approved_at is not null))
);
create index refund_queue on leo.refund_requests(status,created_at desc);
alter table leo.refund_requests enable row level security;
grant all on leo.refund_requests to service_role;

-- The original outbox stores delivery state only. Refund approvals also need
-- a durable, server-authored event payload for a future delivery worker.
alter table leo.notification_outbox
  add column if not exists payload jsonb not null default '{}'::jsonb;

create function public.leo_finance(
  p_actor uuid,
  p_action text default 'list',
  p_payload jsonb default '{}',
  p_key uuid default null
) returns jsonb
language plpgsql
security definer
set search_path=leo,public,pg_temp
as $$
declare
  previous leo.command_keys;
  request_row leo.refund_requests;
  booking_row leo.bookings;
  project_row leo.event_projects;
  target_contact uuid;
  target_currency text;
  target_total bigint;
  collected bigint;
  reserved bigint;
  requested bigint;
  result_id uuid;
  fingerprint text := md5(p_action || p_payload::text);
begin
  if not leo.permitted(p_actor,array['finance']::public.app_role[]) then
    raise exception 'Finance permission required';
  end if;

  if p_action='list' then
    return jsonb_build_object(
      'updated_at',now(),
      'refunds',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc)
        from(select r.*,coalesce(c.name,'Unknown contact') target_name,
          coalesce(b.id,ep.id) target_id,
          case when b.id is not null then 'tour' else 'event' end target_kind,
          p.display_name requester,
          a.display_name approver
          from leo.refund_requests r
          left join leo.bookings b on b.id=r.booking_id
          left join leo.event_projects ep on ep.id=r.project_id
          left join leo.contacts c on c.id=coalesce(b.contact_id,ep.contact_id)
          join public.profiles p on p.id=r.requested_by
          left join public.profiles a on a.id=r.approved_by
          limit 200)x),'[]'::jsonb));
  end if;

  if p_key is null then raise exception 'Retry key required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_actor::text||p_key::text,0));
  select * into previous from leo.command_keys where actor_id=p_actor and key=p_key;
  if found then
    if previous.action<>p_action or previous.fingerprint<>fingerprint then raise exception 'Retry key already used with different data'; end if;
    return previous.result;
  end if;

  if p_action='refund.request' then
    target_contact:=null;
    if p_payload->>'kind'='tour' then
      select * into booking_row from leo.bookings where id=(p_payload->>'id')::uuid for update;
      if not found then raise exception 'Confirmed booking required'; end if;
      target_contact:=booking_row.contact_id;target_currency:=booking_row.currency;target_total:=booking_row.value_minor;
    elsif p_payload->>'kind'='event' then
      select * into project_row from leo.event_projects where id=(p_payload->>'id')::uuid for update;
      if not found or project_row.status='cancelled' then raise exception 'Active event project required'; end if;
      target_contact:=project_row.contact_id;target_currency:=project_row.currency;target_total:=project_row.value_minor;
    else raise exception 'Invalid refund target'; end if;
    requested:=(p_payload->>'amount_minor')::bigint;
    if requested is null or requested<=0 then raise exception 'Positive refund amount required'; end if;
    if p_payload->>'currency'<>target_currency then raise exception 'Currency mismatch'; end if;
    select coalesce(sum(a.amount_minor),0) into collected
      from leo.receipt_allocations a where a.booking_id=(p_payload->>'id')::uuid or a.project_id=(p_payload->>'id')::uuid;
    select coalesce(sum(r.amount_minor),0) into reserved from leo.refund_requests r
      where(r.booking_id=(p_payload->>'id')::uuid or r.project_id=(p_payload->>'id')::uuid)and r.status in('pending','approved');
    if requested>collected-reserved then raise exception 'Refund exceeds collected amount'; end if;
    insert into leo.refund_requests(booking_id,project_id,amount_minor,currency,reason,requested_by)
      values(case when p_payload->>'kind'='tour' then (p_payload->>'id')::uuid end,case when p_payload->>'kind'='event' then (p_payload->>'id')::uuid end,requested,target_currency,p_payload->>'reason',p_actor)
      returning id into result_id;
  elsif p_action in('refund.approve','refund.reject') then
    select * into request_row from leo.refund_requests where id=(p_payload->>'id')::uuid for update;
    if not found or request_row.status<>'pending' then raise exception 'Pending refund request required'; end if;
    if p_action='refund.approve' then
      if request_row.requested_by=p_actor then raise exception 'A different finance user must approve this refund'; end if;
      update leo.refund_requests set status='approved',approved_by=p_actor,approved_at=now() where id=request_row.id;
      insert into leo.notification_outbox(kind,record_id,payload)values('refund.approved',request_row.id,jsonb_build_object('amount_minor',request_row.amount_minor,'currency',request_row.currency));
    else
      update leo.refund_requests set status='rejected' where id=request_row.id;
    end if;
    result_id:=request_row.id;
  else raise exception 'Unknown finance action'; end if;

  insert into leo.audit_events(actor_id,action,record_id)values(p_actor,p_action,result_id);
  insert into leo.command_keys(actor_id,key,action,fingerprint,result)values(p_actor,p_key,p_action,fingerprint,jsonb_build_object('id',result_id,'action',p_action));
  return jsonb_build_object('id',result_id,'action',p_action,'existing',false);
end $$;

revoke all on function public.leo_finance(uuid,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.leo_finance(uuid,text,jsonb,uuid) to service_role;
