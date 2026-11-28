import {
  ALARM_NAMES,
  BUY_TARGETS_IMMEDIATE_CHECK_DELAY_MS,
  BUY_TARGETS_INTERVAL_MS,
  BUY_TARGETS_JITTER_MS,
  BUY_TARGETS_READ_GAP_MAX_MS,
  BUY_TARGETS_READ_GAP_MIN_MS,
  GAME_ORIGIN,
} from '@/shared/constants';
import { LOG_PREFIX } from '@/shared/log';
import { notify } from '@/shared/notify';
import { storage } from '@/shared/storage';
import { recordStop } from '@/shared/stopLog';
import { db } from '@/shared/db';
import { isNetworkFailure, isRequestTimeout, loggedFetch } from '@/shared/requestLog/loggedFetch';
import { recordParseFailure, recordParseSuccess } from '@/shared/featureHealth';
import { money, parseBought, parseCancelled, parseItemPage, parseMyMarket, parsePlaced, planOrder, type ItemPage, type MarketListing, type MyMarket } from '@/shared/buyTargets';
import type { BuyTarget, BuyTargetEvent, BuyTargetPhase, BuyTargetState, BuyTargetsConfig, BuyTargetsStatus } from '@/shared/types';
import { SystemicActionError, blockedRecheckAt, depositCashOnHand, fetchLiveStatus, holdCashOnHand, postAction, sleep, withdrawCash, type LiveStatus } from '../../gameAction';
import { runQueued } from '../../automationQueue';

/**
 * Buy Targets: keeps one buy order per wanted consumable at the top of the
 * order book, never above the player's max, until the wanted quantity has
 * arrived; optionally also buys listings at or below the max. Design, the
 * price rule and the evidence behind every request: docs/buy-targets-plan.md.
 *
 * Every check reads My Market once (our orders, their remaining quantity and
 * the activity list) and each active target's item page, then acts. Requests
 * imitate the game's own market script exactly (`/assets/js/item_market_v2.js`):
 * same paths, same parameters in the same order.
 */

const HEALTH_KEY = 'buyTargets';
const API = '/actions/item_market_v2.php';
const ACT = '/actions/item_market.php';
/** Orders last exactly 7 days (expiry minus placing time was 604,800 s on the
 *  player's real order, 2026-11-28; the market script says "Orders last 7 days"). */
const ORDER_LIFETIME_S = 7 * 24 * 3600;

/** Stops the check and switches the feature off until the player looks. */
class PauseError extends Error {}
/** Stops this check only; the next one runs as scheduled. */
class WaitError extends Error {}

// ---------------------------------------------------------------- status writes

let statusWrite: Promise<unknown> = Promise.resolve();

/** Read-modify-write of the status, one at a time. */
function updateStatus(mutate: (s: BuyTargetsStatus) => void): Promise<void> {
  const next = statusWrite.then(async () => {
    const s = await storage.getBuyTargetsStatus();
    mutate(s);
    await storage.setBuyTargetsStatus(s);
  });
  statusWrite = next.catch((err) => console.error(LOG_PREFIX, 'buy targets status write failed', err));
  return next;
}

function freshState(itemId: number): BuyTargetState {
  return {
    itemId,
    received: 0,
    spent: 0,
    orderId: null,
    orderPrice: 0,
    orderQtyTotal: 0,
    orderRemaining: 0,
    orderExp: 0,
    phase: 'new',
    topOther: 0,
    lowestListing: 0,
    median: 0,
    rank: 0,
    lastCheckAt: 0,
    pricedOutNotified: false,
  };
}

function clearOrder(s: BuyTargetState): void {
  s.orderId = null;
  s.orderPrice = 0;
  s.orderQtyTotal = 0;
  s.orderRemaining = 0;
  s.orderExp = 0;
  s.rank = 0;
}

