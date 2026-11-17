-- Shared published catalogue. Departures continue referencing these same package IDs.
alter table leo.packages add column region text not null default 'India';
alter table leo.packages add column tag text not null default 'THOUGHTFUL JOURNEYS';
alter table leo.packages add column duration_days integer not null default 1 check(duration_days between 1 and 365);
alter table leo.packages add column price_minor bigint not null default 0 check(price_minor between 0 and 9007199254740991);
alter table leo.packages add column currency text not null default 'INR' check(currency in('INR','USD','EUR','AED'));
alter table leo.packages add column group_style text not null default 'Private journey';
alter table leo.packages add column description text not null default '';
alter table leo.packages add column image_url text not null default '' check(image_url=''or image_url ~ '^https://images.unsplash.com/');
alter table leo.packages add column revision integer not null default 1;
alter table leo.packages add column updated_at timestamptz not null default now();
create table leo.package_revisions(id bigint generated always as identity primary key,package_id uuid not null references leo.packages(id),revision integer not null,snapshot jsonb not null,actor_id uuid not null references public.profiles(id),created_at timestamptz not null default now(),unique(package_id,revision));
alter table leo.package_revisions enable row level security;
create trigger package_revision_immutable before update or delete on leo.package_revisions for each row execute function leo.reject_mutation();
create function public.leo_catalogue(p_actor uuid default null,p_action text default 'public',p_payload jsonb default '{}')returns jsonb language plpgsql security definer set search_path=leo,public,pg_temp as $$
declare item leo.packages;target text;
begin
 if p_action='public' then return jsonb_build_object('packages',coalesce((select jsonb_agg(to_jsonb(p)order by updated_at desc)from leo.packages p where state='published'),'[]'::jsonb));end if;
 if not leo.permitted(p_actor,array['editor','publisher']::public.app_role[])then raise exception 'Content access required';end if;
 if p_action='list' then return jsonb_build_object('packages',coalesce((select jsonb_agg(to_jsonb(p)order by updated_at desc)from leo.packages p),'[]'::jsonb));end if;
 if p_action='create' then insert into leo.packages(slug,title)values(p_payload->>'slug',p_payload->>'title')returning * into item;
 else
 select * into item from leo.packages where id=(p_payload->>'id')::uuid for update;
 if not found then raise exception 'Package not found';end if;
 if item.revision<>(p_payload->>'revision')::integer then raise exception 'Package changed. Refresh first.';end if;
 if p_action='edit' then
 if item.state not in('draft','review')then raise exception 'Return package to draft before editing';end if;
 update leo.packages set title=p_payload->>'title',region=p_payload->>'region',tag=p_payload->>'tag',duration_days=(p_payload->>'duration_days')::integer,price_minor=(p_payload->>'price_minor')::bigint,currency=p_payload->>'currency',group_style=p_payload->>'group_style',description=p_payload->>'description',image_url=p_payload->>'image_url',state='draft',revision=revision+1,updated_at=now()where id=item.id returning * into item;
 elsif p_action='transition' then
 target:=p_payload->>'state';
 if target in('published','archived')or item.state in('published','archived') then if not leo.permitted(p_actor,array['publisher']::public.app_role[])then raise exception 'Publisher required';end if;end if;
 if not ((item.state='draft'and target='review')or(item.state='review'and target in('draft','published'))or(item.state='published'and target in('draft','archived'))or(item.state='archived'and target='draft'))then raise exception 'Invalid package transition';end if;
 if target='published'and(coalesce((p_payload->>'previewed')::boolean,false)=false or length(item.description)<20)then raise exception 'Preview and package description required';end if;
 update leo.packages set state=target,revision=revision+1,updated_at=now()where id=item.id returning * into item;
 else raise exception 'Unknown catalogue action';end if;end if;
 insert into leo.package_revisions(package_id,revision,snapshot,actor_id)values(item.id,item.revision,to_jsonb(item),p_actor);
 insert into leo.audit_events(actor_id,action,record_id)values(p_actor,'package.'||p_action,item.id);
 return to_jsonb(item);
end $$;
revoke all on function public.leo_catalogue(uuid,text,jsonb)from public,anon,authenticated;
grant execute on function public.leo_catalogue(uuid,text,jsonb)to service_role;
revoke all on leo.package_revisions from anon,authenticated;
grant all on leo.package_revisions to service_role;
grant usage,select on sequence leo.package_revisions_id_seq to service_role;
