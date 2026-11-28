import { ensureSeedData, handleMessage as handleSmuggling, handleTravelAlarm } from './features/smuggling';
import { getActiveCourierRun, runCourierBatch, runOffloadBatch } from './features/smuggling/petCourier';
import {
  getWatchSummary as getCourierWatchSummary,
  handleCourierReturnAlarm,
  handleDestPollAlarm,
  init as initCourierWatch,
} from './features/smuggling/courierWatch';
import { handleMessage as handlePlayerStats } from './features/playerStats';
import { handleMessage as handleFightClub } from './features/fightClub';
import {
  handleMessage as handleStreetIntel,
  handlePollAlarm as handleStreetIntelPollAlarm,
  handleAutoAlarm as handleStreetIntelAutoAlarm,
  initAuto as initStreetIntelAuto,
  runAutoCheckNow as runStreetIntelAutoCheckNow,
} from './features/streetIntel';
import { getStreetIntelAnalytics, initStreetIntelAnalytics, observeStreetIntelTraffic } from './features/streetIntel/analytics';
import { observeStreetIntelPlayerMods } from './features/streetIntel/playerMods';
import { fetchCareerCatalog, handleAlarm as handleCareerAutoAlarm, init as initCareerAuto, keepRunningAfterGoals, refreshCareerAdvisor, runCheckNow as runCareerAutoCheckNow } from './features/careerAuto';
import { handleAlarm as handleCrimesAutoAlarm, init as initCrimesAuto, runCheckNow as runCrimesAutoCheckNow } from './features/crimesAuto';
import { handleAlarm as handleBuyTargetsAlarm, init as initBuyTargets, runCheck as runBuyTargetsCheck } from './features/buyTargets';
import { fetchCatalog as fetchStreetRacingCatalog, runRace as runStreetRace } from './features/streetRacing';
import {
  buyVehicle as buyGarageVehicle,
  fetchCarState as fetchGarageCarState,
  fetchCashOnHand as fetchGarageCashOnHand,
  fetchCatalog as fetchGarageCatalog,
  fetchInventory as fetchGarageInventory,
  installPart as installGaragePart,
  migrateVehicle as migrateGarageVehicle,
  sellBody as sellGarageBody,
  stripVehicle as stripGarageVehicle,
} from './features/garage';
import {
  lockItem as lockInventoryItem,
  priceItem as priceInventoryItem,
  releaseLease as releaseInventoryLease,
  bulkQuote as bulkQuoteInventory,
  bulkSell as bulkSellInventory,
} from './features/inventory';
import { claimLine as claimAchievementLine, fetchCategory as fetchAchievementCategory } from './features/achievements';
import {
  getStatus as getArenaStatus,
  handleAlarm as handleArenaAlarm,
  handleMessage as handleArena,
  init as initArena,
} from './features/arena';
import {
  getStatus as getStockTrackerStatus,
  handlePollAlarm as handleStockMarketPollAlarm,
  init as initStockMarket,
  pollNow as pollStockMarketNow,
  resume as resumeStockMarketTracker,
} from './features/stockMarket';
import {
  handleAlarm as handleRealEstateVaultAlarm,
  handleMessage as handleRealEstateVaults,
  init as initRealEstateVaults,
} from './features/realEstate/vaultReminder';
import {
  handleAlarm as handleRealEstateAutoAlarm,
  init as initRealEstateAuto,
  runCheckNow as runRealEstateAutoCheckNow,
} from './features/realEstate/autoCollect';
import { init as initGameTabs, reloadGameTabs } from './features/gameTabs';
import {
  fightOnce as goldRunFightOnce,
  handleAlarm as handleGoldRunAlarm,
  handleMessage as handleGoldRun,
  init as initGoldRun,
  panelOpened as goldRunPanelOpened,
  pauseRunByPlayer as goldRunPause,
  refreshByPlayer as goldRunRefresh,
  resumeRun as goldRunResume,
  startRun as goldRunStart,
  stopRun as goldRunStop,
} from './features/goldRun';
import type { ExtensionMessage } from '@/shared/messaging';
import { ALARM_NAMES } from '@/shared/constants';
import { LOG_PREFIX } from '@/shared/log';
import { enqueueRecord, observeRecords } from '@/shared/requestLog/queue';
import { ensureSweepAlarm, handleSweepAlarm } from '@/shared/requestLog/retention';
import { checkExportReminder, init as initArchiveReminder } from './features/archiveReminder';
import { setCsrfToken } from './csrfToken';
import { upsertRoster, getRoster } from '@/shared/petRoster';
import { storage } from '@/shared/storage';
import { runQueued } from './automationQueue';
import { refreshStatSources } from './features/statSources';
import { initPetStatScan, startPetSpend, startPetStatScan, stopPetStatScan } from './features/petStatScan';
import { removeLegacyFuryCatcher } from './legacyCleanup';
import { getAutomationSchedule, openDashboard } from './automationSchedule';
import { handleAlarm as handleCatchUpAlarm, init as initCatchUp } from './automationCatchUp';