async function logEvent(e: Omit<BuyTargetEvent, 'id' | 'at' | 'qty' | 'price' | 'fromPrice' | 'total' | 'median' | 'note'> & Partial<BuyTargetEvent>): Promise<void> {
  const row: BuyTargetEvent = { at: Date.now(), qty: 0, price: 0, fromPrice: 0, total: 0, median: 0, note: '', ...e };
  await db.buyTargetEvents.add(row).catch((err) => console.error(LOG_PREFIX, 'buy targets log write failed', err));
}

// ------------------------------------------------------------------ scheduling

function scheduleNext(at = Date.now() + BUY_TARGETS_INTERVAL_MS + Math.round(Math.random() * BUY_TARGETS_JITTER_MS)): number {
  chrome.alarms.create(ALARM_NAMES.BUY_TARGETS, { when: at });
  return at;
}

/** A settings change (from the item-page card or the Dashboard): check soon.
 *  Also runs while switched off, so a removed target's order is cancelled. */
export function onConfigChanged(): void {
  chrome.alarms.create(ALARM_NAMES.BUY_TARGETS, { when: Date.now() + BUY_TARGETS_IMMEDIATE_CHECK_DELAY_MS });
}

export async function handleAlarm(alarm: chrome.alarms.Alarm): Promise<void> {
  if (alarm.name !== ALARM_NAMES.BUY_TARGETS) return;
  await runCheck();
}

async function pause(message: string): Promise<void> {
  await recordStop('buy-targets', message);
  const config = await storage.getBuyTargetsConfig();
  await storage.setBuyTargetsConfig({ ...config, enabled: false });
  await updateStatus((s) => {
    s.pausedMessage = message;
    s.pausedAt = Date.now();
    s.waitingFor = null;
    s.nextCheckAt = null;
  });
  await chrome.alarms.clear(ALARM_NAMES.BUY_TARGETS);
  await notify('buyTargetsStopped', {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon-128.png'),
    title: 'Buy Targets stopped',
    message,
  });
}

// ---------------------------------------------------------------------- reads

async function readJson(params: Record<string, string | number>): Promise<any> {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
  let res: Response;
  try {
    // Same request the market script makes (`getJSON`): no cache, cookies on.
    res = await loggedFetch(`${GAME_ORIGIN}${API}?${qs}`, { credentials: 'include', cache: 'no-store' });
  } catch (err) {
    if (isNetworkFailure(err)) throw new WaitError('no answer from the game');
    throw err;
  }
  try {
    return await res.json();
  } catch (err) {
    if (isRequestTimeout(err)) throw new WaitError('no answer from the game');
    throw new PauseError(`The market page came back unreadable (status ${res.status}). The session may have expired: reload the game tab.`);
  }
}

async function readMine(): Promise<MyMarket> {
  const json = await readJson({ view: 'mine' });
  const mine = parseMyMarket(json);
  if (!mine) {
    recordParseFailure(HEALTH_KEY);
    throw new PauseError(`My Market came back in a shape this feature doesn't recognise${json?.error ? ` ("${json.error}")` : ''}. The game may have changed it.`);
  }
  recordParseSuccess(HEALTH_KEY);
  return mine;
}

async function readItem(target: BuyTarget): Promise<ItemPage> {
  const json = await readJson({ view: 'item', id: target.itemId });
  const page = parseItemPage(json, target.itemId);
  if (!page) {
    recordParseFailure(HEALTH_KEY);
    throw new PauseError(`The ${target.name} market page came back in a shape this feature doesn't recognise${json?.error ? ` ("${json.error}")` : ''}. The game may have changed it.`);
  }
  recordParseSuccess(HEALTH_KEY);
  return page;
}

const readGap = () => sleep(BUY_TARGETS_READ_GAP_MIN_MS + Math.random() * (BUY_TARGETS_READ_GAP_MAX_MS - BUY_TARGETS_READ_GAP_MIN_MS));

// -------------------------------------------------------------------- actions

/** The market's own refusal while away, e.g. "You can't use the market while
 *  travelling!" (real, 2026-11-29). `postAction`'s shared check only knows
 *  "You can't do that while ...", so this one is matched here. */
