begin;
insert into auth.users(id)values('30000000-0000-4000-8000-000000000001'),('30000000-0000-4000-8000-000000000002'),('30000000-0000-4000-8000-000000000003');
insert into public.profiles(id,display_name,role)values('30000000-0000-4000-8000-000000000001','Synthetic publisher','publisher'),('30000000-0000-4000-8000-000000000002','Synthetic editor','editor'),('30000000-0000-4000-8000-000000000003','Synthetic sales','sales');
do $$
declare c jsonb;r jsonb;e jsonb;key uuid:=gen_random_uuid();payload jsonb:='{"name":"Synthetic Visitor","email":"visitor@example.com","phone":"","timezone":"Asia/Kolkata","locale":"en","interest":"Rafting","message":"Synthetic test only"}';
begin
 c:=public.leo_content_workspace('30000000-0000-4000-8000-000000000002','create','{"kind":"story","slug":"synthetic-story","title":"Synthetic Story","summary":"Test","body":"Only synthetic content","destination":"/#journeys"}');
 if jsonb_array_length(public.leo_public_content()->'stories')<>0 then raise exception 'Draft leaked';end if;
 c:=public.leo_content_workspace('30000000-0000-4000-8000-000000000002','transition',jsonb_build_object('id',c->>'id','revision',1,'state','review'));
 begin
 perform public.leo_content_workspace('30000000-0000-4000-8000-000000000002','transition',jsonb_build_object('id',c->>'id','revision',2,'state','published','previewed',true));raise exception 'Editor published';
 exception when raise_exception then if sqlerrm='Editor published' then raise;end if;end;
 c:=public.leo_content_workspace('30000000-0000-4000-8000-000000000001','transition',jsonb_build_object('id',c->>'id','revision',2,'state','published','previewed',true));
 if jsonb_array_length(public.leo_public_content()->'stories')<>1 then raise exception 'Published story missing';end if;
 c:=public.leo_content_workspace('30000000-0000-4000-8000-000000000001','transition',jsonb_build_object('id',c->>'id','revision',3,'state','archived'));
 if jsonb_array_length(public.leo_public_content()->'stories')<>0 then raise exception 'Archived leaked';end if;
 e:=public.leo_public_enquiry('30000000-0000-4000-8000-000000000003',key,payload);
 r:=public.leo_public_enquiry('30000000-0000-4000-8000-000000000003',key,payload);
 if e->>'id'<>r->>'id' then raise exception 'Duplicate public enquiry';end if;
 if not exists(select 1 from leo.enquiries where id=(e->>'id')::uuid and channel='website' and owner_id='30000000-0000-4000-8000-000000000003')then raise exception 'Routing failed';end if;
 if has_function_privilege('anon','public.leo_public_enquiry(uuid,uuid,jsonb)','execute')then raise exception 'Direct mutation exposed';end if;
end $$;
rollback;
