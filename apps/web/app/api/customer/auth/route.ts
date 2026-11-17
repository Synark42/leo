import { NextRequest } from "next/server";
import { z } from "zod";
import { customer, customerClient } from "../../../../lib/customer-server";
import {
  ChatError,
  checkOrigin,
  cookieOptions,
  failure,
  jsonBody,
  limit,
  reply,
} from "../../../../lib/chat-server";
export async function GET(r: NextRequest) {
  try {
    return reply({ user: await customer(r) });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(r: NextRequest) {
  try {
    limit(r, "customer-login", 8);
    const parsed = z
      .object({
        email: z.email().max(200),
        password: z.string().min(1).max(1000),
      })
      .strict()
      .safeParse(await jsonBody(r));
    if (!parsed.success) throw new ChatError("Enter your email and password.");
    const { data, error } = await customerClient().auth.signInWithPassword(
      parsed.data,
    );
    if (error || !data.session)
      throw new ChatError(
        "Unable to sign in. Check your credentials or contact Leo.",
        401,
      );
    const user = await customer(
      new NextRequest(r.url, {
        headers: { cookie: `leo-customer=${data.session.access_token}` },
      }),
    );
    const res = reply({ user });
    res.cookies.set(
      "leo-customer",
      data.session.access_token,
      cookieOptions(Math.min(data.session.expires_in, 3600)),
    );
    return res;
  } catch (e) {
    return failure(e);
  }
}
export async function DELETE(r: NextRequest) {
  try {
    checkOrigin(r);
    const token = r.cookies.get("leo-customer")?.value;
    if (token) {
      const client = customerClient();
      await client.auth.admin.signOut(token, "local");
    }
    const res = reply({ signedOut: true });
    res.cookies.set("leo-customer", "", cookieOptions(0));
    return res;
  } catch (e) {
    return failure(e);
  }
}
