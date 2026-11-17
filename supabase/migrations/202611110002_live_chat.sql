-- Apply after foundation. Customer capability tokens and service credentials stay server-only.
create table public.chat_sessions (
 id uuid primary key default gen_random_uuid(), token_hash text not null unique,
 name text not null check(length(name) between 1 and 80), phone text not null check(length(phone)<=25),
 interest text not null check(length(interest) between 1 and 160), preferred_dates text not null default '',
 people integer not null check(people between 1 and 10000), note text not null default '' check(length(note)<=600),
 status text not null default 'waiting' check(status in ('waiting','active','closed')),
 agent_id uuid references public.profiles(id), consent_at timestamptz not null default now(),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '7 days'
);
create table public.chat_messages (
 id uuid primary key, session_id uuid not null references public.chat_sessions(id) on delete cascade,
 sender text not null check(sender in ('customer','agent','system')), actor_id uuid references public.profiles(id),
 body text not null check(length(body) between 1 and 2000), created_at timestamptz not null default now()
);
create index chat_messages_session_time on public.chat_messages(session_id,created_at,id);
create index chat_sessions_queue on public.chat_sessions(status,created_at);
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;
revoke all on public.chat_sessions, public.chat_messages from anon, authenticated;
grant all on public.chat_sessions, public.chat_messages to service_role;
-- Locking the session serializes claims, replies and closure; clients never choose an actor.
create function public.chat_agent_action(p_session uuid,p_actor uuid,p_action text,p_message_id uuid default null,p_body text default null)
returns void language plpgsql security definer set search_path=public as $$
declare s public.chat_sessions; agent_name text;
begin
 select display_name into agent_name from public.profiles where id=p_actor and role in ('owner','sales');
 if not found then raise exception 'Agent access denied'; end if;
 select * into s from public.chat_sessions where id=p_session for update;
 if not found or s.expires_at<=now() then raise exception 'Conversation unavailable'; end if;
 if p_action='claim' then
  if s.status='closed' or (s.agent_id is not null and s.agent_id<>p_actor) then raise exception 'Conversation cannot be claimed'; end if;
  if s.agent_id=p_actor then return; end if;
  update public.chat_sessions set agent_id=p_actor,status='active',updated_at=now() where id=s.id;
  insert into public.chat_messages(id,session_id,sender,actor_id,body) values(gen_random_uuid(),s.id,'system',p_actor,agent_name||' has joined the conversation.');
 elsif p_action in ('reply','close') then
  if s.agent_id is distinct from p_actor or s.status<>'active' then raise exception 'Assigned agent required'; end if;
  if p_action='reply' then
   if p_message_id is null or p_body is null or length(trim(p_body)) not between 1 and 2000 then raise exception 'Invalid message'; end if;
   if exists(select 1 from public.chat_messages where id=p_message_id) then
    if exists(select 1 from public.chat_messages where id=p_message_id and session_id=s.id and actor_id=p_actor and body=trim(p_body) and sender='agent') then return; end if;
    raise exception 'Message ID conflict';
   end if;
   insert into public.chat_messages(id,session_id,sender,actor_id,body) values(p_message_id,s.id,'agent',p_actor,trim(p_body));
   update public.chat_sessions set updated_at=now() where id=s.id;
  else
   update public.chat_sessions set status='closed',updated_at=now() where id=s.id;
   insert into public.chat_messages(id,session_id,sender,actor_id,body) values(gen_random_uuid(),s.id,'system',p_actor,'The agent has closed this conversation.');
  end if;
 else raise exception 'Unknown action'; end if;
 insert into public.audit_log(actor_id,action,record_id) values(p_actor,'chat.'||p_action,s.id);
end $$;
revoke all on function public.chat_agent_action(uuid,uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.chat_agent_action(uuid,uuid,text,uuid,text) to service_role;
create function public.chat_customer_message(p_hash text,p_id uuid,p_body text)
returns void language plpgsql security definer set search_path=public as $$
declare s public.chat_sessions;
begin
 select * into s from public.chat_sessions where token_hash=p_hash for update;
 if not found or s.expires_at<=now() or s.status='closed' then raise exception 'Conversation unavailable'; end if;
 if p_body is null or length(trim(p_body)) not between 1 and 2000 then raise exception 'Invalid message'; end if;
 if exists(select 1 from public.chat_messages where id=p_id) then
  if exists(select 1 from public.chat_messages where id=p_id and session_id=s.id and sender='customer' and body=trim(p_body)) then return; end if;
  raise exception 'Message ID conflict';
 end if;
 if (select count(*) from public.chat_messages where session_id=s.id and sender='customer' and created_at>now()-interval '1 minute')>=15 then raise exception 'Please slow down'; end if;
 insert into public.chat_messages(id,session_id,sender,body) values(p_id,s.id,'customer',trim(p_body));
 update public.chat_sessions set updated_at=now() where id=s.id;
end $$;
revoke all on function public.chat_customer_message(text,uuid,text) from public,anon,authenticated;
grant execute on function public.chat_customer_message(text,uuid,text) to service_role;
