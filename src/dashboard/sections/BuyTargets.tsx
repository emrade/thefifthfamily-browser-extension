import { useEffect, useMemo, useState } from 'preact/hooks';
import { STORAGE_KEYS } from '@/shared/constants';
import { LOG_PREFIX } from '@/shared/log';
import { storage } from '@/shared/storage';
import { db } from '@/shared/db';
import { PHASE_TEXT, money, shortMoney } from '@/shared/buyTargets';
import { NumberInput } from '@/popup/views/NumberInput';
import { MoneyInput } from '@/popup/views/MoneyInput';
import type { BuyTarget, BuyTargetEvent, BuyTargetEventKind, BuyTargetListingSighting, BuyTargetsConfig, BuyTargetsStatus } from '@/shared/types';

/**
 * Dashboard → Automations → Buy Targets: the switches, every target with its
 * order, what was bought and spent over a chosen period, money held in
 * orders, cheap listings seen, and the full log. Targets are added from an
 * item's page in the Item Market. See docs/buy-targets-plan.md.
 */

type Period = '24h' | '7d' | '30d' | 'all';
const PERIODS: { id: Period; label: string; ms: number }[] = [
  { id: '24h', label: 'Last 24 hours', ms: 24 * 3_600_000 },
  { id: '7d', label: 'Last 7 days', ms: 7 * 24 * 3_600_000 },
  { id: '30d', label: 'Last 30 days', ms: 30 * 24 * 3_600_000 },
  { id: 'all', label: 'All time', ms: Infinity },
];

const LOG_PAGE = 100;

const KIND_TEXT: Record<BuyTargetEventKind, string> = {
  'order-placed': 'Order placed',
  'rebid-up': 'Raised (outbid)',
  'rebid-down': 'Lowered (orders above cleared)',
  resized: 'Quantity changed',
  'order-cancelled': 'Order cancelled',
  'order-expired': 'Order expired',
  fill: 'Bought (order filled)',
  'listing-buy': 'Bought (listing)',
  'target-reached': 'Target reached',
  'priced-out': 'Priced out',
  note: 'Note',
};

