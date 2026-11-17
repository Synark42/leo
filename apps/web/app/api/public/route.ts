import { NextRequest } from "next/server";
import { z } from "zod";
import { operationsRpc } from "../../../lib/admin-server";
import {
  ChatError,
  failure,
  jsonBody,
  limit,
  reply,
} from "../../../lib/chat-server";
const enquiry = z
  .object({
    key: z.uuid(),
    name: z.string().trim().min(1).max(120),
    email: z.email().max(200),
    phone: z.string().max(30),
    interest: z.string().trim().min(1).max(500),
    message: z.string().trim().min(1).max(2000),
    locale: z.enum(["en", "ml", "hi", "ta", "de", "ar"]),
    timezone: z
      .string()
      .max(80)
      .refine((v) => {
        try {
          new Intl.DateTimeFormat("en", { timeZone: v });
          return true;
        } catch {
          return false;
        }
      }),
    consent: z.literal(true),
  })
  .strict();
export async function GET() {
  try {
    const [content, catalogue] = await Promise.all([
      operationsRpc("leo_public_content", {}),
      operationsRpc("leo_catalogue", {}),
    ]);
    return reply({ ...content, ...catalogue });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: NextRequest) {
  try {
    limit(request, "public-enquiry", 5);
    const input = enquiry.safeParse(await jsonBody(request));
    if (!input.success)
      throw new ChatError(
        "Please check your contact details, message and consent.",
      );
    const owner = process.env.LEO_ENQUIRY_OWNER_ID;
    if (!owner || !z.uuid().safeParse(owner).success)
      throw new ChatError(
        "Online enquiries are not connected yet. Please contact Leo using WhatsApp.",
        503,
      );
    const { key, consent, ...payload } = input.data;
    void consent;
    return reply(
      await operationsRpc("leo_public_enquiry", {
        p_owner: owner,
        p_key: key,
        p_payload: payload,
      }),
    );
  } catch (e) {
    return failure(e);
  }
}
