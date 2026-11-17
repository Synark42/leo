import { NextRequest } from "next/server";
import { z } from "zod";
import { adminUser, operationsRpc } from "../../../lib/admin-server";
import { ChatError, failure, jsonBody, reply } from "../../../lib/chat-server";
export async function GET(r: NextRequest) {
  try {
    const u = await adminUser(r);
    return reply(await operationsRpc("leo_people", { p_actor: u.id }));
  } catch (e) {
    return failure(e);
  }
}
export async function POST(r: NextRequest) {
  try {
    const u = await adminUser(r);
    const body = z
      .object({
        action: z.enum(["link", "unlink"]),
        payload: z
          .object({ profile_id: z.uuid(), contact_id: z.uuid() })
          .strict(),
      })
      .strict()
      .safeParse(await jsonBody(r));
    if (!body.success)
      throw new ChatError("Choose a customer account and contact record.");
    return reply(
      await operationsRpc("leo_people", {
        p_actor: u.id,
        p_action: body.data.action,
        p_payload: body.data.payload,
      }),
    );
  } catch (e) {
    return failure(e);
  }
}
