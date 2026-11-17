begin;
insert into auth.users(id)values('40000000-0000-4000-8000-000000000001'),('40000000-0000-4000-8000-000000000002'),('40000000-0000-4000-8000-000000000003');
insert into public.profiles(id,display_name,role)values('40000000-0000-4000-8000-000000000001','Synthetic owner','owner'),('40000000-0000-4000-8000-000000000002','Synthetic customer A','customer'),('40000000-0000-4000-8000-000000000003','Synthetic customer B','customer');
do $$
declare actor uuid:='40000000-0000-4000-8000-000000000001';ca uuid:='40000000-0000-4000-8000-000000000002';cb uuid:='40000000-0000-4000-8000-000000000003';e jsonb;q jsonb;v uuid;booking jsonb;contact uuid;dep uuid;pack uuid;sc jsonb;key uuid:=gen_random_uuid();
begin
 insert into leo.packages(slug,title)values('customer-test','Customer test')returning id into pack;
 insert into leo.departures(package_id,coordinator_id,starts_at,capacity,verified_supply)values(pack,actor,now()-interval '2 days',10,true)returning id into dep;
 e:=public.leo_command(actor,gen_random_uuid(),'enquiry.create','{"name":"Customer A","email":"a@example.com","phone":"","timezone":"Asia/Kolkata","locale":"en","interest":"Synthetic test","next_action":"Quote"}');
 select contact_id into contact from leo.enquiries where id=(e->>'id')::uuid;
 q:=public.leo_command(actor,gen_random_uuid(),'quote.create',jsonb_build_object('enquiry_id',e->>'id','kind','tour','departure_id',dep,'total_minor',10000,'currency','INR','people',2,'expires_at','2099-01-01T00:00:00Z','scope','Synthetic confirmed scope'));
 select id into v from leo.quote_versions where quote_id=(q->>'id')::uuid;
 booking:=public.leo_command(actor,gen_random_uuid(),'quote.accept',jsonb_build_object('id',q->>'id','version_id',v,'acceptance_note','Recorded synthetic acceptance'));
 perform public.leo_people(actor,'link',jsonb_build_object('profile_id',ca,'contact_id',contact));
 if jsonb_array_length(public.leo_customer_workspace(ca)->'bookings')<>1 or jsonb_array_length(public.leo_customer_workspace(cb)->'bookings')<>0 then raise exception 'Customer ownership failed';end if;
 begin
 perform public.leo_customer_workspace(cb,'support.create',jsonb_build_object('id',booking->>'id','kind','tour','subject','Forbidden','priority','normal'),gen_random_uuid());raise exception 'Cross-customer support allowed';
 exception when raise_exception then if sqlerrm='Cross-customer support allowed' then raise;end if;end;
 sc:=public.leo_customer_workspace(ca,'support.create',jsonb_build_object('id',booking->>'id','kind','tour','subject','Synthetic case','priority','normal'),key);
 if sc<>public.leo_customer_workspace(ca,'support.create',jsonb_build_object('id',booking->>'id','kind','tour','subject','Synthetic case','priority','normal'),key)then raise exception 'Case retry duplicated';end if;
 perform public.leo_support(actor,'reply',jsonb_build_object('id',sc->>'id','body','Synthetic staff reply'),gen_random_uuid());
 if jsonb_array_length(public.leo_customer_workspace(ca)->'cases'->0->'messages')<>1 then raise exception 'Reply missing';end if;
 perform public.leo_support(actor,'resolve',jsonb_build_object('id',sc->>'id'),gen_random_uuid());
 begin
 perform public.leo_customer_workspace(ca,'support.reply',jsonb_build_object('id',sc->>'id','body','Should fail'),gen_random_uuid());raise exception 'Resolved reply allowed';
 exception when raise_exception then if sqlerrm='Resolved reply allowed' then raise;end if;end;
 perform public.leo_customer_workspace(ca,'review',jsonb_build_object('id',booking->>'id','kind','tour','display_name','Synthetic A','rating',5,'body','Synthetic feedback only'),gen_random_uuid());
 if jsonb_array_length(public.leo_public_content()->'reviews')<>0 then raise exception 'Unmoderated review leaked';end if;
 perform public.leo_people(actor,'unlink',jsonb_build_object('profile_id',ca,'contact_id',contact));
 if jsonb_array_length(public.leo_customer_workspace(ca)->'bookings')<>0 then raise exception 'Revocation failed';end if;
 begin perform public.leo_people(cb,'link',jsonb_build_object('profile_id',cb,'contact_id',contact));raise exception 'Customer granted access';exception when raise_exception then if sqlerrm='Customer granted access' then raise;end if;end;
end $$;
rollback;
