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
const id = z.uuid(),
  text = (max: number) => z.string().trim().min(1).max(max),
  date = z.iso.datetime({ offset: true });
const action = <A extends string, S extends z.ZodRawShape>(name: A, shape: S) =>
  z.object({ action: z.literal(name), payload: z.object(shape).strict() });
const commands = z.discriminatedUnion("action", [
  action("task.create", {
    title: text(200),
    due_at: z.union([date, z.literal("")]),
  }),
  action("task.complete", { id }),
  action("staff.assign", { profile_id: id, starts_at: date, ends_at: date }),
  action("guest.create", { name: text(120) }),
  action("checkin", { id }),
  action("incident", { body: text(2000) }),
  action("supplier.create", { name: text(200), service: text(500) }),
  action("cost.record", {
    supplier_id: id,
    reference: text(100),
    kind: z.enum(["commitment", "actual"]),
    amount_minor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    currency: z.enum(["INR", "USD", "EUR", "AED"]),
  }),
]);
export async function GET(r: NextRequest) {
  try {
    const u = await adminUser(r);
    const p = r.nextUrl.searchParams;
    if (!p.get("id"))
      return reply(await operationsRpc("leo_worklist", { p_actor: u.id }));
    const target = z
      .object({ kind: z.enum(["tour", "event"]), id })
      .safeParse({ kind: p.get("kind"), id: p.get("id") });
    if (!target.success) throw new ChatError("Select a project.");
    return reply(
      await operationsRpc("leo_delivery", {
        p_actor: u.id,
        p_kind: target.data.kind,
        p_id: target.data.id,
      }),
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(r: NextRequest) {
  try {
    const u = await adminUser(r);
    limit(r, "delivery-write", 60);
    const body = await jsonBody(r);
    const base = z
      .object({
        key: id,
        kind: z.enum(["tour", "event"]),
        id,
        command: commands,
      })
      .strict()
      .safeParse(body);
    if (!base.success)
      throw new ChatError("Check project details and required fields.");
    const b = base.data;
    return reply(
      await operationsRpc("leo_delivery", {
        p_actor: u.id,
        p_kind: b.kind,
        p_id: b.id,
        p_action: b.command.action,
        p_payload: b.command.payload,
        p_key: b.key,
      }),
    );
  } catch (e) {
    return failure(e);
  }
}
