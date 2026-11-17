import { NextRequest } from "next/server";
import { z } from "zod";
import { customer } from "../../../lib/customer-server";
import { operationsRpc } from "../../../lib/admin-server";
import {
  ChatError,
  failure,
  jsonBody,
  limit,
  reply,
} from "../../../lib/chat-server";
const target = { id: z.uuid(), kind: z.enum(["tour", "event"]) };
const schema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("review"),
      key: z.uuid(),
      payload: z
        .object({
          ...target,
          display_name: z.string().trim().min(1).max(100),
          rating: z.number().int().min(1).max(5),
          body: z.string().trim().min(10).max(2000),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      action: z.literal("support.create"),
      key: z.uuid(),
      payload: z
        .object({
          ...target,
          subject: z.string().trim().min(1).max(500),
          priority: z.enum(["normal", "urgent"]),
        })
        .strict(),
    })
    .strict(),
  z
    .object({
      action: z.literal("support.reply"),
      key: z.uuid(),
      payload: z
        .object({ id: z.uuid(), body: z.string().trim().min(1).max(2000) })
        .strict(),
    })
    .strict(),
]);
export async function GET(r: NextRequest) {
  try {
    const u = await customer(r);
    return reply(
      await operationsRpc("leo_customer_workspace", { p_actor: u.id }),
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(r: NextRequest) {
  try {
    const u = await customer(r);
    limit(r, "customer-write", 20);
    const body = schema.safeParse(await jsonBody(r));
    if (!body.success)
      throw new ChatError("Please check your message and booking.");
    return reply(
      await operationsRpc("leo_customer_workspace", {
        p_actor: u.id,
        p_action: body.data.action,
        p_payload: body.data.payload,
        p_key: body.data.key,
      }),
    );
  } catch (e) {
    return failure(e);
  }
}
