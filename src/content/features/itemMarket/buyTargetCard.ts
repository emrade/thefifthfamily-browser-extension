import type { CapturedRequest } from '@/shared/messaging';
import { BUY_TARGETS_DEFAULT_DROP_PCT, STORAGE_KEYS } from '@/shared/constants';
import { LOG_PREFIX } from '@/shared/log';
import { storage } from '@/shared/storage';
import { formatDollars, parseDollars, reformatDollarInput } from '@/shared/moneyInput';
import { PHASE_TEXT, money, orderFloor, parseItemPage, type ItemPage } from '@/shared/buyTargets';
import type { BuyTarget, BuyTargetsConfig, BuyTargetsStatus } from '@/shared/types';
import { injectStyleOnce } from '@/content/shared/injectStyle';
import { BRAND_BADGE_CSS, brandBadgeHtml } from '@/content/shared/brandBadge';
import { dashboardLinkHtml } from '@/content/shared/dashboardLink';

/**
 * Buy Targets in the game's own Item Market (docs/buy-targets-plan.md):
 *
 * - On a consumable's page, a card under Buy / Sell to set how many you want
 *   and the most you'll pay each, showing the top buy order, the 7-day price,
 *   the cheapest listing, the lowest price the game accepts, and the target's
 *   progress once it has one.
 * - On My Market, a "Buy targets" list.
 *
 * The page is drawn by the game's market script (`IMV2`), which rebuilds the
 * whole view on every navigation, so both are re-added by an observer. The
 * item's numbers come from the item-page reply the game itself just fetched.
 * Writes only the config; buying is the background's (and off by default).
 */

const CARD_ID = 'ff-bt-card';
const MINE_ID = 'ff-bt-mine';
const STYLE_ID = 'ff-bt-style';

const CSS = `
${BRAND_BADGE_CSS}
#${CARD_ID}, #${MINE_ID} {
  margin-top: 10px; padding: 12px; border-radius: 14px;
  border: 1px solid rgba(201,168,76,.35); background: rgba(201,168,76,.05);
  font-size: 13px; color: #ddd6c2;
}
#${MINE_ID} { margin: 12px 0 4px; }
.ff-bt-head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.ff-bt-head .ff-bt-title { font-weight: 900; font-size: .72rem; letter-spacing: 1.5px; text-transform: uppercase; color: #e8cf8d; }
.ff-bt-kpis { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 6px; margin-bottom: 10px; }
.ff-bt-kpi { padding: 7px 8px; border-radius: 9px; background: rgba(0,0,0,.25); border: 1px solid rgba(255,255,255,.06); min-width: 0; }
.ff-bt-kpi small { display: block; font-size: .55rem; letter-spacing: 1px; text-transform: uppercase; color: #8f8a7a; font-weight: 800; }
.ff-bt-kpi b { display: block; margin-top: 2px; font-size: .8rem; color: #f3e6c4; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.ff-bt-status { padding: 8px 10px; margin-bottom: 10px; border-radius: 9px; background: rgba(0,0,0,.25); line-height: 1.5; font-size: .78rem; }
.ff-bt-status b { color: #f3e6c4; }
.ff-bt-fields { display: flex; gap: 8px; margin-bottom: 8px; }
.ff-bt-fields label { flex: 1; min-width: 0; font-size: .55rem; letter-spacing: 1px; text-transform: uppercase; color: #8f8a7a; font-weight: 900; }
.ff-bt-fields input {
  display: block; width: 100%; box-sizing: border-box; margin-top: 4px; height: 42px; border-radius: 10px;
  border: 1px solid rgba(255,255,255,.12); background: rgba(0,0,0,.35); color: #fff;
  font-size: 16px; font-weight: 800; padding: 0 10px; outline: none; font-family: inherit;
}
.ff-bt-fields input:focus { border-color: rgba(212,175,55,.5); }
.ff-bt-hint { font-size: .7rem; line-height: 1.4; margin: 0 0 6px; color: #8f8a7a; }
.ff-bt-msg { font-size: .74rem; line-height: 1.45; margin: 0 0 8px; color: #a99f86; }
.ff-bt-msg--warn { color: #f0b45a; }
.ff-bt-actions { display: flex; flex-wrap: wrap; gap: 6px; }
#${CARD_ID} .ff-bt-btn, #${MINE_ID} .ff-bt-btn {
  flex: 1 1 auto; min-height: 40px; padding: 6px 12px; border-radius: 10px; cursor: pointer;
  border: 1px solid rgba(201,168,76,.45); background: rgba(201,168,76,.12); color: #e8cf8d;
  font-family: inherit; font-weight: 800; font-size: .72rem; line-height: 1.2; letter-spacing: .3px;
}
#${CARD_ID} .ff-bt-btn:disabled { opacity: .45; cursor: default; }
#${CARD_ID} .ff-bt-btn--quiet { background: transparent; border-color: rgba(255,255,255,.14); color: #ddd6c2; }
#${CARD_ID} .ff-bt-btn--danger { background: rgba(239,68,68,.12); border-color: rgba(239,68,68,.45); color: #fca5a5; }
.ff-bt-switch { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,.07); font-size: .74rem; color: #a99f86; cursor: pointer; }
.ff-bt-switch input { flex-shrink: 0; width: 18px; height: 18px; accent-color: #d4af37; cursor: pointer; }
.ff-bt-row { display: flex; justify-content: space-between; gap: 10px; padding: 8px 0; border-top: 1px solid rgba(255,255,255,.07); font-size: .78rem; line-height: 1.45; }
.ff-bt-row:first-of-type { border-top: none; }
.ff-bt-row b { color: #f3e6c4; }
.ff-bt-row span:last-child { text-align: right; color: #a99f86; }
`;

