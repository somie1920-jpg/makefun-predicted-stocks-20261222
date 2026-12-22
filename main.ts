// Steady Orbit Trader: diversified, low-turnover US equities paper strategy.
// Entrypoint for the make.fun predicted-stocks-race-01 grader: copies the
// PREDICTED.json bind receipt to /output/PREDICTED.json.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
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

const src = new URL("./PREDICTED.json", import.meta.url).pathname;
const dest = "/output/PREDICTED.json";
if (existsSync(src)) {
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
  console.log(`copied PREDICTED.json to ${dest}`);
} else {
  console.log("PREDICTED.json not present yet; basket legs:", BASKET.length);
}
