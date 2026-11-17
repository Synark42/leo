export type Money = { minor: number; currency: string };
export function money(minor: number, currency = 'INR'): Money {
  if (!Number.isSafeInteger(minor)) throw new Error('Money must be a safe integer in minor units');
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error('Use an ISO currency code');
  return { minor, currency };
}
export function balance(confirmed: Money, collected: Money, refunded: Money): Money {
  if (confirmed.currency !== collected.currency || collected.currency !== refunded.currency) throw new Error('Currency mismatch');
  return money(confirmed.minor - collected.minor + refunded.minor, confirmed.currency);
}
export function availableSeats(capacity: number, confirmed: number, holds: { seats: number; expiresAt: string }[], now: Date): number {
  for (const n of [capacity, confirmed, ...holds.map(h => h.seats)]) if (!Number.isSafeInteger(n) || n < 0) throw new Error('Invalid seat count');
  const held = holds.reduce((sum, h) => {
    const expires = Date.parse(h.expiresAt);
    if (!Number.isFinite(expires)) throw new Error('Invalid hold expiry');
    return sum + (expires > now.getTime() ? h.seats : 0);
  }, 0);
  return Math.max(0, capacity - confirmed - held);
}
export type ContentState = 'draft' | 'review' | 'published' | 'archived';
export function canTransitionContent(from: ContentState, to: ContentState, publisher: boolean): boolean {
  const transitions: Record<ContentState, ContentState[]> = {draft:['review'], review:['draft','published'], published:['archived'], archived:['draft']};
  return transitions[from].includes(to) && (to !== 'published' && from !== 'published' || publisher);
}
export function canApproveAdjustment(requestedBy: string, approvedBy: string, role: string): boolean {
  return requestedBy !== approvedBy && role === 'finance';
}
export type AcceptableQuote = { id: string; customer: string; kind: string; version: number; expires: string; seats: number };
export function quoteAcceptanceError(quote: AcceptableQuote, versions: AcceptableQuote[], remainingSeats: number, now: Date): string | null {
  if (!Number.isFinite(Date.parse(quote.expires)) || Date.parse(quote.expires) <= now.getTime()) return 'This quote has expired. Create a new version.';
  if (versions.some(x => x.customer.toLowerCase() === quote.customer.toLowerCase() && x.kind === quote.kind && x.version > quote.version)) return 'A newer quote exists. Only the latest version may be accepted.';
  if (quote.kind === 'tour' && (!Number.isInteger(quote.seats) || quote.seats < 1 || quote.seats > remainingSeats)) return `Only ${remainingSeats} pilot seats remain.`;
  return null;
}