/** Player-started jobs arrive one step per message: keep the automation
 *  queue theirs between steps (see automationQueue.ts). */
const LINGER = { linger: true } as const;
import type { CourierStatus } from '@/shared/types';

// Each feature reacts to whichever message types it cares about and no-ops on the
// rest, so every message is simply offered to all of them in turn — see
// content/index.ts for the matching dispatch on the capture side.
const messageHandlers = [handlePlayerStats, handleSmuggling, handleFightClub, handleStreetIntel, handleArena, handleRealEstateVaults, handleGoldRun];

async function handleMessage(msg: ExtensionMessage) {
  for (const handle of messageHandlers) await handle(msg);
}

// Runs every time the service worker wakes up (install, browser start, or after being
// killed for idling) — cheap no-op after the first run since it just checks a count.
ensureSeedData().catch((err) => console.error(LOG_PREFIX, 'ensureSeedData failed', err));

// Same "runs on every wake, cheap no-op after the first" shape as ensureSeedData —
// it only creates the alarm if one isn't already registered.
ensureSweepAlarm().catch((err) => console.error(LOG_PREFIX, 'ensureSweepAlarm failed', err));
// Export reminder: checked after each hourly sweep (see the alarm handler).
initArchiveReminder();

// Re-arms the career auto-runner's alarm (if enabled) and starts watching for
// config changes from the popup — see careerAuto/index.ts.
initCareerAuto();

// Same idea, for the Street Intel auto-attempt runner — see
// features/streetIntel/index.ts's initAuto.
initStreetIntelAuto();

// Loads Street Intel Analytics' seed once, then records Street Intel traffic
// as it's archived — see features/streetIntel/analytics/index.ts. Registered
// before any message can arrive, so the seed lands before live traffic.
initStreetIntelAnalytics();
observeRecords(observeStreetIntelTraffic);
// Keeps the player's Street Intel modifiers current for pre-scout odds — see
// features/streetIntel/playerMods.ts.
observeRecords(observeStreetIntelPlayerMods);

// Same idea, for the Crime Alley auto-runner — see
// features/crimesAuto/index.ts's init.
initCrimesAuto();

// Buy Targets (Item Market): re-arms its check if on, and reacts to target
// changes — see features/buyTargets.
initBuyTargets();

// The Halloween Fury Catcher was removed (2026-11-03): clear what it left
// behind in a long-installed profile.
removeLegacyFuryCatcher().catch((err) => console.error(LOG_PREFIX, 'removeLegacyFuryCatcher failed', err));

// Shows a Gold Run that was mid-run when the background restarted as paused —
// see features/goldRun.
initGoldRun().catch((err) => console.error(LOG_PREFIX, 'initGoldRun failed', err));

// Re-arms the Arena page reminder's alarm — see features/arena/index.ts's
// init.
initArena();

// A pet-stats read can't survive a background restart: mark one that was
// cut off as interrupted (features/petStatScan.ts).
void initPetStatScan();

// Re-arms the Real Estate vault reminder from its stored vaults — see
// features/realEstate/vaultReminder.ts.
initRealEstateVaults();

// Re-arms Real Estate Auto-Collect (if on) and watches its config and the
// vaults — see features/realEstate/autoCollect.ts.
initRealEstateAuto();

