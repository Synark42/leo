-- Synthetic integration checks; run only on a disposable database. Transaction rolls back fixtures.
begin;
insert into auth.users(id) values('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000003');
insert into public.profiles(id,display_name,role) values('00000000-0000-0000-0000-000000000001','Agent A','sales'),('00000000-0000-0000-0000-000000000002','Agent B','sales'),('00000000-0000-0000-0000-000000000003','Customer','customer');
insert into public.chat_sessions(id,token_hash,name,phone,interest,people) values('00000000-0000-0000-0000-000000000100','synthetic-token-hash','Demo Traveller','+91 90000 00000','Spiti pilot',2);
select public.chat_agent_action('00000000-0000-0000-0000-000000000100','00000000-0000-0000-0000-000000000001','claim');
select public.chat_agent_action('00000000-0000-0000-0000-000000000100','00000000-0000-0000-0000-000000000001','claim');
do $$ begin
 if (select count(*) from public.chat_messages where sender='system')<>1 then raise exception 'Repeated claim duplicated join'; end if;
 begin perform public.chat_agent_action('00000000-0000-0000-0000-000000000100','00000000-0000-0000-0000-000000000002','claim'); raise exception 'TEST FAILED: another agent claimed'; exception when others then if sqlerrm like 'TEST FAILED:%' then raise; end if; end;
 begin perform public.chat_agent_action('00000000-0000-0000-0000-000000000100','00000000-0000-0000-0000-000000000003','claim'); raise exception 'TEST FAILED: customer claimed'; exception when others then if sqlerrm like 'TEST FAILED:%' then raise; end if; end;
 begin perform public.chat_agent_action('00000000-0000-0000-0000-000000000100','00000000-0000-0000-0000-000000000002','reply','00000000-0000-0000-0000-000000000200','Wrong agent'); raise exception 'TEST FAILED: unassigned agent replied'; exception when others then if sqlerrm like 'TEST FAILED:%' then raise; end if; end;
end $$;
select public.chat_agent_action('00000000-0000-0000-0000-000000000100','00000000-0000-0000-0000-000000000001','reply','00000000-0000-0000-0000-000000000201','Hello from Agent A');
select public.chat_agent_action('00000000-0000-0000-0000-000000000100','00000000-0000-0000-0000-000000000001','reply','00000000-0000-0000-0000-000000000201','Hello from Agent A');
select public.chat_customer_message('synthetic-token-hash','00000000-0000-0000-0000-000000000202','Hello from customer');
select public.chat_customer_message('synthetic-token-hash','00000000-0000-0000-0000-000000000202','Hello from customer');
do $$ begin
 if (select count(*) from public.chat_messages where sender='agent')<>1 or (select count(*) from public.chat_messages where sender='customer')<>1 then raise exception 'Duplicate message effect'; end if;
 begin perform public.chat_customer_message('wrong-token','00000000-0000-0000-0000-000000000203','Wrong customer'); raise exception 'TEST FAILED: wrong token accepted'; exception when others then if sqlerrm like 'TEST FAILED:%' then raise; end if; end;
 begin perform public.chat_customer_message('synthetic-token-hash','00000000-0000-0000-0000-000000000202','Changed replay'); raise exception 'TEST FAILED: changed replay accepted'; exception when others then if sqlerrm like 'TEST FAILED:%' then raise; end if; end;
 if has_table_privilege('anon','public.chat_sessions','SELECT') or has_table_privilege('authenticated','public.chat_messages','INSERT') then raise exception 'Browser table grants exposed'; end if;
 if has_function_privilege('authenticated','public.chat_agent_action(uuid,uuid,text,uuid,text)','EXECUTE') or has_function_privilege('anon','public.chat_customer_message(text,uuid,text)','EXECUTE') then raise exception 'Browser RPC grants exposed'; end if;
end $$;
select public.chat_agent_action('00000000-0000-0000-0000-000000000100','00000000-0000-0000-0000-000000000001','close');
do $$ begin
 begin perform public.chat_customer_message('synthetic-token-hash','00000000-0000-0000-0000-000000000204','After closure'); raise exception 'TEST FAILED: closed chat accepted message'; exception when others then if sqlerrm like 'TEST FAILED:%' then raise; end if; end;
 update public.chat_sessions set expires_at=now()-interval '1 second' where id='00000000-0000-0000-0000-000000000100';
 begin perform public.chat_customer_message('synthetic-token-hash','00000000-0000-0000-0000-000000000205','After expiry'); raise exception 'TEST FAILED: expired chat accepted message'; exception when others then if sqlerrm like 'TEST FAILED:%' then raise; end if; end;
 raise notice 'Live chat integration checks passed';
end $$;
rollback;
