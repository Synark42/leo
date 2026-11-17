import { serverTransport } from "./supabase-server";
import { createClient } from "@supabase/supabase-js";
import { NextRequest } from "next/server";
import { ChatError, config, db } from "./chat-server";
export function customerClient() {
  const c = config();
  return createClient(c.url, c.anon, {
    auth: { persistSession: false, autoRefreshToken: false },
    realtime: { transport: serverTransport },
  });
}
export async function customer(request: NextRequest) {
  const token = request.cookies.get("leo-customer")?.value;
  if (!token) throw new ChatError("Please sign in to see your journeys.", 401);
  const { data, error } = await customerClient().auth.getUser(token);
  if (error || !data.user)
    throw new ChatError("Your session expired. Please sign in again.", 401);
  const rows = await db<{ id: string; role: string; display_name: string }[]>(
    `profiles?id=eq.${encodeURIComponent(data.user.id)}&select=id,role,display_name`,
  );
  if (rows[0]?.role !== "customer")
    throw new ChatError("A customer account is required.", 403);
  return rows[0];
}