// Tracks game tabs left on the previous version after an update, for the
// popup's reload banner — see features/gameTabs.
initGameTabs();

// Arms the stock market poller's alarm — see features/stockMarket/index.ts.
// No config gate: unlike the two auto-runners above, this is read-only data
// collection with no gameplay action to enable/disable.
initStockMarket();

// Arms the pet courier auto-watch's hourly destination-rotation check — see
// features/smuggling/courierWatch.ts. Gated on `CourierAutoConfig.watchEnabled`
// (off by default); `autoDispatchEnabled`/`autoOffloadEnabled` separately gate
// whether an open destination gets pets sent/offloaded once watch is on.
initCourierWatch().catch((err) => console.error(LOG_PREFIX, 'initCourierWatch failed', err));

// Catch-up after sleep (off by default): re-times automation alarms left
// overdue by a sleep — see automationCatchUp.ts.
initCatchUp();

// Processed one at a time, strictly in arrival order — not fire-and-forget. Several
// handlers do a read-then-write on shared storage/Dexie state (check "is there a
// pending raid", then later clear it; check "is there an open trade", then later
// close it); if two messages for the same event ever arrive close together, letting
// them run concurrently means both can read the "not yet handled" state before
// either finishes writing it, and both proceed. That exact race — not the duplicate
// messages alone — is what let the original bribe-duplication bug slip past a guard
// that looked correct in isolation. Chaining onto one queue makes that impossible:
// the next message's handler can't start until the previous one's has fully settled.
let messageQueue: Promise<void> = Promise.resolve();

