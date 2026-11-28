import type { BuyTargetPhase } from './types';

/**
 * Buy Targets' pure parts: reading the market's JSON, the price rule, and
 * checking what the game says back. No requests here, so all of it can be
 * run against archived responses. Design and evidence:
 * docs/buy-targets-plan.md.
 */

export interface MarketOrder {
  id: number;
  qty: number;
  price: number;
  exp: number;
  mine: boolean;
}

export interface MarketListing {
  id: number;
  qty: number;
  price: number;
  enh: number;
  mine: boolean;
}

/** `GET /actions/item_market_v2.php?view=item&id=N`. */
export interface ItemPage {
  itemId: number;
  name: string;
  type: string;
  image: string;
  icon: string;
  /** 7-day price. An order can't be priced under half of it. */
  median: number;
  /** Top order price. */
  bid: number;
  /** Cheapest listing. */
  low: number;
  orders: MarketOrder[];
  listings: MarketListing[];
  cash: number;
  bank: number;
}

/** One of the player's own orders on `GET ...?view=mine`. */
export interface MyOrder {
  id: number;
  itemId: number;
  qtyTotal: number;
  /** Still wanted. */
  qty: number;
  price: number;
  escrow: number;
  /** 'bank' since the 2026-10 rebuild; 'cash' for older orders. */
  src: string;
  exp: number;
}

/** One line of My Market's activity (bought or sold). */
export interface MyActivity {
  side: string;
  itemId: number;
  qty: number;
  total: number;
  tax: number;
  ts: number;
}

