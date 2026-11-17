-- Index the new record ownership and queue paths; avoid indexing free-text bodies.
create index content_publication_queue on leo.content_items(kind,state,updated_at desc);
create index package_publication_queue on leo.packages(state,updated_at desc);
create index support_message_thread on leo.support_messages(case_id,created_at,id);
create index task_departure_due on leo.project_tasks(departure_id,due_at)where departure_id is not null;
create index assignment_project_scope on leo.staff_assignments(project_id,profile_id,ends_at)where project_id is not null;
create index assignment_departure_scope on leo.staff_assignments(departure_id,profile_id,ends_at)where departure_id is not null;
create index guest_project_scope on leo.guests(project_id)where project_id is not null;
create index guest_departure_scope on leo.guests(departure_id)where departure_id is not null;
create index cost_project_scope on leo.supplier_costs(project_id,created_at desc)where project_id is not null;
create index cost_departure_scope on leo.supplier_costs(departure_id,created_at desc)where departure_id is not null;
create index incident_project_history on leo.incidents(project_id,created_at desc)where project_id is not null;
create index incident_departure_history on leo.incidents(departure_id,created_at desc)where departure_id is not null;
