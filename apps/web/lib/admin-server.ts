import { serverTransport } from "./supabase-server";
import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { ChatError, config, staff } from "./chat-server";
export async function adminUser(request: NextRequest) {
  return staff(request);
}
export async function operationsRpc(
  name:
    | "leo_workspace"
    | "leo_command"
    | "leo_public_content"
    | "leo_public_enquiry"
    | "leo_content_workspace"
    | "leo_customer_workspace"
    | "leo_people"
    | "leo_support"
    | "leo_delivery"
    | "leo_reports"
    | "leo_worklist"
    | "leo_catalogue"
    | "leo_capacity_command"
    | "leo_finance"
    | "leo_customer_quotes"
    | "leo_customer_accept_quote",
  args: Record<string, unknown>,
) {
  const c = config();
  const client = createClient(c.url, c.key, {
    auth: { persistSession: false, autoRefreshToken: false },
    realtime: { transport: serverTransport },
  });
  const { data, error } = await client.rpc(name, args);
  if (error) {
    const exposed = ["P0001", "23505", "23P01"].includes(error.code);
    throw new ChatError(
      exposed
        ? error.code === "23P01"
          ? "This staff member already has an overlapping assignment."
          : error.code === "23505"
            ? "That reference or retry key already exists. Check the existing record."
            : error.message
        : "Workspace data is unavailable. Check that all migrations have been applied.",
      exposed ? 409 : 503,
    );
  }
  return data;
}