export interface MyMarket {
  /** Server time, seconds. */
  now: number;
  orders: MyOrder[];
  activity: MyActivity[];
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function parseOrder(o: any): MarketOrder | null {
  if (!o || !isNum(o.id) || !isNum(o.qty) || !isNum(o.price) || !isNum(o.exp) || typeof o.mine !== 'boolean') return null;
  return { id: o.id, qty: o.qty, price: o.price, exp: o.exp, mine: o.mine };
}

function parseListing(l: any): MarketListing | null {
  if (!l || !isNum(l.id) || !isNum(l.qty) || !isNum(l.price) || typeof l.mine !== 'boolean') return null;
  return { id: l.id, qty: l.qty, price: l.price, enh: isNum(l.enh) ? l.enh : 0, mine: l.mine };
}

/** Null when the reply isn't the item page we asked for, or any part we rely
 *  on is missing: the caller pauses rather than guessing. */
export function parseItemPage(json: any, expectedItemId: number): ItemPage | null {
  if (json?.ok !== true || json.view !== 'item') return null;
  const it = json.item;
  if (!it || it.id !== expectedItemId || typeof it.name !== 'string' || typeof it.type !== 'string') return null;
  if (!isNum(it.median) || !isNum(it.bid) || !isNum(it.low)) return null;
  if (!Array.isArray(json.orders) || !Array.isArray(json.listings) || !isNum(json.cash) || !isNum(json.bank)) return null;
  const orders = json.orders.map(parseOrder);
  const listings = json.listings.map(parseListing);
  if (orders.includes(null) || listings.includes(null)) return null;
  return {
    itemId: it.id,
    name: it.name,
    type: it.type,
    image: typeof it.image === 'string' ? it.image : '',
    icon: typeof it.icon === 'string' ? it.icon : '',
    median: it.median,
    bid: it.bid,
    low: it.low,
    orders: orders as MarketOrder[],
    listings: listings as MarketListing[],
    cash: json.cash,
    bank: json.bank,
  };
}

export function parseMyMarket(json: any): MyMarket | null {
  if (json?.ok !== true || json.view !== 'mine' || !isNum(json.now) || !Array.isArray(json.orders) || !Array.isArray(json.activity)) return null;
  const orders: MyOrder[] = [];
  for (const o of json.orders) {
    if (!o || !isNum(o.id) || !isNum(o.qty_total) || !isNum(o.qty) || !isNum(o.price) || !isNum(o.escrow) || !isNum(o.exp) || !isNum(o.item?.id)) return null;
    orders.push({ id: o.id, itemId: o.item.id, qtyTotal: o.qty_total, qty: o.qty, price: o.price, escrow: o.escrow, src: String(o.src ?? ''), exp: o.exp });
  }
  const activity: MyActivity[] = [];
  for (const a of json.activity) {
    if (!a || typeof a.side !== 'string' || !isNum(a.qty) || !isNum(a.total) || !isNum(a.ts)) return null;
    activity.push({ side: a.side, itemId: isNum(a.item_id) ? a.item_id : 0, qty: a.qty, total: a.total, tax: isNum(a.tax) ? a.tax : 0, ts: a.ts });
  }
  return { now: json.now, orders, activity };
}

/** Lowest price the game accepts for an order: half the 7-day price, rounded
 *  up ("The price can't go under half the 7-day average", game script). */
export function orderFloor(median: number): number {
  return median > 0 ? Math.ceil(median / 2) : 1;
}

export type OrderPlan =
  | { kind: 'keep' }
  | { kind: 'place'; price: number; qty: number }
  | { kind: 'replace'; price: number; qty: number; why: 'up' | 'down' | 'resize' }
  | { kind: 'cancel' };

export interface PlanInput {
  /** Units still wanted (target minus received). */
  needed: number;
  maxPrice: number;
  dropPct: number;
  median: number;
  /** Every order on the item page that isn't ours. */
  otherOrders: { price: number }[];
  /** Our managed order, if one is live. */
  current: { price: number; remaining: number } | null;
}

export interface PlanResult {
  plan: OrderPlan;
  phase: BuyTargetPhase;
  topOther: number;
}

/**
 * The player's rule (2026-11-28, docs/buy-targets-plan.md):
 * - outbid or tied: move to the next order + 1, if that's within the max;
 * - on top: drop to the next order + 1 only when it saves at least `dropPct`;
 * - priced out: leave an existing order alone; with none, place at the max;
 * - the quantity always follows what's still wanted.
 * Never below the game's floor (half the 7-day price) or above the max.
 */
export function planOrder(input: PlanInput): PlanResult {
  const { needed, maxPrice, dropPct, median, otherOrders, current } = input;
  const topOther = otherOrders.reduce((m, o) => Math.max(m, o.price), 0);
  const floor = orderFloor(median);
  const desired = Math.max(topOther + 1, floor);
  const pricedOut = desired > maxPrice;

  if (needed <= 0) return { plan: current ? { kind: 'cancel' } : { kind: 'keep' }, phase: 'done', topOther };

  // The game won't take any price we're allowed to pay. An order already in
  // place (placed when the 7-day price was lower) is left alone.
  if (floor > maxPrice) return { plan: { kind: 'keep' }, phase: 'below-floor', topOther };

  if (!current) {
    return { plan: { kind: 'place', price: pricedOut ? maxPrice : desired, qty: needed }, phase: pricedOut ? 'priced-out' : 'on-top', topOther };
  }

  const p = current.price;
  const sizeWrong = current.remaining !== needed;

  // The max was lowered under the order's price.
  if (p > maxPrice) {
    return { plan: { kind: 'replace', price: pricedOut ? maxPrice : desired, qty: needed, why: 'down' }, phase: pricedOut ? 'priced-out' : 'on-top', topOther };
  }

  // Outbid, or tied (who wins a tie isn't known, so it's treated as outbid).
  if (p <= topOther) {
    if (pricedOut) {
      return { plan: sizeWrong ? { kind: 'replace', price: Math.max(p, floor), qty: needed, why: 'resize' } : { kind: 'keep' }, phase: 'priced-out', topOther };
    }
    return { plan: { kind: 'replace', price: desired, qty: needed, why: 'up' }, phase: 'on-top', topOther };
  }

  // On top.
  if (desired <= Math.floor(p * (1 - dropPct / 100))) {
    return { plan: { kind: 'replace', price: desired, qty: needed, why: 'down' }, phase: 'on-top', topOther };
  }
  if (sizeWrong) return { plan: { kind: 'replace', price: Math.max(p, floor), qty: needed, why: 'resize' }, phase: 'on-top', topOther };
  return { plan: { kind: 'keep' }, phase: 'on-top', topOther };
}

const toNum = (s: string) => Number(s.replace(/,/g, ''));

/** "Buy order placed. $6,001,040 escrowed from your bank." → 6001040. */
export function parsePlaced(message: unknown): number | null {
  if (typeof message !== 'string') return null;
  const m = message.match(/^Buy order placed\. \$([\d,]+) escrowed from your bank\.$/);
  return m ? toNum(m[1]) : null;
}

/** "Buy order cancelled. $6,001,040 refunded to your bank." The game says
 *  refunds over the bank cap land in cash; the wording for that case has never
 *  been seen, so `toBank` is false for anything but the exact known text. */
export function parseCancelled(message: unknown): { amount: number | null; toBank: boolean } | null {
  if (typeof message !== 'string' || !/^Buy order cancelled\./.test(message)) return null;
  const m = message.match(/^Buy order cancelled\. \$([\d,]+) refunded to your bank\.$/);
  return m ? { amount: toNum(m[1]), toBank: true } : { amount: null, toBank: false };
}

/** "Bought 1x Stamina Drink for $1,000,000 (64 left listed)", or without the
 *  bracket when the listing ran out ("Bought 45x Stamina Drink for $51,750,000"). */
export function parseBought(message: unknown): { qty: number; name: string; total: number } | null {
  if (typeof message !== 'string') return null;
  const m = message.match(/^Bought ([\d,]+)x (.+?) for \$([\d,]+)(?: \(|$)/);
  return m ? { qty: toNum(m[1]), name: m[2], total: toNum(m[3]) } : null;
}

/** "$1,234,567". */
export function money(n: number): string {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

/** "$1.23M" / "$950k" for tight spaces. */
export function shortMoney(n: number): string {
  const a = Math.abs(n);
  if (a >= 1_000_000_000) return `$${(n / 1_000_000_000).toFixed(2)}B`;
  if (a >= 1_000_000) return `$${(n / 1_000_000).toFixed(a >= 100_000_000 ? 0 : 2)}M`;
  if (a >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${Math.round(n)}`;
}

export const PHASE_TEXT: Record<BuyTargetPhase, string> = {
  new: 'Not checked yet',
  'on-top': 'On top',
  'priced-out': 'Priced out (top order is above your max)',
  'no-bank': 'Waiting: not enough in the bank',
  'below-floor': 'Max is under the lowest price the game allows',
  done: 'Done',
  paused: 'Paused',
};