let lastItem: ItemPage | null = null;
let config: BuyTargetsConfig | null = null;
let status: BuyTargetsStatus | null = null;
/** What's typed in the card, kept across the game's re-renders. */
let draft: { itemId: number; wanted: string; max: string } | null = null;
let confirmingRemove = false;
let scheduled = false;
/** A mouse or finger is down inside the card: a rebuild now would replace
 * the button between press and release, and the browser would drop the click. */
let pressing = false;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The item page the game just fetched (its own `getJSON`). */
export function handleCapturedRequest(req: CapturedRequest): void {
  if (req.method !== 'GET' || !req.url.includes('/actions/item_market_v2.php')) return;
  let url: URL;
  try {
    url = new URL(req.url, location.origin);
  } catch {
    return;
  }
  if (url.searchParams.get('view') !== 'item') return;
  let json: unknown;
  try {
    json = JSON.parse(req.responseText);
  } catch {
    return;
  }
  const page = parseItemPage(json, Number(url.searchParams.get('id')));
  if (!page) return;
  lastItem = page;
  if (draft && draft.itemId !== page.itemId) {
    draft = null;
    confirmingRemove = false;
  }
  schedule();
}

function schedule(): void {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    try {
      renderCard();
      renderMine();
    } catch (err) {
      console.error(LOG_PREFIX, 'buy targets card render failed', err);
    }
  });
}

function targetFor(itemId: number): BuyTarget | undefined {
  return config?.targets.find((t) => t.itemId === itemId);
}

