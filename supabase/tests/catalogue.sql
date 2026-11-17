begin;
insert into auth.users(id)values('60000000-0000-4000-8000-000000000001'),('60000000-0000-4000-8000-000000000002');
insert into public.profiles(id,display_name,role)values('60000000-0000-4000-8000-000000000001','Synthetic publisher','publisher'),('60000000-0000-4000-8000-000000000002','Synthetic editor','editor');
do $$
declare p jsonb;pub uuid:='60000000-0000-4000-8000-000000000001';ed uuid:='60000000-0000-4000-8000-000000000002';
begin
 p:=public.leo_catalogue(ed,'create','{"slug":"synthetic-catalogue","title":"Synthetic journey"}');
 if exists(select 1 from jsonb_array_elements(public.leo_catalogue()->'packages')x where x->>'id'=p->>'id')then raise exception 'Draft package leaked';end if;
 p:=public.leo_catalogue(ed,'edit',jsonb_build_object('id',p->>'id','revision',1,'title','Synthetic journey','region','India','tag','SYNTHETIC','duration_days',3,'price_minor',10000,'currency','INR','group_style','Private','description','Synthetic description for development tests only','image_url',''));
 p:=public.leo_catalogue(ed,'transition',jsonb_build_object('id',p->>'id','revision',2,'state','review','previewed',false));
 begin perform public.leo_catalogue(ed,'transition',jsonb_build_object('id',p->>'id','revision',3,'state','published','previewed',true));raise exception 'Editor published package';exception when raise_exception then if sqlerrm='Editor published package'then raise;end if;end;
 p:=public.leo_catalogue(pub,'transition',jsonb_build_object('id',p->>'id','revision',3,'state','published','previewed',true));
 if not exists(select 1 from jsonb_array_elements(public.leo_catalogue()->'packages')x where x->>'id'=p->>'id')then raise exception 'Published package missing';end if;
end $$;
rollback;
