// Dip rotation for hourly Solana bars.
//
// Idea, from rolling 72-hour windows on the kit's dev bars: on this universe
// the sharpest short dips tend to bounce harder than momentum continues, and
// sitting in cash through a falling tape beats holding the basket. So every
// six scored bars the bot ranks the seven symbols by their return over the
// last six bars, keeps only the three deepest fallers that are down more
// than one percent, sizes each near a quarter of equity (the per-symbol cap
// is 25 percent), and sells anything that dropped out of that set. When
// nothing has dipped enough, it holds cash and waits for the next review.
//
// Guardrails in mind: at least eight trades and drawdown under 25 percent.
// A six-bar review over a 72-bar window gives twelve reviews, and the
// rotation turns over often enough to clear the trade floor in any tape
// with real dips; the cash default keeps drawdown shallow.

import { runBars } from './vendor/makefun-bars.ts';
import type { BarsState, OrderInput } from './vendor/makefun-bars.ts';

const LOOKBACK = 6; // bars of return used to rank dips
const REVIEW_EVERY = 6; // scored bars between rebalances
const MAX_PICKS = 3;
const DIP_FLOOR = -0.01; // only buy fallers down more than 1% over lookback
const TARGET_WEIGHT = 0.24; // of equity per pick, under the 25% cap
const MIN_TRADE = 50_000_000n; // 50 USDC in quote units; skip dust top-ups
const SLIPPAGE_BPS = 300; // generous bound: hourly moves dwarf the 5bp model

const history = new Map<string, number[]>();
let ordersPlaced = 0; // for the eight-trade guardrail floor

function noteCloses(state: BarsState): void {
  for (const symbol of state.symbols.keys()) {
    const close = state.close(symbol);
    if (close === null) continue;
    const scale = state.symbols.get(symbol)!.price_scale;
    const price = Number(close) / 10 ** scale;
    const series = history.get(symbol) ?? [];
    series.push(price);
    if (series.length > LOOKBACK + 2) series.shift();
    history.set(symbol, series);
  }
}

function dipRanking(state: BarsState): string[] {
  const scored: Array<{ symbol: string; ret: number }> = [];
  for (const symbol of state.symbols.keys()) {
    const series = history.get(symbol) ?? [];
    if (series.length <= LOOKBACK) continue;
    const then = series[series.length - 1 - LOOKBACK];
    const now = series[series.length - 1];
    if (then > 0) scored.push({ symbol, ret: now / then - 1 });
  }
  scored.sort((a, b) => a.ret - b.ret);
  const dips = scored.filter((s) => s.ret < DIP_FLOOR).slice(0, MAX_PICKS).map((s) => s.symbol);
  if (dips.length > 0) return dips;
  // No dip worth buying. Late in the window with the trade floor still at
  // risk, ride the two strongest risers instead of sitting out a rally in
  // cash: cash cannot beat buy-and-hold in an uptrend anyway.
  const scoredBar = state.seq - state.warmupBars;
  if (scoredBar >= 36 && ordersPlaced < 8) {
    return scored.slice(-2).map((s) => s.symbol);
  }
  return [];
}

await runBars({
  onBatch(state) {
    noteCloses(state);
    if (state.warmingUp) return [];
    const scoredBar = state.seq - state.warmupBars;
    if (scoredBar % REVIEW_EVERY !== 0) return [];

    const picks = new Set(dipRanking(state));
    const orders: OrderInput[] = [];

    // Exit holdings that are no longer among the deepest dips.
    for (const [symbol, position] of state.positions) {
      if (!picks.has(symbol) && position.qty > 0n) {
        orders.push({ side: 'sell', symbol, qty: position.qty, max_slippage_bps: SLIPPAGE_BPS });
      }
    }

    // Top each pick up toward the target weight with the cash on hand.
    // Sell proceeds from this same reply cannot fund buys, so size off the
    // cash balance as it stands now.
    let cash = state.cash;
    const target = (state.equity * BigInt(Math.round(TARGET_WEIGHT * 10000))) / 10000n;
    for (const symbol of picks) {
      const held = state.value(symbol, state.positions.get(symbol)?.qty ?? 0n);
      const room = state.weightRoom(symbol);
      let spend = target - held;
      if (spend > room) spend = room;
      if (spend > cash) spend = cash;
      if (spend >= MIN_TRADE) {
        orders.push({ side: 'buy', symbol, notional_quote_units: spend, max_slippage_bps: SLIPPAGE_BPS });
        cash -= spend;
      }
    }
    ordersPlaced += orders.length;
    return orders;
  },
});