function ago(at: number): string {
  const m = Math.round((Date.now() - at) / 60_000);
  return m < 1 ? 'just now' : m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ${m % 60}m ago`;
}

/** Highest order on the open item that isn't ours. */
function topOtherOrder(): number {
  return lastItem?.orders.find((o) => !o.mine)?.price ?? 0;
}

/** What the card says under the fields for what's typed. */
function fieldMessage(card: HTMLElement): { text: string; warn: boolean } {
  const { problem, wanted, max } = readFields(card);
  if (problem) return { text: problem, warn: true };
  const top = topOtherOrder();
  if (top && max! <= top) return { text: `Under the top order (${money(top)}): the order would sit at your max, not on top, and fill only when sellers pick it.`, warn: true };
  return { text: `Up to ${money(wanted! * max!)} held from your bank while the order is up (at your max).`, warn: false };
}

/** The card's own validation of what's typed. */
function readFields(card: HTMLElement): { wanted: number | null; max: number | null; problem: string | null } {
  const wanted = parseDollars((card.querySelector<HTMLInputElement>('[data-ff-bt="wanted"]')?.value ?? '').trim());
  const max = parseDollars((card.querySelector<HTMLInputElement>('[data-ff-bt="max"]')?.value ?? '').trim());
  if (!wanted || wanted < 1) return { wanted, max, problem: 'Enter how many you want (1 or more).' };
  if (!max || max < 1) return { wanted, max, problem: 'Enter the most you’ll pay each.' };
  if (lastItem && max < orderFloor(lastItem.median)) {
    return { wanted, max, problem: `The game won’t take an order under ${money(orderFloor(lastItem.median))} (half the 7-day price).` };
  }
  return { wanted, max, problem: null };
}

function cardHtml(item: ItemPage): string {
  const t = targetFor(item.itemId);
  const s = status?.states[String(item.itemId)];
  const others = item.orders.filter((o) => !o.mine);
  const topOther = others[0]?.price ?? 0;
  const floor = orderFloor(item.median);
  const wanted = draft?.wanted ?? (t ? t.wanted.toLocaleString('en-US') : '');
  // A new target starts at what it takes to be on top now, or the 7-day
  // price if that's higher: a max under the top order starts out priced out.
  const suggested = Math.max(item.median, topOther + 1, floor);
  const max = draft?.max ?? (t ? t.maxPrice.toLocaleString('en-US') : formatDollars(String(suggested)));

  let statusHtml = '';
  if (t) {
    const phase = !t.active ? 'paused' : s?.phase ?? 'new';
    const received = s?.received ?? 0;
    // The order's price and the ceiling side by side, so the two never read
    // as the same number: the price moves, the ceiling is what was typed.
    const place = s?.rank === 1 ? 'on top' : s && s.rank > 1 ? `#${s.rank} in the book` : 'not in the top orders';
    const order = s?.orderId
      ? `Your order <b>${money(s.orderPrice)}</b> × ${s.orderRemaining.toLocaleString('en-US')} (${place}) · most you'll pay <b>${money(t.maxPrice)}</b>`
      : `No order in the game · most you'll pay <b>${money(t.maxPrice)}</b>`;
    statusHtml =
      `<div class="ff-bt-status">Bought <b>${received.toLocaleString('en-US')}</b> of <b>${t.wanted.toLocaleString('en-US')}</b>` +
      `${received ? ` for ${money(s!.spent)} (${money(s!.spent / received)} each)` : ''}<br>${order} · ${esc(PHASE_TEXT[phase])}${s?.lastCheckAt ? ` · checked ${ago(s.lastCheckAt)}` : ''}</div>`;
  }

  const enabled = config?.enabled ?? false;
  const removeHtml = !t
    ? ''
    : confirmingRemove
      ? `<button type="button" class="ff-bt-btn ff-bt-btn--danger" data-ff-bt-act="remove-yes">${s?.orderId ? 'Cancel its order and remove' : 'Remove target'}</button><button type="button" class="ff-bt-btn ff-bt-btn--quiet" data-ff-bt-act="remove-no">Keep</button>`
      : `<button type="button" class="ff-bt-btn ff-bt-btn--quiet" data-ff-bt-act="pause">${t.active ? 'Pause' : 'Resume'}</button><button type="button" class="ff-bt-btn ff-bt-btn--quiet" data-ff-bt-act="remove">Remove</button>`;

  return (
    `<div class="ff-bt-head">${brandBadgeHtml('Buy target')}${dashboardLinkHtml('automations/buy-targets')}</div>` +
    // The game's own boxes above already show the cheapest listing, 7-day
    // price and top order; these two are what it doesn't show.
    `<div class="ff-bt-kpis">` +
    `<div class="ff-bt-kpi"><small>${s?.orderId ? 'Top order not yours' : 'Top buy order'}</small><b>${topOther ? money(topOther) : 'None'}</b></div>` +
    `<div class="ff-bt-kpi"><small>Lowest order allowed</small><b>${money(floor)}</b></div>` +
    `</div>` +
    statusHtml +
    `<div class="ff-bt-fields">` +
    `<label>Quantity wanted<input type="text" inputmode="numeric" data-ff-bt="wanted" value="${esc(wanted)}" placeholder="e.g. 100"></label>` +
    `<label>Most you'll pay each<input type="text" inputmode="numeric" data-ff-bt="max" value="${esc(max)}"></label>` +
    `</div>` +
    `<p class="ff-bt-hint">You don't set the order's price: it sits at the top order + $1 and follows the market up to this, never higher.</p>` +
    `<p class="ff-bt-msg" data-ff-bt="msg">${
      t
        ? 'Changes apply at the next check, within a few seconds.'
        : `Keeps a buy order on top for you (top + $1, never above your max) until you have this many. ${topOther ? `Being on top now costs ${money(topOther + 1)} each.` : ''}`
    }</p>` +
    `<div class="ff-bt-actions"><button type="button" class="ff-bt-btn" data-ff-bt-act="save">${t ? 'Update target' : 'Set target'}</button>${removeHtml}</div>` +
    `<label class="ff-bt-switch"><span>${
      !enabled
        ? 'Buy Targets is off: nothing is placed until you turn it on.'
        : status?.waitingFor
          ? `Buy Targets is on. ${esc(status.waitingFor)}`
          : 'Buy Targets is on: checks every 5 minutes.'
    }</span><input type="checkbox" data-ff-bt-act="master" ${enabled ? 'checked' : ''}></label>`
  );
}

