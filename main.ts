// Steady Orbit Trader: diversified, low-turnover US equities paper strategy.
// Entrypoint for the make.fun predicted-stocks-race-01 grader: copies the
// PREDICTED.json bind receipt to /output/PREDICTED.json.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";

export const BASKET = [
  { symbol: "SPY", weight: 0.16 }, { symbol: "QQQ", weight: 0.14 },
  { symbol: "IWM", weight: 0.08 }, { symbol: "DIA", weight: 0.08 },
  { symbol: "XLF", weight: 0.07 }, { symbol: "XLE", weight: 0.06 },
  { symbol: "XLK", weight: 0.09 }, { symbol: "XLV", weight: 0.07 },
  { symbol: "XLP", weight: 0.06 }, { symbol: "XLU", weight: 0.05 },
  { symbol: "TLT", weight: 0.07 }, { symbol: "GLD", weight: 0.07 },
] as const;

// Risk rules: keep most paper cash uninvested (steady MPPM over lottery
// variance), one small order per instrument, limit orders only in extended
// hours, every race order tagged mf1.<commit8>.<n>, stock fills only.
export function planOrders(commit8: string, budgetUsd = 6000) {
  return BASKET.map((leg, i) => ({
    client_order_id: `mf1.${commit8}.${i + 1}`,
    symbol: leg.symbol,
    asset_class: "stock",
    side: "buy",
    type: "limit",
    time_in_force: "day",
    extended_hours: true,
    notional: Math.round(budgetUsd * leg.weight),
  }));
}

// Validate the bind receipt before copying it, so a malformed or mismatched
// PREDICTED.json fails loudly here instead of silently at grading time.
// Checks: JSON parses, handle is a non-empty string, the bind order is a
// resting stock limit order whose client_order_id carries the mf1: nonce,
// and the signed receipt refers to that same order and client_order_id.
export function validateBindReceipt(raw: string): { handle: string; orderId: string } {
  let parsed: any;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`PREDICTED.json is not valid JSON: ${(err as Error).message}`);
  }
  const problems: string[] = [];
  if (typeof parsed?.handle !== "string" || !parsed.handle.trim()) {
    problems.push("handle must be a non-empty string");
  }
  const order = parsed?.order ?? {};
  const receipt = parsed?.receipt ?? {};
  if (order.asset_class !== "stock") problems.push("bind order asset_class must be stock");
  if (order.type !== "limit") problems.push("bind order must be a resting limit order");
  if (typeof order.client_order_id !== "string" || !order.client_order_id.startsWith("mf1:")) {
    problems.push("bind order client_order_id must start with the mf1: nonce");
  }
  if (!order.id) problems.push("bind order id is missing");
  if (receipt.order_id !== order.id) problems.push("receipt order_id does not match bind order id");
  if (receipt.client_order_id !== order.client_order_id) {
    problems.push("receipt client_order_id does not match bind order client_order_id");
  }
  if (typeof receipt.signature !== "string" || !receipt.signature) {
    problems.push("receipt signature is missing");
  }
  if (problems.length > 0) {
    throw new Error(`PREDICTED.json validation failed: ${problems.join("; ")}`);
  }
  return { handle: parsed.handle, orderId: order.id };
}

const src = new URL("./PREDICTED.json", import.meta.url).pathname;
const dest = "/output/PREDICTED.json";
if (existsSync(src)) {
  const { handle, orderId } = validateBindReceipt(readFileSync(src, "utf8"));
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
  console.log(`validated bind receipt for ${handle} (order ${orderId}); copied PREDICTED.json to ${dest}`);
} else {
  console.log("PREDICTED.json not present yet; basket legs:", BASKET.length);
}
