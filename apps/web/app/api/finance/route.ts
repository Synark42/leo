import { NextRequest } from "next/server";
import { z } from "zod";
import { adminUser, operationsRpc } from "../../../lib/admin-server";
import { ChatError, failure, jsonBody, limit, reply } from "../../../lib/chat-server";

const id = z.uuid();
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("refund.request"),
    key: id,
    payload: z.object({
      id,
      kind: z.enum(["tour", "event"]),
      amount_minor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
      currency: z.enum(["INR", "USD", "EUR", "AED"]),
      reason: z.string().trim().min(10).max(1000),
    }).strict(),
  }).strict(),
  z.object({
    action: z.enum(["refund.approve", "refund.reject"]),
    key: id,
    payload: z.object({ id }).strict(),
  }).strict(),
]);

export async function GET(request: NextRequest) {
  try {
    const actor = await adminUser(request);
    return reply(await operationsRpc("leo_finance", { p_actor: actor.id }));
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const actor = await adminUser(request);
    limit(request, "finance-write", 30);
    const parsed = schema.safeParse(await jsonBody(request));
    if (!parsed.success) throw new ChatError("Check the refund fields.");
    return reply(await operationsRpc("leo_finance", {
      p_actor: actor.id,
      p_key: parsed.data.key,
      p_action: parsed.data.action,
      p_payload: parsed.data.payload,
    }));
  } catch (error) {
    return failure(error);
  }
}
