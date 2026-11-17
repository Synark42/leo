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
const text = (max: number) => z.string().trim().min(1).max(max),
  id = z.uuid();
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    payload: z
      .object({
        slug: z.string().regex(/^[a-z0-9-]{1,100}$/),
        title: text(200),
      })
      .strict(),
  }),
  z.object({
    action: z.literal("edit"),
    payload: z
      .object({
        id,
        revision: z.number().int().positive(),
        title: text(200),
        region: z.enum([
          "North India",
          "South India",
          "North East India",
          "International",
          "India",
        ]),
        tag: text(100),
        duration_days: z.number().int().min(1).max(365),
        price_minor: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
        currency: z.enum(["INR", "USD", "EUR", "AED"]),
        group_style: text(100),
        description: text(8000),
        image_url: z.union([
          z.literal(""),
          z
            .url()
            .max(500)
            .refine(
              (v) =>
                new URL(v).hostname === "images.unsplash.com" &&
                new URL(v).protocol === "https:",
            ),
        ]),
      })
      .strict(),
  }),
  z.object({
    action: z.literal("transition"),
    payload: z
      .object({
        id,
        revision: z.number().int().positive(),
        state: z.enum(["draft", "review", "published", "archived"]),
        previewed: z.boolean(),
      })
      .strict(),
  }),
]);
export async function GET(r: NextRequest) {
  try {
    const u = await adminUser(r);
    return reply(
      await operationsRpc("leo_catalogue", { p_actor: u.id, p_action: "list" }),
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(r: NextRequest) {
  try {
    const u = await adminUser(r);
    limit(r, "catalogue-write", 30);
    const d = schema.safeParse(await jsonBody(r));
    if (!d.success) throw new ChatError("Check the package fields.");
    return reply(
      await operationsRpc("leo_catalogue", {
        p_actor: u.id,
        p_action: d.data.action,
        p_payload: d.data.payload,
      }),
    );
  } catch (e) {
    return failure(e);
  }
}