function dateTime(at: number): string {
  return new Date(at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function ago(at: number, now: number): string {
  const m = Math.round((now - at) / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return h < 48 ? `${h}h ${m % 60}m ago` : `${Math.floor(h / 24)}d ago`;
}

function span(ms: number): string {
  const m = Math.round(ms / 60_000);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 48 ? `${h}h ${m % 60}m` : `${Math.floor(h / 24)}d ${h % 24}h`;
}

/** "4.0% under" / "2.5% over" the 7-day price. */
const pct = (x: number) => (Math.abs(x) < 0.0005 ? 'same' : `${Math.abs(x * 100).toFixed(1)}% ${x < 0 ? 'under' : 'over'}`);

function useLive<T>(load: () => Promise<T>, key: string, initial: T): T {
  const [v, setV] = useState<T>(initial);
  useEffect(() => {
    load().then(setV);
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'local' && key in changes) load().then(setV);
    };
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, []);
  return v;
}

export function BuyTargetsSection() {
  const config = useLive<BuyTargetsConfig | null>(storage.getBuyTargetsConfig, STORAGE_KEYS.BUY_TARGETS_CONFIG, null);
  const status = useLive<BuyTargetsStatus | null>(storage.getBuyTargetsStatus, STORAGE_KEYS.BUY_TARGETS_STATUS, null);
  const [events, setEvents] = useState<BuyTargetEvent[]>([]);
  const [sightings, setSightings] = useState<BuyTargetListingSighting[]>([]);
  const [now, setNow] = useState(Date.now());

  // The runner writes status after every target it checks: reload the log
  // and sightings then, so they're as fresh as the table above them.
  useEffect(() => {
    Promise.all([db.buyTargetEvents.orderBy('at').reverse().toArray(), db.buyTargetListings.orderBy('firstSeenAt').reverse().toArray()])
      .then(([e, s]) => {
        setEvents(e);
        setSightings(s);
      })
      .catch((err) => console.error(LOG_PREFIX, 'buy targets history read failed', err));
  }, [status]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  if (!config || !status) return null;

  return (
    <>
      <Switches config={config} status={status} now={now} />
      <Targets config={config} status={status} now={now} />
      <Analytics events={events} status={status} config={config} />
      <Sightings sightings={sightings} now={now} />
      <Log events={events} />
    </>
  );
}

function Switches({ config, status, now }: { config: BuyTargetsConfig; status: BuyTargetsStatus; now: number }) {
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  async function toggleEnabled() {
    const enabling = !config.enabled;
    await storage.setBuyTargetsConfig({ ...config, enabled: enabling });
    // Clear the stop note on the stored status, not this page's copy, so a
    // check that wrote since can't be rolled back.
    if (enabling && status.pausedMessage) {
      const fresh = await storage.getBuyTargetsStatus();
      await storage.setBuyTargetsStatus({ ...fresh, pausedMessage: null, pausedAt: null });
    }
  }

  async function checkNow() {
    setChecking(true);
    setCheckError(null);
    try {
      await chrome.runtime.sendMessage({ type: 'buy-targets-check-requested' });
    } catch (err) {
      console.error(LOG_PREFIX, 'buy targets check-now failed', err);
      setCheckError('Could not reach the background service. Try again in a moment.');
    } finally {
      setChecking(false);
    }
  }

  return (
    <>
      <div class="db-switches">
        <label class="db-switch">
          <div>
            <div class="db-switch__title">Buy Targets</div>
            <div class="db-switch__hint">
              {config.enabled
                ? 'On: every 5 minutes, keeps a buy order on top for each active target, never above its max, until it has the quantity you want.'
                : 'Off: nothing is placed or changed. Orders already in the game stay as they are.'}
            </div>
          </div>
          <input type="checkbox" class="db-toggle" checked={config.enabled} onChange={toggleEnabled} />
        </label>
        <label class="db-switch">
          <div>
            <div class="db-switch__title">Also buy cheap listings</div>
            <div class="db-switch__hint">
              {config.listingBuyerEnabled
                ? 'On: a listing at or below a target’s max is bought (cheapest first), withdrawing exactly its cost from the bank just before.'
                : 'Off: only buy orders. Cheap listings are still recorded below.'}
            </div>
          </div>
          <input type="checkbox" class="db-toggle" checked={config.listingBuyerEnabled} onChange={() => storage.setBuyTargetsConfig({ ...config, listingBuyerEnabled: !config.listingBuyerEnabled })} />
        </label>
      </div>

      {status.pausedMessage && (
        <p class="db-warn">
          <strong>Stopped {status.pausedAt ? dateTime(status.pausedAt) : ''}:</strong> {status.pausedMessage} Check My Market in the game, then turn Buy Targets back on.
        </p>
      )}

      <div class="db-fields">
        <button class="db-btn" disabled={checking || !config.enabled} onClick={checkNow}>
          {checking ? 'Checking…' : 'Check now'}
        </button>
        <span class="db-muted">
          {status.lastCycleAt ? `Last check ${ago(status.lastCycleAt, now)}` : 'Not checked yet'}
          {config.enabled && status.nextCheckAt ? ` · next ${new Date(status.nextCheckAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
        </span>
      </div>
      {config.enabled && !status.pausedMessage && status.waitingFor && <p class="db-muted">{status.waitingFor}</p>}
      {checkError && <p class="db-warn">{checkError}</p>}
    </>
  );
}

function Targets({ config, status, now }: { config: BuyTargetsConfig; status: BuyTargetsStatus; now: number }) {
  const [confirmRemove, setConfirmRemove] = useState<number | null>(null);

  function update(itemId: number, change: Partial<BuyTarget>) {
    storage.setBuyTargetsConfig({ ...config, targets: config.targets.map((t) => (t.itemId === itemId ? { ...t, ...change } : t)) });
  }
  function remove(itemId: number) {
    setConfirmRemove(null);
    storage.setBuyTargetsConfig({ ...config, targets: config.targets.filter((t) => t.itemId !== itemId) });
  }

  return (
    <section class="db-card db-card--wide" style={{ marginTop: '18px' }}>
      <h2 class="db-h">Targets</h2>
      {config.targets.length === 0 ? (
        <p class="db-empty">No targets yet. Open a consumable in the game’s Item Market and set one on its page.</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table class="db-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Bought / wanted</th>
                <th>Most you'll pay each</th>
                <th>Lower if saves</th>
                <th>Your order</th>
                <th>Top other order</th>
                <th>Cheapest listing</th>
                <th>7-day price</th>
                <th>Status</th>
                <th>Active</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {config.targets.map((t) => {
                const s = status.states[String(t.itemId)];
                const phase = !t.active ? 'paused' : s?.phase ?? 'new';
                return (
                  <tr key={t.itemId}>
                    <td>
                      <strong>{t.name}</strong>
                    </td>
                    <td class="db-mono">
                      {(s?.received ?? 0).toLocaleString('en-US')} /{' '}
                      <NumberInput class="db-input" min={1} value={t.wanted} onCommit={(v) => v >= 1 && update(t.itemId, { wanted: Math.round(v) })} />
                    </td>
                    <td>
                      <MoneyInput class="db-input db-input--money" value={t.maxPrice} onCommit={(v) => v >= 1 && update(t.itemId, { maxPrice: v })} />
                    </td>
                    <td class="db-mono">
                      <NumberInput class="db-input" min={1} max={50} value={t.dropPct} onCommit={(v) => v >= 1 && v <= 50 && update(t.itemId, { dropPct: Math.round(v) })} />%
                    </td>
                    <td class="db-mono">
                      {s?.orderId ? `${money(s.orderPrice)} × ${s.orderRemaining.toLocaleString('en-US')}` : '—'}
                      {s?.orderId ? <div class="db-muted">{s.rank === 1 ? '1st' : s.rank > 0 ? `#${s.rank}` : 'not in top list'} · held {shortMoney(s.orderPrice * s.orderRemaining)}</div> : null}
                    </td>
                    <td class="db-mono">{s?.topOther ? money(s.topOther) : '—'}</td>
                    <td class="db-mono">{s?.lowestListing ? money(s.lowestListing) : '—'}</td>
                    <td class="db-mono">{s?.median ? money(s.median) : '—'}</td>
                    <td>
                      {PHASE_TEXT[phase]}
                      {s?.lastCheckAt ? <div class="db-muted">checked {ago(s.lastCheckAt, now)}</div> : null}
                    </td>
                    <td>
                      <input
                        type="checkbox"
                        class="db-toggle"
                        title={t.active ? 'Pause: its order stays in the game, unmanaged' : 'Resume'}
                        checked={t.active}
                        onChange={() => update(t.itemId, { active: !t.active })}
                      />
                    </td>
                    <td>
                      {confirmRemove === t.itemId ? (
                        <span class="db-fields" style={{ margin: 0, flexWrap: 'nowrap' }}>
                          <button class="db-btn" onClick={() => remove(t.itemId)}>
                            {s?.orderId ? 'Cancel order and remove' : 'Remove'}
                          </button>
                          <button class="db-btn" onClick={() => setConfirmRemove(null)}>
                            Keep
                          </button>
                        </span>
                      ) : (
                        <button class="db-btn" onClick={() => setConfirmRemove(t.itemId)}>
                          Remove
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p class="db-note">
        Pausing a target, or switching Buy Targets off, leaves its order in the game as it is. Removing a target cancels its order (the money goes back to the bank). A changed quantity or max takes effect within a few seconds.
      </p>
    </section>
  );
}

interface ItemTotals {
  name: string;
  orderUnits: number;
  listingUnits: number;
  spent: number;
  /** Σ 7-day price × units, for the market comparison. */
  marketValue: number;
}

function Analytics({ events, status, config }: { events: BuyTargetEvent[]; status: BuyTargetsStatus; config: BuyTargetsConfig }) {
  const [period, setPeriod] = useState<Period>('7d');
  const since = Date.now() - PERIODS.find((p) => p.id === period)!.ms;

  const { totals, byItem, byDay } = useMemo(() => {
    const byItem = new Map<number, ItemTotals>();
    const byDay = new Map<string, { units: number; spent: number }>();
    const totals = { orderUnits: 0, listingUnits: 0, spent: 0, marketValue: 0, unitsWithMarket: 0, spentWithMarket: 0 };
    for (const e of events) {
      if (e.at < since || (e.kind !== 'fill' && e.kind !== 'listing-buy')) continue;
      const row = byItem.get(e.itemId) ?? { name: e.itemName, orderUnits: 0, listingUnits: 0, spent: 0, marketValue: 0 };
      if (e.kind === 'fill') {
        row.orderUnits += e.qty;
        totals.orderUnits += e.qty;
      } else {
        row.listingUnits += e.qty;
        totals.listingUnits += e.qty;
      }
      row.spent += e.total;
      totals.spent += e.total;
      if (e.median > 0) {
        row.marketValue += e.median * e.qty;
        totals.marketValue += e.median * e.qty;
        totals.spentWithMarket += e.total;
      }
      byItem.set(e.itemId, row);
      const day = new Date(e.at).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
      const d = byDay.get(day) ?? { units: 0, spent: 0 };
      d.units += e.qty;
      d.spent += e.total;
      byDay.set(day, d);
    }
    return { totals, byItem: [...byItem.values()].sort((a, b) => b.spent - a.spent), byDay: [...byDay.entries()] };
  }, [events, since]);

  const units = totals.orderUnits + totals.listingUnits;
  const held = Object.values(status.states).reduce((n, s) => n + (s.orderId ? s.orderPrice * s.orderRemaining : 0), 0);
  const liveOrders = Object.values(status.states).filter((s) => s.orderId).length;
  const vsMarket = totals.marketValue > 0 ? totals.spentWithMarket / totals.marketValue - 1 : null;
  const wantedLeft = config.targets.reduce((n, t) => n + Math.max(0, t.wanted - (status.states[String(t.itemId)]?.received ?? 0)), 0);

  return (
    <section class="db-card db-card--wide" style={{ marginTop: '18px' }}>
      <div class="db-fields" style={{ justifyContent: 'space-between' }}>
        <h2 class="db-h" style={{ margin: 0 }}>
          Bought and spent
        </h2>
        <label class="db-field">
          Period
          <select class="db-input db-input--date" value={period} onChange={(e) => setPeriod((e.target as HTMLSelectElement).value as Period)}>
            {PERIODS.map((p) => (
              <option value={p.id} key={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div class="db-stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', marginTop: '10px' }}>
        <Stat value={units.toLocaleString('en-US')} label={`Units bought (${totals.orderUnits.toLocaleString('en-US')} by order, ${totals.listingUnits.toLocaleString('en-US')} listings)`} />
        <Stat value={money(totals.spent)} label="Spent" />
        <Stat value={units ? money(totals.spent / units) : '—'} label="Average paid each" />
        <Stat value={vsMarket === null ? '—' : pct(vsMarket)} label="Paid against the 7-day price at the time" />
        <Stat value={money(held)} label={`Held in ${liveOrders} order${liveOrders === 1 ? '' : 's'} now (from the bank)`} />
        <Stat value={wantedLeft.toLocaleString('en-US')} label="Still wanted, all targets" />
      </div>

      {byItem.length > 0 ? (
        <>
          <h3 class="db-subh">By item</h3>
          <table class="db-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>By order</th>
                <th>From listings</th>
                <th>Spent</th>
                <th>Average paid</th>
                <th>Average 7-day price</th>
                <th>Paid vs 7-day</th>
              </tr>
            </thead>
            <tbody>
              {byItem.map((r) => {
                const u = r.orderUnits + r.listingUnits;
                return (
                  <tr key={r.name}>
                    <td>{r.name}</td>
                    <td class="db-mono">{r.orderUnits.toLocaleString('en-US')}</td>
                    <td class="db-mono">{r.listingUnits.toLocaleString('en-US')}</td>
                    <td class="db-mono">{money(r.spent)}</td>
                    <td class="db-mono">{money(r.spent / u)}</td>
                    <td class="db-mono">{r.marketValue ? money(r.marketValue / u) : '—'}</td>
                    <td class="db-mono">{r.marketValue ? pct(r.spent / r.marketValue - 1) : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <h3 class="db-subh">By day</h3>
          <table class="db-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Units</th>
                <th>Spent</th>
              </tr>
            </thead>
            <tbody>
              {byDay.map(([day, d]) => (
                <tr key={day}>
                  <td>{day}</td>
                  <td class="db-mono">{d.units.toLocaleString('en-US')}</td>
                  <td class="db-mono">{money(d.spent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <p class="db-empty">Nothing bought in this period.</p>
      )}
    </section>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div class="db-stat">
      <div class="db-stat__value">{value}</div>
      <div class="db-stat__label">{label}</div>
    </div>
  );
}

function Sightings({ sightings, now }: { sightings: BuyTargetListingSighting[]; now: number }) {
  const [item, setItem] = useState('');
  const names = [...new Set(sightings.map((s) => s.itemName))].sort();
  const rows = sightings.filter((s) => !item || s.itemName === item).slice(0, 200);
  return (
    <section class="db-card db-card--wide" style={{ marginTop: '18px' }}>
      <div class="db-fields" style={{ justifyContent: 'space-between' }}>
        <h2 class="db-h" style={{ margin: 0 }}>
          Cheap listings seen
        </h2>
        {names.length > 1 && (
          <select class="db-input db-input--date" value={item} onChange={(e) => setItem((e.target as HTMLSelectElement).value)}>
            <option value="">All items</option>
            {names.map((n) => (
              <option value={n} key={n}>
                {n}
              </option>
            ))}
          </select>
        )}
      </div>
      <p class="db-note" style={{ marginTop: '6px' }}>
        Every listing at or below a target’s max, recorded at each check (every 5 minutes), whether or not listing buying is on. “On the market” is from the first to the last check that saw it.
      </p>
      {rows.length === 0 ? (
        <p class="db-empty">None seen yet.</p>
      ) : (
        <table class="db-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Price each</th>
              <th>Quantity</th>
              <th>First seen</th>
              <th>On the market</th>
              <th>Bought by this feature</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.listingId}>
                <td>{s.itemName}</td>
                <td class="db-mono">{money(s.price)}</td>
                <td class="db-mono">{s.qty.toLocaleString('en-US')}</td>
                <td class="db-mono">{dateTime(s.firstSeenAt)}</td>
                <td class="db-mono">{s.lastSeenAt === s.firstSeenAt ? 'one check' : `at least ${span(s.lastSeenAt - s.firstSeenAt)}`}{now - s.lastSeenAt < 10 * 60_000 ? ' (still there)' : ''}</td>
                <td class="db-mono">{s.bought ? s.bought.toLocaleString('en-US') : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function Log({ events }: { events: BuyTargetEvent[] }) {
  const [item, setItem] = useState('');
  const [shown, setShown] = useState(LOG_PAGE);
  const names = [...new Set(events.map((e) => e.itemName))].sort();
  const rows = events.filter((e) => !item || e.itemName === item);
  return (
    <section class="db-card db-card--wide" style={{ marginTop: '18px' }}>
      <div class="db-fields" style={{ justifyContent: 'space-between' }}>
        <h2 class="db-h" style={{ margin: 0 }}>
          Log
        </h2>
        {names.length > 1 && (
          <select class="db-input db-input--date" value={item} onChange={(e) => setItem((e.target as HTMLSelectElement).value)}>
            <option value="">All items</option>
            {names.map((n) => (
              <option value={n} key={n}>
                {n}
              </option>
            ))}
          </select>
        )}
      </div>
      {rows.length === 0 ? (
        <p class="db-empty">Nothing yet.</p>
      ) : (
        <>
          <table class="db-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Item</th>
                <th>What</th>
                <th>Quantity</th>
                <th>Price each</th>
                <th>Total</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, shown).map((e) => (
                <tr key={e.id}>
                  <td class="db-mono">{dateTime(e.at)}</td>
                  <td>{e.itemName}</td>
                  <td>{KIND_TEXT[e.kind]}</td>
                  <td class="db-mono">{e.qty ? e.qty.toLocaleString('en-US') : '—'}</td>
                  <td class="db-mono">
                    {e.fromPrice ? `${money(e.fromPrice)} → ` : ''}
                    {e.price ? money(e.price) : '—'}
                  </td>
                  <td class="db-mono">{e.total ? money(e.total) : '—'}</td>
                  <td class="db-muted">{e.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > shown && (
            <button class="db-btn" style={{ marginTop: '10px' }} onClick={() => setShown(shown + LOG_PAGE)}>
              Show {Math.min(LOG_PAGE, rows.length - shown)} more
            </button>
          )}
        </>
      )}
    </section>
  );
}
