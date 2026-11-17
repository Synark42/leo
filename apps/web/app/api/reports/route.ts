import { NextRequest } from "next/server";
import { adminUser, operationsRpc } from "../../../lib/admin-server";
import { failure, reply } from "../../../lib/chat-server";
export async function GET(r: NextRequest) {
  try {
    const u = await adminUser(r);
    return reply(await operationsRpc("leo_reports", { p_actor: u.id }));
  } catch (e) {
    return failure(e);
  }
}
