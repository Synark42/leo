import { NextRequest } from "next/server";
import { z } from "zod";
import { adminUser, operationsRpc } from "../../../lib/admin-server";
import {
  ChatError,
  failure,
  jsonBody,
  limit,
  reply,
} from "../../../lib/chat-server";
export async function GET(r: NextRequest) {
  try {
    const u = await adminUser(r);
    return reply(await operationsRpc("leo_support", { p_actor: u.id }));
  } catch (e) {
    return failure(e);
  }
}
export async function POST(r: NextRequest) {
  try {
    const u = await adminUser(r);
    limit(r, "support-write", 30);
    const b = z
      .object({
        action: z.enum(["reply", "resolve", "reopen"]),
        key: z.uuid(),
        payload: z
          .object({
            id: z.uuid(),
            body: z.string().trim().min(1).max(2000).optional(),
          })
          .strict(),
      })
      .strict()
      .safeParse(await jsonBody(r));
    if (!b.success || (b.data.action === "reply" && !b.data.payload.body))
      throw new ChatError("Check the case and message.");
    return reply(
      await operationsRpc("leo_support", {
        p_actor: u.id,
        p_action: b.data.action,
        p_key: b.data.key,
        p_payload: b.data.payload,
      }),
    );
  } catch (e) {
    return failure(e);
  }
}
