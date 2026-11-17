alter table leo.notification_outbox add column payload jsonb not null default '{}';
-- Public content and enquiry bridge; canonical operations tables remain the source of truth.
create table leo.content_items(
 id uuid primary key default gen_random_uuid(),kind text not null check(kind in('story','banner')),
 slug text not null unique check(slug ~ '^[a-z0-9-]{1,100}$'),title text not null check(length(title) between 1 and 200),
 summary text not null default '',body text not null default '',destination text not null default '/#journeys' check(destination ~ '^/[^/]' and destination !~ '[[:cntrl:]]'),
 state text not null default 'draft' check(state in('draft','review','published','archived')),
 starts_at timestamptz,expires_at timestamptz,revision integer not null default 1,updated_by uuid not null references public.profiles(id),updated_at timestamptz not null default now(),
 check(expires_at is null or starts_at is null or expires_at>starts_at)
);
create table leo.content_revisions(id bigint generated always as identity primary key,content_id uuid not null references leo.content_items(id),revision integer not null,snapshot jsonb not null,actor_id uuid not null references public.profiles(id),created_at timestamptz not null default now(),unique(content_id,revision));
create trigger content_revision_immutable before update or delete on leo.content_revisions for each row execute function leo.reject_mutation();
create table leo.public_requests(key uuid primary key,fingerprint text not null,result_id uuid not null references leo.enquiries(id),created_at timestamptz not null default now());
create table leo.reviews(id uuid primary key default gen_random_uuid(),booking_id uuid references leo.bookings(id),project_id uuid references leo.event_projects(id),display_name text not null,rating integer not null check(rating between 1 and 5),body text not null check(length(body) between 10 and 2000),state text not null default 'pending' check(state in('pending','published','rejected')),moderated_by uuid references public.profiles(id),created_at timestamptz not null default now(),check(num_nonnulls(booking_id,project_id)=1));
create unique index review_booking_once on leo.reviews(booking_id) where booking_id is not null;
create unique index review_project_once on leo.reviews(project_id) where project_id is not null;
alter table leo.content_items enable row level security;
alter table leo.content_revisions enable row level security;
alter table leo.public_requests enable row level security;
alter table leo.reviews enable row level security;
revoke all on all tables in schema leo from anon,authenticated;
create function public.leo_public_content() returns jsonb language sql security definer set search_path=leo,public,pg_temp as $$
 select jsonb_build_object('stories',coalesce((select jsonb_agg(to_jsonb(c)-'updated_by' order by updated_at desc) from leo.content_items c where kind='story' and state='published' and(starts_at is null or starts_at<=now())and(expires_at is null or expires_at>now())),'[]'::jsonb),
 'banner',(select to_jsonb(c)-'updated_by' from leo.content_items c where kind='banner' and state='published' and(starts_at is null or starts_at<=now())and(expires_at is null or expires_at>now())order by updated_at desc limit 1),
 'reviews',coalesce((select jsonb_agg(jsonb_build_object('id',id,'display_name',display_name,'rating',rating,'body',body,'created_at',created_at) order by created_at desc) from (select * from leo.reviews where state='published' order by created_at desc limit 50)r),'[]'::jsonb));
$$;
create function public.leo_public_enquiry(p_owner uuid,p_key uuid,p_payload jsonb) returns jsonb language plpgsql security definer set search_path=leo,public,pg_temp as $$
declare existing leo.public_requests; contact uuid; result uuid; fingerprint text:=md5(p_payload::text);
begin
 if not exists(select 1 from public.profiles where id=p_owner and role in('owner','sales'))then raise exception 'Enquiry routing is not configured';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_key::text,0));
 select * into existing from leo.public_requests where key=p_key;
 if found then
 if existing.fingerprint<>fingerprint then raise exception 'Retry key already used';end if;
 return jsonb_build_object('id',existing.result_id,'existing',true);end if;
 if length(trim(coalesce(p_payload->>'name','')))=0 or length(coalesce(p_payload->>'message',''))<1 then raise exception 'Contact details and message required';end if;
 insert into leo.contacts(name,email,phone,timezone,locale)values(p_payload->>'name',p_payload->>'email',p_payload->>'phone',p_payload->>'timezone',p_payload->>'locale')returning id into contact;
 insert into leo.enquiries(contact_id,owner_id,interest,next_action,channel)values(contact,p_owner,left((p_payload->>'interest')||E'\n'||(p_payload->>'message'),2500),'Review website enquiry and arrange a response','website')returning id into result;
 insert into leo.public_requests values(p_key,fingerprint,result,now());
 insert into leo.audit_events(actor_id,action,record_id)values(p_owner,'enquiry.website_received',result);
 insert into leo.notification_outbox(kind,record_id,payload) values('enquiry.created',result,jsonb_build_object('owner_id',p_owner));
 return jsonb_build_object('id',result,'existing',false);
