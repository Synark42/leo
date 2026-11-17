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
const destination = z
  .string()
  .max(300)
  .regex(/^\/[^/]/)
  .refine((v) => !/[\\\u0000-\u001f]/.test(v));
const fields = {
  title: z.string().trim().min(1).max(200),
  summary: z.string().max(600),
  body: z.string().max(8000),
  destination,
};
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    payload: z
      .object({
        ...fields,
        kind: z.enum(["story", "banner"]),
        slug: z.string().regex(/^[a-z0-9-]{1,100}$/),
      })
      .strict(),
  }),
  z.object({
    action: z.literal("edit"),
    payload: z
      .object({
        ...fields,
        id: z.uuid(),
        revision: z.number().int().positive(),
      })
      .strict(),
  }),
  z.object({
    action: z.literal("transition"),
    payload: z
      .object({
        id: z.uuid(),
        revision: z.number().int().positive(),
        state: z.enum(["draft", "review", "published", "archived"]),
        previewed: z.boolean(),
        starts_at: z.union([z.iso.datetime({ offset: true }), z.literal("")]),
        expires_at: z.union([z.iso.datetime({ offset: true }), z.literal("")]),
      })
      .strict(),
  }),
  z.object({
    action: z.literal("restore"),
    payload: z
      .object({
        id: z.uuid(),
        revision: z.number().int().positive(),
        restore_revision: z.number().int().positive(),
      })
      .strict(),
  }),
  z.object({
    action: z.literal("review.moderate"),
    payload: z
      .object({ id: z.uuid(), state: z.enum(["published", "rejected"]) })
      .strict(),
  }),
]);
export async function GET(request: NextRequest) {
  try {
    const user = await adminUser(request);
    return reply(
      await operationsRpc("leo_content_workspace", {
        p_actor: user.id,
        p_action: "list",
        p_payload: {},
      }),
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: NextRequest) {
  try {
    const user = await adminUser(request);
    limit(request, "content-write", 30);
    const parsed = schema.safeParse(await jsonBody(request));
    if (!parsed.success)
      throw new ChatError("Please check content fields and destination link.");
    return reply(
      await operationsRpc("leo_content_workspace", {
        p_actor: user.id,
        p_action: parsed.data.action,
        p_payload: parsed.data.payload,
      }),
    );
  } catch (e) {
    return failure(e);
  }
}
