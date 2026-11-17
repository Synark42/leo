-- A tour review opens after its scheduled duration, not merely after departure.
do $$
declare definition text;
begin
 definition:=pg_get_functiondef('public.leo_customer_workspace(uuid,text,jsonb,uuid)'::regprocedure);
 definition:=replace(definition,'select 1 from leo.departures where id=v_booking.departure_id and starts_at<now()', 'select 1 from leo.departures d join leo.packages p on p.id=d.package_id where d.id=v_booking.departure_id and d.starts_at+make_interval(days=>p.duration_days)<=now()');
 execute definition;
end $$;