end $$;
create function public.leo_content_workspace(p_actor uuid,p_action text default 'list',p_payload jsonb default '{}')returns jsonb language plpgsql security definer set search_path=leo,public,pg_temp as $$
declare c leo.content_items;target text;rev integer;
begin
 if not leo.permitted(p_actor,array['editor','publisher']::public.app_role[])then raise exception 'Content access required';end if;
 if p_action='list' then return jsonb_build_object('history',coalesce((select jsonb_agg(to_jsonb(h)) from(select content_id,revision,snapshot->>'title' title,snapshot->>'state' state,created_at from leo.content_revisions order by created_at desc limit 500)h),'[]'::jsonb),'items',coalesce((select jsonb_agg(to_jsonb(x) order by updated_at desc)from(select * from leo.content_items order by updated_at desc limit 100)x),'[]'::jsonb),'reviews',coalesce((select jsonb_agg(to_jsonb(r) order by created_at desc)from(select * from leo.reviews order by created_at desc limit 100)r),'[]'::jsonb));end if;
 if p_action='review.moderate' then
 if not leo.permitted(p_actor,array['publisher']::public.app_role[])then raise exception 'Publisher required';end if;
 if p_payload->>'state' not in('published','rejected') then raise exception 'Invalid moderation state';end if;
 update leo.reviews set state=p_payload->>'state',moderated_by=p_actor where id=(p_payload->>'id')::uuid;
 if not found then raise exception 'Review not found';end if;
 insert into leo.audit_events(actor_id,action,record_id)values(p_actor,'review.'||(p_payload->>'state'),(p_payload->>'id')::uuid);
 return jsonb_build_object('saved',true);end if;
 if p_action='create' then
 insert into leo.content_items(kind,slug,title,summary,body,destination,updated_by)values(p_payload->>'kind',p_payload->>'slug',p_payload->>'title',coalesce(p_payload->>'summary',''),coalesce(p_payload->>'body',''),p_payload->>'destination',p_actor)returning * into c;
 elsif p_action in('edit','transition','restore') then
 select * into c from leo.content_items where id=(p_payload->>'id')::uuid for update;
 if not found then raise exception 'Content not found';end if;
 if c.revision<>(p_payload->>'revision')::integer then raise exception 'Content changed. Refresh before saving.';end if;
 if p_action='edit' then
 if c.state not in('draft','review')then raise exception 'Return content to draft before editing';end if;
 update leo.content_items set title=p_payload->>'title',summary=p_payload->>'summary',body=p_payload->>'body',destination=p_payload->>'destination',state='draft',revision=revision+1,updated_by=p_actor,updated_at=now()where id=c.id returning * into c;
 elsif p_action='transition' then
 target:=p_payload->>'state';
 if target in('published','archived')or c.state in('published','archived') then
 if not leo.permitted(p_actor,array['publisher']::public.app_role[])then raise exception 'Publisher required';end if;end if;
 if not ((c.state='draft' and target='review')or(c.state='review' and target in('draft','published'))or(c.state='published' and target in('draft','archived'))or(c.state='archived' and target='draft'))then raise exception 'Invalid content transition';end if;
 if target='published' and coalesce((p_payload->>'previewed')::boolean,false)=false then raise exception 'Preview required';end if;
 update leo.content_items set state=target,starts_at=nullif(p_payload->>'starts_at','')::timestamptz,expires_at=nullif(p_payload->>'expires_at','')::timestamptz,revision=revision+1,updated_by=p_actor,updated_at=now()where id=c.id returning * into c;
 else
 if not leo.permitted(p_actor,array['publisher']::public.app_role[])then raise exception 'Publisher required';end if;
 rev:=(p_payload->>'restore_revision')::integer;
 update leo.content_items set title=r.snapshot->>'title',summary=r.snapshot->>'summary',body=r.snapshot->>'body',destination=r.snapshot->>'destination',state='draft',revision=content_items.revision+1,updated_by=p_actor,updated_at=now()from leo.content_revisions r where content_items.id=c.id and r.content_id=c.id and r.revision=rev returning content_items.* into c;
 if not found then raise exception 'Revision not found';end if;
 end if;
 else raise exception 'Unknown content action';end if;
 insert into leo.content_revisions(content_id,revision,snapshot,actor_id)values(c.id,c.revision,to_jsonb(c),p_actor);
 insert into leo.audit_events(actor_id,action,record_id)values(p_actor,'content.'||p_action,c.id);
 return to_jsonb(c);
end $$;
revoke all on function public.leo_public_content(),public.leo_public_enquiry(uuid,uuid,jsonb),public.leo_content_workspace(uuid,text,jsonb)from public,anon,authenticated;
grant execute on function public.leo_public_content(),public.leo_public_enquiry(uuid,uuid,jsonb),public.leo_content_workspace(uuid,text,jsonb)to service_role;
grant all on all tables in schema leo to service_role;
grant usage,select on all sequences in schema leo to service_role;
