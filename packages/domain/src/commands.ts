import { z } from "zod";
const id = z.uuid(),
  text = (max: number) => z.string().trim().min(1).max(max),
  minor = z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  currency = z.enum(["INR", "EUR", "USD", "AED"]);
const version = {
  total_minor: minor,
  currency,
  people: z.number().int().min(1).max(10000),
  expires_at: z.iso.datetime({ offset: true }),
  scope: text(4000),
};
const action = <A extends string, S extends z.ZodRawShape>(name: A, shape: S) =>
  z
    .object({
      action: z.literal(name),
      key: id,
      payload: z.object(shape).strict(),
    })
    .strict();
export const commandSchema = z.discriminatedUnion("action", [
  action("enquiry.create", {
    name: text(120),
    email: z.union([z.email(), z.literal("")]),
    phone: z.string().max(30),
    timezone: text(80),
    locale: z.enum(["en", "ml", "hi", "ta", "de", "ar"]),
    interest: text(500),
    next_action: text(500),
  }),
  action("enquiry.update", {
    id,
    next_action: text(500),
    status: z.enum(["new", "contacted", "quoted", "closed"]),
  }),
  action("departure.create", {
    package_id: id,
    starts_at: z.iso.datetime({ offset: true }),
    capacity: z.number().int().min(1).max(10000),
    verified_supply: z.boolean(),
  }),
  action("quote.create", {
    enquiry_id: id,
    kind: z.enum(["tour", "event"]),
    departure_id: z.union([id, z.literal("")]),
    ...version,
  }),
  action("quote.revise", { id, ...version }),
  action("quote.accept", {
    id,
    version_id: id,
    acceptance_note: text(1000).min(10),
  }),
  action("receipt.record", {
    id,
    kind: z.enum(["tour", "event"]),
    amount_minor: minor,
    currency,
    reference: text(100),
  }),
  action("case.create", {
    contact_id: id,
    subject: text(500),
    priority: z.enum(["normal", "urgent"]),
  }),
]);
export type Command = z.infer<typeof commandSchema>;
export const modules = [
  "overview",
  "capabilities",
  "enquiries",
  "quotes",
  "departures",
  "bookings",
  "events",
  "receipts",
  "support",
  "audit",
  "packages",
] as const;
export function parseMinor(value: string): number {
  if (!/^\d+(\.\d{1,2})?$/.test(value.trim()))
    throw new Error("Enter a positive amount with at most two decimals.");
  const [whole, fraction = ""] = value.trim().split(".");
  const n = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  if (n <= 0n || n > BigInt(Number.MAX_SAFE_INTEGER))
    throw new Error("Amount is outside the supported range.");
  return Number(n);
}
