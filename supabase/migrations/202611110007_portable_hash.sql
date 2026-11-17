-- Supabase installs pgcrypto in extensions; plain PostgreSQL often installs it in public.
-- Use PostgreSQL's built-in SHA-256, preserving existing command fingerprints exactly.
do $$
declare definition text;
begin
 definition:=pg_get_functiondef('public.leo_command(uuid,uuid,text,jsonb)'::regprocedure);
 if position('public.digest(p_payload::text' in definition)>0 then
 definition:=replace(definition,'public.digest(p_payload::text,''sha256'')','pg_catalog.sha256(pg_catalog.convert_to(p_payload::text,''UTF8''))');
 execute definition;
 end if;
end $$;