chrome.runtime.onMessage.addListener((msg: ExtensionMessage, sender) => {
  // Cheap, high-frequency, and needed immediately by whatever background call comes
  // next — handled outside both queues rather than adding queue latency to every
  // captured request for something that's just a cache write.
  if (msg.type === 'csrf-observed') {
    setCsrfToken(msg.token).catch((err) => console.error(LOG_PREFIX, 'setCsrfToken failed', err));
    return false;
  }

  // Off the ordered queue: reloads are spaced out over seconds, and nothing
  // here touches state the other handlers share.
  if (msg.type === 'reload-game-tabs') {
    reloadGameTabs(msg.scope).catch((err) => console.error(LOG_PREFIX, 'reloadGameTabs failed', err));
    return false;
  }

  if (msg.type === 'pet-roster-observed') {
    upsertRoster(msg.entries).catch((err) => console.error(LOG_PREFIX, 'upsertRoster failed', err));
    return false;
  }

  // Sent by the in-page floating panel — the listener returns a Promise here
  // (rather than `false`) so the panel can `await chrome.runtime.sendMessage(...)`
  // and get the run summary directly. `sender.tab?.id` is threaded through so
  // `runCourierBatch` knows which tab's panel to send live progress updates to
  // (see `emitProgress` in petCourier.ts) — `chrome.runtime.sendMessage` alone
  // never reaches a content script, only `chrome.tabs.sendMessage(tabId, ...)` does.
  if (msg.type === 'courier-run-requested') {
    return runCourierBatch(sender.tab?.id);
  }

  // Same request/response shape as 'courier-run-requested' above — a lighter
  // action for a visit where the player just wants arrived shipments collected
  // and cash banked, without committing to a full buy/load/depart cycle.
  if (msg.type === 'courier-offload-requested') {
    return runOffloadBatch(sender.tab?.id);
  }

  // Sent by the in-page Street Intel status overlay — see that message type's
  // own doc in messaging.ts for why this is the one piece it can't read
  // straight out of `chrome.storage` itself.
  if (msg.type === 'automation-schedule-requested') {
    return getAutomationSchedule();
  }

  if (msg.type === 'dashboard-open-requested') {
    return openDashboard(msg.section, msg.focus);
  }

  if (msg.type === 'street-intel-next-check-requested') {
    return chrome.alarms.get(ALARM_NAMES.STREET_INTEL_AUTO).then((alarm) => alarm?.scheduledTime ?? null);
  }

  // Read-only counterpart, for a UI surface (the in-page floating panel) that
  // can't reach `db`/`storage` directly the way the popup does, since it runs on
  // the game's own origin.
  if (msg.type === 'courier-status-requested') {
    return Promise.all([getRoster(), storage.getLastCourierRun(), getCourierWatchSummary()]).then(
      ([roster, lastRun, watch]): CourierStatus => ({ roster, lastRun, watch, activeRun: getActiveCourierRun() }),
    );
  }

  // Same read-only, opportunistic-call exception as 'courier-status-requested'
  // above — see features/stockMarket/index.ts's getStatus.
  if (msg.type === 'stock-tracker-status-requested') {
    return getStockTrackerStatus();
  }

  // Triggered by the overlay's "Sync Now" button — a real poll right now,
  // not gated by the alarm schedule, so the player can confirm a fix (e.g. a
  // freshly-observed CSRF token) immediately rather than waiting out however
  // much of the 30-minute cycle is left.
  if (msg.type === 'stock-tracker-poll-requested') {
    return runQueued('stock-market', pollStockMarketNow).then(() => getStockTrackerStatus());
  }

  // Triggered by the overlay's "Resume Tracking" button — see
  // features/stockMarket/poller.ts's `pause`/`resume` for why a pause exists
  // at all despite this feature spending nothing.
  if (msg.type === 'stock-tracker-resume-requested') {
    return resumeStockMarketTracker().then(() => getStockTrackerStatus());
  }

  // Sent by the popup's Career Auto job picker — a live network fetch+parse
  // only background can do, so unlike the rest of that tab's config (which the
  // popup reads/writes directly via storage.ts) this one has to be message-based.
  if (msg.type === 'career-catalog-requested') {
    return fetchCareerCatalog();
  }

  if (msg.type === 'crimes-auto-next-check-requested') {
    return chrome.alarms.get(ALARM_NAMES.CRIMES_AUTO).then((alarm) => alarm?.scheduledTime ?? null);
  }

  if (msg.type === 'career-auto-next-check-requested') {
    return chrome.alarms.get(ALARM_NAMES.CAREER_AUTO).then((alarm) => alarm?.scheduledTime ?? null);
  }

  // Run Now from Career Auto's popup tab or in-page panel.
  if (msg.type === 'career-auto-run-requested') {
    return runCareerAutoCheckNow();
  }

  if (msg.type === 'career-advisor-refresh-requested') {
    return refreshCareerAdvisor();
  }

  if (msg.type === 'career-goals-keep-running') {
    return keepRunningAfterGoals();
  }

  // Run Now from Street Intel Auto's popup tab or in-page panel.
  if (msg.type === 'street-intel-auto-run-requested') {
    return runStreetIntelAutoCheckNow();
  }

  // The Analytics tab, popup or in-page — its records live in IndexedDB.
  if (msg.type === 'street-intel-analytics-requested') {
    return getStreetIntelAnalytics();
  }

  // Sent by the popup's Crimes Auto "Check Now" button — see that message
  // type's own doc comment in shared/messaging.ts for why a purely
  // time-based schedule needs this escape hatch.
  if (msg.type === 'crimes-check-requested') {
    return runCrimesAutoCheckNow();
  }

  // Buy Targets' "Check Now" on the Dashboard.
  if (msg.type === 'buy-targets-check-requested') {
    return runBuyTargetsCheck();
  }

  // Sent by the Real Estate Auto-Collect popup tab's "Check Now".
  if (msg.type === 'real-estate-auto-check-requested') {
    return runRealEstateAutoCheckNow();
  }

  // The Gold Run panel's buttons. Off the ordered queue: a fight takes seconds,
  // and the captures on that queue shouldn't wait for it.
  if (msg.type === 'gold-run-panel-opened') return goldRunPanelOpened();
  if (msg.type === 'gold-run-fight-requested') return goldRunFightOnce(msg.targetId);
  if (msg.type === 'gold-run-refresh-requested') return goldRunRefresh();
  if (msg.type === 'gold-run-start-requested') return goldRunStart();
  if (msg.type === 'gold-run-pause-requested') return goldRunPause();
  if (msg.type === 'gold-run-resume-requested') return goldRunResume();
  if (msg.type === 'gold-run-stop-requested') return goldRunStop();

  // Sent by the in-page Street Racing overlay on mount/refresh — see that
  // message type's own doc in shared/messaging.ts.
  if (msg.type === 'street-race-catalog-requested') {
    return fetchStreetRacingCatalog();
  }

  // Sent by the overlay's per-race Run button — resolves only once the whole
  // can_race -> (sampled minigame delay) -> attempt_race sequence has run,
  // so this is a genuinely slow (~20-27s) call, not an instant one.
  if (msg.type === 'street-race-run-requested') {
    return runQueued('street-racing', () => runStreetRace(msg.raceId, msg.raceName, sender.tab?.id, msg.oddsPct));
  }

  // Sent by the in-page Garage & Dealership overlay on mount/refresh — see
  // that message type's own doc in shared/messaging.ts.
  if (msg.type === 'garage-catalog-requested') {
    return fetchGarageCatalog();
  }

  // Sent by the Bulk Delete tab when it needs a real `bodyQuicksell` figure
  // for a vehicle before it can total up its confirm price.
  if (msg.type === 'garage-car-state-requested') {
    return fetchGarageCarState(msg.carId);
  }

  // Sent by the Bulk Buy tab both right after the player says they've
  // withdrawn and again immediately before a confirmed batch starts
  // spending — see 'garage-cash-requested''s own doc.
  // Dashboard → Combat Stats' Refresh button. One turn in the automation queue
  // (a no-op when that's off) so it never reads pages mid-automation.
  if (msg.type === 'stat-sources-refresh-requested') {
    return runQueued('stats-refresh', refreshStatSources, LINGER);
  }

  if (msg.type === 'pet-scan-start-requested') {
    return startPetStatScan();
  }
  if (msg.type === 'pet-spend-start-requested') {
    return startPetSpend(msg.plan);
  }
  if (msg.type === 'pet-scan-stop-requested') {
    return stopPetStatScan().then(() => ({ ok: true }));
  }

  if (msg.type === 'garage-cash-requested') {
    return fetchGarageCashOnHand();
  }

  // One-purchase-per-message, called in a loop by the Bulk Buy tab's own
  // confirmed batch — same shape as 'street-race-run-requested'.
  if (msg.type === 'garage-buy-requested') {
    return runQueued('garage', () => buyGarageVehicle(msg.modelId), LINGER);
  }

  // Same per-item shape, for the Strip Parts tab's confirmed batch.
  if (msg.type === 'garage-strip-requested') {
    return runQueued('garage', () => stripGarageVehicle(msg.carId), LINGER);
  }

  // Same per-item shape, for the Delete Bodies tab's confirmed batch.
  if (msg.type === 'garage-sell-body-requested') {
    return runQueued('garage', () => sellGarageBody(msg.carId), LINGER);
  }

  // Sent by the Fit Parts tab immediately before planning an auto-fit — see
  // that message type's own doc in shared/messaging.ts.
  if (msg.type === 'garage-inventory-requested') {
    return fetchGarageInventory();
  }

  // One-fit-per-message, called in a loop by the Fit Parts tab's own
  // confirmed plan.
  if (msg.type === 'garage-install-requested') {
    return runQueued('garage', () => installGaragePart(msg.carId, msg.partId), LINGER);
  }

  // Same per-item shape, for a plan step that needs a free native-parts
  // install instead of a paid `install`.
  if (msg.type === 'garage-migrate-requested') {
    return runQueued('garage', () => migrateGarageVehicle(msg.carId), LINGER);
  }

  // One call per message, in the Inventory Auto-Sell panel's confirmed
  // batch loop — see features/inventory.
  if (msg.type === 'inventory-bulk-quote-requested') {
    return runQueued('inventory', () => bulkQuoteInventory(msg.invIds, sender.tab?.id), LINGER);
  }

  if (msg.type === 'inventory-bulk-sell-requested') {
    return runQueued('inventory', () => bulkSellInventory(msg.invIds, msg.expect, sender.tab?.id), LINGER);
  }

  if (msg.type === 'inventory-lock-item-requested') {
    return runQueued('inventory', () => lockInventoryItem(msg.invId, sender.tab?.id), LINGER);
  }

  if (msg.type === 'inventory-price-item-requested') {
    return runQueued('inventory', () => priceInventoryItem(msg.invId, msg.expectedName, sender.tab?.id), LINGER);
  }

  if (msg.type === 'inventory-batch-finished') {
    releaseInventoryLease(sender.tab?.id);
    return false;
  }

  // Sent by a page's Achievement chip when opened — see that message
  // type's own doc in shared/messaging.ts.
  if (msg.type === 'achievements-category-requested') {
    return fetchAchievementCategory(msg.category);
  }

  // Sent from the chip's modal's Claim button.
  if (msg.type === 'achievements-claim-line-requested') {
    return runQueued('achievements', () => claimAchievementLine(msg.lineId), LINGER);
  }

  // Sent by the in-page Arena panel for the reminder's last-seen state.
  if (msg.type === 'arena-status-requested') {
    return getArenaStatus();
  }

  // Archive writes are split off onto their own queue rather than joining the
  // ordered feature queue above. They need serializing among themselves (the shape
  // index does a read-then-write), but they must not sit in front of feature work:
  // one arrives for *every* request the game makes, and each costs a gzip plus two
  // IndexedDB round-trips. Chaining them here would add that latency to every
  // price snapshot and trade. The archive is observational and can lag; the
  // features driving the popup cannot.
  if (msg.type === 'request-log') {
    enqueueRecord({
      method: msg.method,
      url: msg.url,
      requestBody: msg.requestBody,
      responseText: msg.responseText,
      truncatedUpstream: msg.truncated,
      status: msg.status,
      durationMs: msg.durationMs,
      origin: 'page',
      timestamp: msg.timestamp,
    });
    return false;
  }

  messageQueue = messageQueue.then(() =>
    handleMessage(msg).catch((err) => console.error(LOG_PREFIX, 'handleMessage failed for', msg.type, err)),
  );
  return false;
});