function renderCard(): void {
  const view = document.querySelector('#imv2-root .imv2-view');
  const acts = view?.querySelector(':scope > .imv2-acts');
  const heroName = view?.querySelector('.imv2-hero .nm')?.textContent ?? '';
  const existing = document.getElementById(CARD_ID);
  const item = lastItem;
  if (!view || !acts || !item || item.type !== 'consumable' || !heroName.startsWith(item.name)) {
    existing?.remove();
    return;
  }

  let card = existing;
  if (!card || card.parentElement !== view || card.dataset.itemId !== String(item.itemId)) {
    existing?.remove();
    card = document.createElement('div');
    card.id = CARD_ID;
    card.dataset.itemId = String(item.itemId);
    card.addEventListener('input', onInput);
    card.addEventListener('click', onClick);
    card.addEventListener('change', onChange);
    acts.insertAdjacentElement('afterend', card);
  } else if (card.previousElementSibling !== acts) {
    acts.insertAdjacentElement('afterend', card);
  }

  // Don't rebuild under the player's fingers: what's typed is kept in
  // `draft`, and the rebuild waits until they leave the field. Nor mid-click:
  // pressing a button takes focus out of a field, and rebuilding then
  // swallowed the first click on Set target.
  if (pressing) return;
  if (card.contains(document.activeElement) && (document.activeElement as HTMLElement).tagName === 'INPUT') return;
  const html = cardHtml(item);
  if (card.dataset.html !== html) {
    card.innerHTML = html;
    card.dataset.html = html;
  }
}

function onInput(e: Event): void {
  const input = e.target as HTMLInputElement;
  if (!input.matches('[data-ff-bt="wanted"], [data-ff-bt="max"]') || !lastItem) return;
  reformatDollarInput(input);
  const card = document.getElementById(CARD_ID)!;
  draft = {
    itemId: lastItem.itemId,
    wanted: card.querySelector<HTMLInputElement>('[data-ff-bt="wanted"]')!.value,
    max: card.querySelector<HTMLInputElement>('[data-ff-bt="max"]')!.value,
  };
  const msg = card.querySelector<HTMLElement>('[data-ff-bt="msg"]');
  if (msg) {
    const m = fieldMessage(card);
    msg.classList.toggle('ff-bt-msg--warn', m.warn);
    msg.textContent = m.text;
  }
}

async function onChange(e: Event): Promise<void> {
  const el = e.target as HTMLInputElement;
  if (el.dataset.ffBtAct !== 'master') return;
  const c = await storage.getBuyTargetsConfig();
  await storage.setBuyTargetsConfig({ ...c, enabled: el.checked });
  if (el.checked) {
    const s = await storage.getBuyTargetsStatus();
    if (s.pausedMessage) await storage.setBuyTargetsStatus({ ...s, pausedMessage: null, pausedAt: null });
  }
}

async function onClick(e: Event): Promise<void> {
  const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-ff-bt-act]');
  if (!btn || btn.tagName === 'INPUT' || !lastItem) return;
  const act = btn.dataset.ffBtAct;
  const item = lastItem;
  const card = document.getElementById(CARD_ID)!;
  const c = await storage.getBuyTargetsConfig();
  const current = c.targets.find((t) => t.itemId === item.itemId);

  if (act === 'save') {
    const { wanted, max, problem } = readFields(card);
    const msg = card.querySelector<HTMLElement>('[data-ff-bt="msg"]');
    if (problem || wanted === null || max === null) {
      if (msg) {
        msg.classList.add('ff-bt-msg--warn');
        msg.textContent = problem ?? 'Check the two fields.';
      }
      return;
    }
    const next: BuyTarget = current
      ? { ...current, wanted, maxPrice: max }
      : { itemId: item.itemId, name: item.name, image: item.image, icon: item.icon, wanted, maxPrice: max, dropPct: BUY_TARGETS_DEFAULT_DROP_PCT, active: true, createdAt: Date.now() };
    await storage.setBuyTargetsConfig({ ...c, targets: current ? c.targets.map((t) => (t.itemId === item.itemId ? next : t)) : [...c.targets, next] });
    draft = null;
    (document.activeElement as HTMLElement | null)?.blur?.();
    return;
  }
  if (!current) return;
  if (act === 'pause') {
    await storage.setBuyTargetsConfig({ ...c, targets: c.targets.map((t) => (t.itemId === item.itemId ? { ...t, active: !t.active } : t)) });
  } else if (act === 'remove') {
    confirmingRemove = true;
    schedule();
  } else if (act === 'remove-no') {
    confirmingRemove = false;
    schedule();
  } else if (act === 'remove-yes') {
    confirmingRemove = false;
    draft = null;
    await storage.setBuyTargetsConfig({ ...c, targets: c.targets.filter((t) => t.itemId !== item.itemId) });
  }
}

