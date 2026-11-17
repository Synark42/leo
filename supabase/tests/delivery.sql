begin;
insert into auth.users(id)values('50000000-0000-4000-8000-000000000001'),('50000000-0000-4000-8000-000000000002'),('50000000-0000-4000-8000-000000000003');
insert into public.profiles(id,display_name,role)values('50000000-0000-4000-8000-000000000001','Synthetic owner','owner'),('50000000-0000-4000-8000-000000000002','Synthetic field','field'),('50000000-0000-4000-8000-000000000003','Synthetic other field','field');
do $$
declare actor uuid:='50000000-0000-4000-8000-000000000001';field uuid:='50000000-0000-4000-8000-000000000002';other uuid:='50000000-0000-4000-8000-000000000003';dep uuid;dep2 uuid;pack uuid;guest jsonb;key uuid:=gen_random_uuid();a jsonb;b jsonb;
begin
 insert into leo.packages(slug,title)values('delivery-test','Delivery test')returning id into pack;
 insert into leo.departures(package_id,coordinator_id,starts_at,capacity)values(pack,actor,now(),20)returning id into dep;
 insert into leo.departures(package_id,coordinator_id,starts_at,capacity)values(pack,actor,now(),20)returning id into dep2;
 perform public.leo_delivery(actor,'tour',dep,'staff.assign',jsonb_build_object('profile_id',field,'starts_at',now()-interval '1 hour','ends_at',now()+interval '1 hour'),gen_random_uuid());
 begin
 perform public.leo_delivery(actor,'tour',dep2,'staff.assign',jsonb_build_object('profile_id',field,'starts_at',now(),'ends_at',now()+interval '2 hours'),gen_random_uuid());raise exception 'Staff conflict accepted';
 exception when exclusion_violation then null;end;
 guest:=public.leo_delivery(actor,'tour',dep,'guest.create','{"name":"Synthetic Guest"}',gen_random_uuid());
 if jsonb_array_length(public.leo_delivery(field,'tour',dep)->'guests')<>1 then raise exception 'Manifest unavailable';end if;
 begin perform public.leo_delivery(other,'tour',dep);raise exception 'Unassigned manifest allowed';exception when raise_exception then if sqlerrm='Unassigned manifest allowed' then raise;end if;end;
 a:=public.leo_delivery(field,'tour',dep,'checkin',guest,key);
 b:=public.leo_delivery(field,'tour',dep,'checkin',guest,gen_random_uuid());
 if a<>b or(select count(*)from leo.checkins where guest_id=(guest->>'id')::uuid)<>1 then raise exception 'Check-in duplicated';end if;
 perform public.leo_delivery(field,'tour',dep,'incident','{"body":"Synthetic incident only"}',gen_random_uuid());
 if public.leo_delivery(field,'tour',dep)->>'finance'<>'false' then raise exception 'Field finance leaked';end if;
 begin perform public.leo_reports(field);raise exception 'Field report allowed';exception when raise_exception then if sqlerrm='Field report allowed' then raise;end if;end;
 perform public.leo_reports(actor);
end $$;
rollback;