chrome.alarms.onAlarm.addListener((alarm) => {
  handleTravelAlarm(alarm).catch((err) => console.error(LOG_PREFIX, 'handleTravelAlarm failed', err));
  handleStreetIntelPollAlarm(alarm).catch((err) => console.error(LOG_PREFIX, 'handleStreetIntelPollAlarm failed', err));
  handleSweepAlarm(alarm)
    .then(() => (alarm.name === ALARM_NAMES.REQUEST_LOG_SWEEP ? checkExportReminder() : undefined))
    .catch((err) => console.error(LOG_PREFIX, 'handleSweepAlarm / export reminder failed', err));
  handleCareerAutoAlarm(alarm).catch((err) => console.error(LOG_PREFIX, 'handleCareerAutoAlarm failed', err));
  handleStreetIntelAutoAlarm(alarm).catch((err) => console.error(LOG_PREFIX, 'handleStreetIntelAutoAlarm failed', err));
  handleStockMarketPollAlarm(alarm).catch((err) => console.error(LOG_PREFIX, 'handleStockMarketPollAlarm failed', err));
  handleDestPollAlarm(alarm).catch((err) => console.error(LOG_PREFIX, 'handleDestPollAlarm failed', err));
  handleCourierReturnAlarm(alarm).catch((err) => console.error(LOG_PREFIX, 'handleCourierReturnAlarm failed', err));
  handleCrimesAutoAlarm(alarm).catch((err) => console.error(LOG_PREFIX, 'handleCrimesAutoAlarm failed', err));
  handleBuyTargetsAlarm(alarm).catch((err) => console.error(LOG_PREFIX, 'handleBuyTargetsAlarm failed', err));
  handleArenaAlarm(alarm).catch((err) => console.error(LOG_PREFIX, 'handleArenaAlarm failed', err));
  handleRealEstateVaultAlarm(alarm).catch((err) => console.error(LOG_PREFIX, 'handleRealEstateVaultAlarm failed', err));
  handleRealEstateAutoAlarm(alarm).catch((err) => console.error(LOG_PREFIX, 'handleRealEstateAutoAlarm failed', err));
  handleGoldRunAlarm(alarm).catch((err) => console.error(LOG_PREFIX, 'handleGoldRunAlarm failed', err));
  handleCatchUpAlarm(alarm).catch((err) => console.error(LOG_PREFIX, 'handleCatchUpAlarm failed', err));
});