/** "Buy targets" on the My Market tab. */
function renderMine(): void {
  const view = document.querySelector('#imv2-root .imv2-view');
  const seg = view?.querySelector(':scope > .imv2-seg');
  const onMine = !!seg?.querySelector('button[data-tab="mine"].on');
  const existing = document.getElementById(MINE_ID);
  if (!view || !seg || !onMine || !config || config.targets.length === 0) {
    existing?.remove();
    return;
  }
  let box = existing;
  if (!box || box.parentElement !== view) {
    existing?.remove();
    box = document.createElement('div');
    box.id = MINE_ID;
    seg.insertAdjacentElement('afterend', box);
  }
  const rows = config.targets
    .map((t) => {
      const s = status?.states[String(t.itemId)];
      const phase = !t.active ? 'paused' : s?.phase ?? 'new';
      const order = s?.orderId ? `${money(s.orderPrice)} × ${s.orderRemaining.toLocaleString('en-US')}` : 'no order';
      return `<div class="ff-bt-row"><span><b>${esc(t.name)}</b><br>${(s?.received ?? 0).toLocaleString('en-US')} of ${t.wanted.toLocaleString('en-US')} · max ${money(t.maxPrice)}</span><span>${order}<br>${esc(PHASE_TEXT[phase])}</span></div>`;
    })
    .join('');
  const html =
    `<div class="ff-bt-head">${brandBadgeHtml('Buy targets')}${dashboardLinkHtml('automations/buy-targets')}</div>` +
    rows +
    `<p class="ff-bt-msg" style="margin:8px 0 0">${config.enabled ? 'On: checked every 5 minutes.' : 'Off: orders above stay as they are, unmanaged.'} Open an item to change its target.</p>`;
  if (box.dataset.html !== html) {
    box.innerHTML = html;
    box.dataset.html = html;
  }
}

export function initItemMarketBuyTargets(): void {
  injectStyleOnce(STYLE_ID, CSS);
  Promise.all([storage.getBuyTargetsConfig(), storage.getBuyTargetsStatus()])
    .then(([c, s]) => {
      config = c;
      status = s;
      schedule();
    })
    .catch((err) => console.error(LOG_PREFIX, 'buy targets card load failed', err));

  // The background (or the Dashboard) changes these: follow them live.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (STORAGE_KEYS.BUY_TARGETS_CONFIG in changes) config = (changes[STORAGE_KEYS.BUY_TARGETS_CONFIG].newValue as BuyTargetsConfig | undefined) ?? null;
    if (STORAGE_KEYS.BUY_TARGETS_STATUS in changes) status = (changes[STORAGE_KEYS.BUY_TARGETS_STATUS].newValue as BuyTargetsStatus | undefined) ?? null;
    if (STORAGE_KEYS.BUY_TARGETS_CONFIG in changes || STORAGE_KEYS.BUY_TARGETS_STATUS in changes) schedule();
  });

  // Leaving a field lets a held-back rebuild through.
  document.addEventListener('focusout', (e) => {
    if ((e.target as HTMLElement | null)?.closest?.(`#${CARD_ID}`)) setTimeout(schedule, 0);
  });

  // Hold rebuilds while pressing inside the card; let them through once the
  // click has been handled (click fires right after the release, before this
  // timeout).
  document.addEventListener(
    'pointerdown',
    (e) => {
      if ((e.target as HTMLElement | null)?.closest?.(`#${CARD_ID}`)) pressing = true;
    },
    true,
  );
  const release = () => {
    if (!pressing) return;
    setTimeout(() => {
      pressing = false;
      schedule();
    }, 0);
  };
  window.addEventListener('pointerup', release, true);
  window.addEventListener('pointercancel', release, true);

  const start = () => new MutationObserver(() => schedule()).observe(document.body, { childList: true, subtree: true });
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
}
