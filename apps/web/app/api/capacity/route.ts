import { NextRequest } from "next/server";
import { z } from "zod";
import { adminUser, operationsRpc } from "../../../lib/admin-server";
import { ChatError, failure, jsonBody, limit, reply } from "../../../lib/chat-server";

const id = z.uuid();
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("hold.acquire"),
    payload: z.object({
      departure_id: id,
      enquiry_id: id,
      seats: z.number().int().min(1).max(10000),
      expires_at: z.iso.datetime({ offset: true }),
    }).strict(),
    key: id,
  }).strict(),
  z.object({
    action: z.literal("hold.release"),
    payload: z.object({ hold_id: id }).strict(),
    key: id,
  }).strict(),
  z.object({
    action: z.literal("booking.cancel"),
    payload: z.object({ booking_id: id, reason: z.string().trim().min(10).max(1000) }).strict(),
    key: id,
  }).strict(),
]);

export async function POST(request: NextRequest) {
  try {
    const actor = await adminUser(request);
    limit(request, "capacity-write", 30);
    const parsed = schema.safeParse(await jsonBody(request));
    if (!parsed.success) throw new ChatError("Check the capacity action fields.");
    return reply(await operationsRpc("leo_capacity_command", {
      p_actor: actor.id,
      p_key: parsed.data.key,
      p_action: parsed.data.action,
      p_payload: parsed.data.payload,
    }));
  } catch (error) {
    return failure(error);
  }
}
