import { NextRequest } from "next/server";
import { adminUser, operationsRpc } from "../../../lib/admin-server";
import {
  ChatError,
  failure,
  jsonBody,
  limit,
  reply,
} from "../../../lib/chat-server";
import {
  commandSchema,
  modules,
} from "../../../../../packages/domain/src/commands";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  try {
    const user = await adminUser(request);
    limit(request, "workspace-read", 100);
    const p = request.nextUrl.searchParams,
      module = p.get("module") || "overview";
    if (!modules.includes(module as (typeof modules)[number]))
      throw new ChatError("Unknown workspace module.");
    const page = Number(p.get("page") || 0),
      size = Number(p.get("size") || 25),
      search = (p.get("search") || "").trim();
    if (
      !Number.isInteger(page) ||
      page < 0 ||
      !Number.isInteger(size) ||
      size < 1 ||
      size > 100 ||
      page * size > 100000 ||
      search.length > 120
    )
      throw new ChatError("Invalid filters.");
    const data = await operationsRpc("leo_workspace", {
      p_actor: user.id,
      p_module: module,
      p_limit: size,
      p_offset: page * size,
      p_search: search,
    });
    return reply({ user, data });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: NextRequest) {
  try {
    const body = await jsonBody(request);
    const user = await adminUser(request);
    limit(request, "workspace-write", 30);
    const command = commandSchema.safeParse(body);
    if (!command.success)
      throw new ChatError(
        command.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .slice(0, 3)
          .join("; "),
      );
    const { key, action, payload } = command.data;
    const data = await operationsRpc("leo_command", {
      p_actor: user.id,
      p_key: key,
      p_action: action,
      p_payload: payload,
    });
    return reply({ data });
  } catch (e) {
    return failure(e);
  }
}