const AWAY_REFUSAL = /can't [^!.]{0,40}\bwhile (?:travell?ing|jailed|in jail|hospitali[sz]ed|in (?:the )?hospital)/i;

/** `postAction`, with this feature's reading of its failures. */
async function act(params: Record<string, string | number>, what: string): Promise<any> {
  try {
    const resp = await postAction(ACT, params);
    if (resp?.ok === false && AWAY_REFUSAL.test(errorText(resp))) throw new WaitError(`the game said "${errorText(resp)}"`);
    return resp;
  } catch (err) {
    if (err instanceof WaitError) throw err;
    if (isNetworkFailure(err)) throw new WaitError(`no answer from the game while ${what}`);
    if (err instanceof SystemicActionError && err.kind === 'status-blocked') throw new WaitError(err.message);
    if (err instanceof SystemicActionError && err.kind !== 'repeated-rejection') recordParseFailure(HEALTH_KEY);
    throw new PauseError(`While ${what}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

const errorText = (resp: any) => (typeof resp?.error === 'string' ? resp.error : typeof resp?.msg === 'string' ? resp.msg : 'no reason given');

/** Cancels an order. Returns true when the refund may have landed in cash
 *  (over the bank cap), so the caller deposits once it's safe to. */
async function cancelOrder(target: { name: string }, orderId: number): Promise<{ toBank: boolean }> {
  const resp = await act({ action: 'buy_order_cancel', order_id: orderId }, `cancelling the ${target.name} buy order`);
  if (resp?.ok !== true) throw new PauseError(`The game refused to cancel the ${target.name} buy order: "${errorText(resp)}"`);
  const parsed = parseCancelled(resp.message);
  if (!parsed) throw new PauseError(`Cancelling the ${target.name} buy order gave a reply this feature doesn't recognise: "${String(resp.message)}"`);
  return { toBank: parsed.toBank };
}

/** Places an order and finds its id on My Market (the reply carries none).
 *  'no-bank' when the game says the bank can't cover it. */
async function placeOrder(target: BuyTarget, price: number, qty: number, knownIds: Set<number>): Promise<{ id: number; exp: number; remaining: number } | 'no-bank'> {
  // Same parameters, same order, as the market script's own Place order.
  const resp = await act({ action: 'buy_order_create', item_id: target.itemId, quantity: qty, price_per_unit: price }, `placing the ${target.name} buy order`);
  if (resp?.ok !== true) {
    const error = errorText(resp);
    if (/bank/i.test(error) && /not enough|insufficient/i.test(error)) return 'no-bank';
    throw new PauseError(`The game refused the ${target.name} buy order of ${qty} at ${money(price)}: "${error}"`);
  }
  const held = parsePlaced(resp.message);
  if (held !== qty * price) {
    throw new PauseError(
      `Placing ${qty} ${target.name} at ${money(price)} should hold ${money(qty * price)}, but the game said: "${String(resp.message)}". Check My Market.`,
    );
  }
  await readGap();
  const mine = await readMine();
  const placed = mine.orders
    .filter((o) => o.itemId === target.itemId && o.price === price && o.qtyTotal === qty && !knownIds.has(o.id))
    .sort((a, b) => b.id - a.id)[0];
  if (!placed) throw new PauseError(`A ${target.name} buy order was placed but couldn't be found on My Market afterwards. Check My Market.`);
  return { id: placed.id, exp: placed.exp, remaining: placed.qty };
}

type ListingBuyResult = { kind: 'bought'; qty: number; total: number } | { kind: 'gone' } | { kind: 'no-bank'; error: string };

/** Withdraws exactly the cost, buys, and puts the money back if the buy
 *  didn't happen. Inside the shared cash hold, so no other feature spends or
 *  banks this cash between the two calls.
 *
 *  "Not enough cash" straight after the withdrawal gets one top-up and one
 *  retry, the same recovery Pet Courier's cargo launch and Crimes Auto's
 *  bribe use: the hold only covers this browser, and another session can
 *  sweep cash to the bank in between (Pet Courier, 2026-08-29). A second
 *  "Not enough cash" stops the feature, like Crimes Auto. */
async function buyListing(target: BuyTarget, listing: MarketListing, qty: number): Promise<ListingBuyResult> {
  const cost = listing.price * qty;
  let withdrawn = false;
  let spent = false;
  let retried = false;
  let outcome: { kind: 'bought'; resp: any } | { kind: 'refused'; resp: any } | { kind: 'no-bank'; error: string };
  try {
    outcome = await holdCashOnHand(async () => {
      let w: any;
      try {
        w = await withdrawCash(cost, 'buy-targets');
      } catch (err) {
        if (isNetworkFailure(err)) throw new WaitError('no answer from the game while withdrawing for a listing');
        throw new PauseError(`Withdrawing ${money(cost)} for the ${target.name} listing failed: ${err instanceof Error ? err.message : String(err)}`);
      }
      if (w?.ok !== true) return { kind: 'no-bank' as const, error: errorText(w) };
      withdrawn = true;
      // Same parameters as the market script's Buy (`qty` for consumables).
      let resp = await act({ action: 'buy', listing_id: listing.id, qty }, `buying the ${target.name} listing`);
      if (resp?.ok !== true && /not enough cash/i.test(errorText(resp))) {
        retried = true;
        const live = await readLiveCash();
        const shortfall = cost - live;
        if (shortfall > 0) {
          let top: any;
          try {
            top = await withdrawCash(shortfall, 'buy-targets');
          } catch (err) {
            if (isNetworkFailure(err)) throw new WaitError('no answer from the game while topping up for a listing');
            throw new PauseError(`Topping up ${money(shortfall)} for the ${target.name} listing failed: ${err instanceof Error ? err.message : String(err)}`);
          }
          if (top?.ok !== true) return { kind: 'no-bank' as const, error: errorText(top) };
        }
        resp = await act({ action: 'buy', listing_id: listing.id, qty }, `buying the ${target.name} listing (second try)`);
      }
      spent = resp?.ok === true;
      return spent ? { kind: 'bought' as const, resp } : { kind: 'refused' as const, resp };
    });
  } finally {
    // Anything withdrawn and not spent goes back, now that the hold is over.
    if (withdrawn && !spent) {
      await depositCashOnHand('buy-targets').catch((err) => console.error(LOG_PREFIX, 'buy targets deposit-back failed', err));
    }
  }

  if (outcome.kind === 'no-bank') return { kind: 'no-bank', error: outcome.error };

  if (outcome.kind === 'refused') {
    const error = errorText(outcome.resp);
    if (/not enough cash/i.test(error)) {
      throw new PauseError(
        `Bought nothing: "${error}" twice for the ${target.name} listing (${money(cost)}), even after topping up the cash. Something else keeps spending or banking it. The money was put back in the bank.`,
      );
    }
    // Most likely someone bought it first. Check that, rather than assume.
    await readGap();
    const page = await readItem(target);
    const still = page.listings.find((l) => l.id === listing.id);
    if (!still || still.qty < qty || still.price !== listing.price) return { kind: 'gone' };
    throw new PauseError(`The game refused to buy the ${target.name} listing that is still there: "${error}"`);
  }

  const bought = parseBought(outcome.resp.message);
  if (!bought || bought.qty !== qty || bought.total !== cost || bought.name !== target.name) {
    throw new PauseError(
      `Bought the ${target.name} listing, but the reply didn't match what was asked for (${qty} for ${money(cost)}): "${String(outcome.resp.message)}". Check your inventory.`,
    );
  }
  if (retried) {
    await logEvent({ itemId: target.itemId, itemName: target.name, kind: 'note', qty, price: listing.price, note: 'Bought on the second try: the cash had gone after the first withdrawal, so it topped up.' });
  }
  return { kind: 'bought', qty, total: cost };
}

/** Cash on hand right now, from the same stats read other features use. */
/** Fresh travel / jail / hospital state; null when it can't be read (the
 *  check then goes ahead, and a refusal is still caught in `act`). */
async function readLiveStatus(): Promise<LiveStatus | null> {
  try {
    return await fetchLiveStatus();
  } catch (err) {
    if (isNetworkFailure(err) || isRequestTimeout(err)) return null;
    throw err;
  }
}

async function readLiveCash(): Promise<number> {
  let live;
  try {
    live = await fetchLiveStatus();
  } catch (err) {
    if (isNetworkFailure(err)) throw new WaitError('no answer from the game while reading cash on hand');
    throw err;
  }
  if (!live) throw new WaitError('could not read cash on hand');
  return live.cash;
}

async function recordSightings(target: BuyTarget, page: ItemPage): Promise<void> {
  const now = Date.now();
  const cheap = page.listings.filter((l) => !l.mine && l.price <= target.maxPrice);
  for (const l of cheap) {
    const prev = await db.buyTargetListings.get(l.id);
    await db.buyTargetListings.put({
      listingId: l.id,
      itemId: target.itemId,
      itemName: target.name,
      price: l.price,
      qty: Math.max(prev?.qty ?? 0, l.qty),
      firstSeenAt: prev?.firstSeenAt ?? now,
      lastSeenAt: now,
      bought: prev?.bought ?? 0,
    });
  }
}

// ---------------------------------------------------------------------- check

/** Counts what arrived on our order since the last check. */
async function reconcileOrder(target: BuyTarget, s: BuyTargetState, mine: MyMarket): Promise<void> {
  if (s.orderId === null) return;
  const o = mine.orders.find((x) => x.id === s.orderId);
  if (o) {
    if (o.itemId !== target.itemId || o.price !== s.orderPrice || o.qtyTotal !== s.orderQtyTotal || o.qty > s.orderRemaining) {
      throw new PauseError(`The ${target.name} buy order changed outside this feature (now ${o.qty} of ${o.qtyTotal} at ${money(o.price)}). Check My Market.`);
    }
    const filled = s.orderRemaining - o.qty;
    if (filled > 0) {
      s.received += filled;
      s.spent += filled * o.price;
      await logEvent({ itemId: target.itemId, itemName: target.name, kind: 'fill', qty: filled, price: o.price, total: filled * o.price, median: s.median });
    }
    s.orderRemaining = o.qty;
    return;
  }

  // Gone: filled, expired, or cancelled by hand. Fills show in the activity
  // as tax-free purchases at the order's price (a listing buy carries the
  // seller's 5% tax). Everything filled since the order was placed (exactly
  // 7 days before it expires), less what earlier checks already counted, is
  // what arrived since the last check: no reliance on the two clocks agreeing
  // to the second.
  const placedAt = s.orderExp - ORDER_LIFETIME_S;
  const lifetime = mine.activity
    .filter((a) => a.side === 'bought' && a.itemId === target.itemId && a.tax === 0 && a.total === a.qty * s.orderPrice && a.ts >= placedAt)
    .reduce((n, a) => n + a.qty, 0);
  const counted = s.orderQtyTotal - s.orderRemaining;
  const filled = Math.max(0, Math.min(s.orderRemaining, lifetime - counted));
  if (filled > 0) {
    s.received += filled;
    s.spent += filled * s.orderPrice;
    await logEvent({ itemId: target.itemId, itemName: target.name, kind: 'fill', qty: filled, price: s.orderPrice, total: filled * s.orderPrice, median: s.median });
  }
  const left = s.orderRemaining - filled;
  if (left > 0) {
    if (mine.now >= s.orderExp) {
      await logEvent({ itemId: target.itemId, itemName: target.name, kind: 'order-expired', qty: left, price: s.orderPrice, median: s.median, note: 'The order reached its 7 days.' });
    } else {
      throw new PauseError(
        `The ${target.name} buy order (${left} still wanted at ${money(s.orderPrice)}) is gone from My Market before it expired, and the activity doesn't show it filling. Was it cancelled in the game?`,
      );
    }
  }
  clearOrder(s);
}

async function checkTarget(target: BuyTarget, s: BuyTargetState, mine: MyMarket, config: BuyTargetsConfig): Promise<void> {
  const wasPhase = s.phase;
  await reconcileOrder(target, s, mine);

  let needed = Math.max(0, target.wanted - s.received);
  if (needed === 0 && s.orderId === null) {
    s.phase = 'done';
    s.lastCheckAt = Date.now();
    if (wasPhase !== 'done') await reached(target, s);
    return;
  }

  await readGap();
  const page = await readItem(target);
  if (page.type !== 'consumable') throw new PauseError(`${target.name} isn't a consumable; buy orders only exist for consumables.`);
  s.median = page.median;
  s.lowestListing = page.listings.find((l) => !l.mine)?.price ?? 0;
  await recordSightings(target, page);

  if (config.listingBuyerEnabled && needed > 0) {
    const cheap = page.listings.filter((l) => !l.mine && l.enh === 0 && l.price <= target.maxPrice).sort((a, b) => a.price - b.price);
    for (const l of cheap) {
      if (needed <= 0) break;
      const qty = Math.min(l.qty, needed);
      const r = await buyListing(target, l, qty);
      if (r.kind === 'no-bank') {
        await logEvent({ itemId: target.itemId, itemName: target.name, kind: 'note', qty, price: l.price, median: page.median, note: `Couldn't withdraw for a listing: "${r.error}"` });
        break;
      }
      if (r.kind === 'gone') {
        await logEvent({ itemId: target.itemId, itemName: target.name, kind: 'note', qty, price: l.price, median: page.median, note: 'Listing was gone by the time it was bought.' });
        continue;
      }
      s.received += r.qty;
      s.spent += r.total;
      needed -= r.qty;
      await logEvent({ itemId: target.itemId, itemName: target.name, kind: 'listing-buy', qty: r.qty, price: l.price, total: r.total, median: page.median });
      const sight = await db.buyTargetListings.get(l.id);
      if (sight) await db.buyTargetListings.put({ ...sight, bought: sight.bought + r.qty });
    }
  }

  const others = page.orders.filter((o) => !o.mine && o.id !== s.orderId);
  const result = planOrder({
    needed,
    maxPrice: target.maxPrice,
    dropPct: target.dropPct,
    median: page.median,
    otherOrders: others,
    current: s.orderId !== null ? { price: s.orderPrice, remaining: s.orderRemaining } : null,
  });
  s.topOther = result.topOther;
  let phase: BuyTargetPhase = result.phase;
  const plan = result.plan;
  const ev = { itemId: target.itemId, itemName: target.name, median: page.median };

  if (plan.kind === 'cancel' && s.orderId !== null) {
    const { toBank } = await cancelOrder(target, s.orderId);
    await logEvent({ ...ev, kind: 'order-cancelled', qty: s.orderRemaining, price: s.orderPrice, note: 'Target reached.' });
    clearOrder(s);
    if (!toBank) await depositCashOnHand('buy-targets').catch((err) => console.error(LOG_PREFIX, 'buy targets deposit failed', err));
  } else if (plan.kind === 'place') {
    if (page.bank < plan.qty * plan.price) {
      phase = 'no-bank';
    } else {
      const known = new Set(mine.orders.map((o) => o.id));
      const placed = await placeOrder(target, plan.price, plan.qty, known);
      if (placed === 'no-bank') phase = 'no-bank';
      else {
        Object.assign(s, { orderId: placed.id, orderPrice: plan.price, orderQtyTotal: plan.qty, orderRemaining: placed.remaining, orderExp: placed.exp });
        await logEvent({ ...ev, kind: 'order-placed', qty: plan.qty, price: plan.price });
      }
    }
  } else if (plan.kind === 'replace' && s.orderId !== null) {
    // The bank gets the old order's money back before the new one is taken.
    if (page.bank + s.orderRemaining * s.orderPrice < plan.qty * plan.price) {
      phase = 'no-bank';
    } else {
      const from = s.orderPrice;
      const fromQty = s.orderRemaining;
      const { toBank } = await cancelOrder(target, s.orderId);
      const known = new Set(mine.orders.map((o) => o.id));
      clearOrder(s);
      const placed = await placeOrder(target, plan.price, plan.qty, known);
      if (placed === 'no-bank') {
        // Cancelled but couldn't re-place: say so plainly, nothing is held now.
        phase = 'no-bank';
        await logEvent({ ...ev, kind: 'order-cancelled', qty: fromQty, price: from, note: `Re-placing at ${money(plan.price)} was refused for lack of bank funds.` });
      } else {
        Object.assign(s, { orderId: placed.id, orderPrice: plan.price, orderQtyTotal: plan.qty, orderRemaining: placed.remaining, orderExp: placed.exp });
        const kind = plan.why === 'up' ? 'rebid-up' : plan.why === 'down' ? 'rebid-down' : 'resized';
        await logEvent({ ...ev, kind, qty: plan.qty, price: plan.price, fromPrice: from, note: plan.why === 'resize' ? `${fromQty} → ${plan.qty} wanted` : '' });
      }
      // A refund over the bank cap lands in cash; the new order has taken its
      // money back out of the bank, so there's room to deposit it now.
      if (!toBank) await depositCashOnHand('buy-targets').catch((err) => console.error(LOG_PREFIX, 'buy targets deposit failed', err));
    }
  }

  s.rank = s.orderId === null ? 0 : phase === 'on-top' ? 1 : others.filter((o) => o.price >= s.orderPrice).length + 1;
  s.lastCheckAt = Date.now();

  if (phase === 'priced-out' && !s.pricedOutNotified) {
    s.pricedOutNotified = true;
    await logEvent({ ...ev, kind: 'priced-out', price: result.topOther, note: `Top order ${money(result.topOther)} is above your max of ${money(target.maxPrice)}.` });
    await notify('buyTargetPricedOut', {
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icons/icon-128.png'),
      title: `Buy Targets: ${target.name} priced out`,
      message: `The top buy order is ${money(result.topOther)}, above your max of ${money(target.maxPrice)}. Your order stays where it is.`,
    });
  }
  if (phase !== 'priced-out') s.pricedOutNotified = false;

  const nowDone = target.wanted - s.received <= 0;
  s.phase = nowDone ? 'done' : phase;
  if (nowDone && wasPhase !== 'done') await reached(target, s);
}

async function reached(target: BuyTarget, s: BuyTargetState): Promise<void> {
  await logEvent({ itemId: target.itemId, itemName: target.name, kind: 'target-reached', qty: s.received, total: s.spent, median: s.median });
  await notify('buyTargetReached', {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon-128.png'),
    title: `Buy Targets: ${target.name} done`,
    message: `${s.received.toLocaleString('en-US')} bought for ${money(s.spent)} in total.`,
  });
}

// ---------------------------------------------------------------------- cycle

// MV3 can deliver one alarm twice, and a settings change can land mid-check:
// only one check at a time (see CLAUDE.md).
let cycleInFlight = false;
/** A trigger arrived mid-check (usually a settings change): check again soon
 *  after, so the change isn't left waiting a whole interval. */
let rerunRequested = false;

export async function runCheck(): Promise<BuyTargetsStatus> {
  if (cycleInFlight) {
    rerunRequested = true;
    return storage.getBuyTargetsStatus();
  }
  cycleInFlight = true;
  rerunRequested = false;
  try {
    await runQueued('buy-targets', runCheckOnce);
  } catch (err) {
    console.error(LOG_PREFIX, 'buy targets check failed', err);
  } finally {
    cycleInFlight = false;
    if (rerunRequested) onConfigChanged();
  }
  return storage.getBuyTargetsStatus();
}

async function runCheckOnce(): Promise<void> {
  const config = await storage.getBuyTargetsConfig();
  const status = await storage.getBuyTargetsStatus();
  const targetIds = new Set(config.targets.map((t) => t.itemId));

  // Removed targets: cancel what they still have in the game (even with the
  // switch off), and forget the rest.
  const removed = Object.values(status.states).filter((s) => !targetIds.has(s.itemId));
  const toManage = config.enabled ? config.targets.filter((t) => t.active) : [];
  let waitingFor: string | null = null;
  let recheckAt: number | null = null;

  try {
    // Travelling, in jail or in hospital: the market refuses everything, so
    // send it nothing and look again when that's over (or within one
    // interval, in case it ends early). Not a stop: targets set while away
    // are handled on the first check after.
    const live = removed.length > 0 || toManage.length > 0 ? await readLiveStatus() : null;
    const away = !live ? null : live.travelling ? 'travelling' : live.jailed ? 'in jail' : live.hospitalized ? 'in hospital' : null;
    if (live && away) {
      waitingFor = `You're ${away}: the market can't be used until you're back.`;
      recheckAt = blockedRecheckAt(live, BUY_TARGETS_INTERVAL_MS);
    } else if (removed.length > 0 || toManage.length > 0) {
      const mine = await readMine();
      for (const s of removed) {
        if (s.orderId !== null && mine.orders.some((o) => o.id === s.orderId)) {
          const name = (await db.buyTargetEvents.where('itemId').equals(s.itemId).last())?.itemName ?? `item ${s.itemId}`;
          const { toBank } = await cancelOrder({ name }, s.orderId);
          await logEvent({ itemId: s.itemId, itemName: name, kind: 'order-cancelled', qty: s.orderRemaining, price: s.orderPrice, note: 'Target removed.' });
          if (!toBank) await depositCashOnHand('buy-targets').catch((err) => console.error(LOG_PREFIX, 'buy targets deposit failed', err));
        }
        await updateStatus((st) => {
          delete st.states[String(s.itemId)];
        });
      }

      for (const target of toManage) {
        const key = String(target.itemId);
        const s = (await storage.getBuyTargetsStatus()).states[key] ?? freshState(target.itemId);
        try {
          await checkTarget(target, s, mine, config);
        } finally {
          // Saved even when the check stopped part-way, so nothing done is lost.
          await updateStatus((st) => {
            st.states[key] = s;
          });
        }
      }
    }

    // Paused targets show as paused; their orders stay as they are.
    await updateStatus((st) => {
      for (const t of config.targets) {
        const s = st.states[String(t.itemId)];
        if (s && !t.active) s.phase = 'paused';
      }
      st.lastCycleAt = Date.now();
    });
  } catch (err) {
    if (err instanceof PauseError) {
      await pause(err.message);
      return;
    }
    if (!(err instanceof WaitError)) {
      await pause(`Unexpected error: ${err instanceof Error ? err.message : String(err)}`);
      return;
    }
    console.warn(LOG_PREFIX, 'buy targets check will retry:', err.message);
    waitingFor = `Trying again at the next check: ${err.message}.`;
  }

  await updateStatus((st) => {
    st.waitingFor = waitingFor;
  });
  // A removed target's order still needs cancelling after the trip, even
  // with the switch off.
  const removalWaiting = recheckAt !== null && removed.length > 0;
  if ((await storage.getBuyTargetsConfig()).enabled || removalWaiting) {
    const at = scheduleNext(recheckAt ?? undefined);
    await updateStatus((st) => {
      st.nextCheckAt = at;
    });
  } else {
    await chrome.alarms.clear(ALARM_NAMES.BUY_TARGETS);
    await updateStatus((st) => {
      st.nextCheckAt = null;
    });
  }
}
