import WebSocket from "ws";
import { createClient } from "@supabase/supabase-js";
// ws is the SDK's supported Node 20 transport. Its browser-event typings differ
// from the SDK's minimal interface; the concrete runtime transport is unchanged.
type Transport = NonNullable<
  NonNullable<Parameters<typeof createClient>[2]>["realtime"]
>["transport"];
export const serverTransport = WebSocket as unknown as Transport;
