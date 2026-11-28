import Dexie, { type EntityTable } from 'dexie';
import type { BuyTargetEvent, BuyTargetListingSighting, District, DistrictVisit, PetRosterEntry, StockPricePoint, StockRumorRecord } from './types';
import type { SiAnalyticsDay, SiAttemptRecord, SiCardRecord } from './streetIntelAnalytics';
import type { EndpointProfile, RequestLogEntry } from './requestLog/types';

// The database name itself (`FifthFamilyTradeAssistant`) is left as-is despite the
// rest of the trade-assistant naming being retired elsewhere — Dexie treats a
// changed name as an entirely different database, which would silently orphan
// every existing install's `districts`/`petRoster`/`stockPrices`/etc. data rather
// than rename it. Not worth that for a name nothing user-facing ever shows.
const db = new Dexie('FifthFamilyTradeAssistant') as Dexie & {
  districts: EntityTable<District, 'id'>;
  districtVisits: EntityTable<DistrictVisit, 'id'>;
  requestLog: EntityTable<RequestLogEntry, 'id'>;
  endpointProfiles: EntityTable<EndpointProfile, 'id'>;
  petRoster: EntityTable<PetRosterEntry, 'userPetId'>;
  stockPrices: EntityTable<StockPricePoint, 'id'>;
  stockRumors: EntityTable<StockRumorRecord, 'rumorCode'>;
  siCards: EntityTable<SiCardRecord, 'id'>;
  siAttempts: EntityTable<SiAttemptRecord, 'id'>;
  siDays: EntityTable<SiAnalyticsDay, 'day'>;
  buyTargetEvents: EntityTable<BuyTargetEvent, 'id'>;
  buyTargetListings: EntityTable<BuyTargetListingSighting, 'listingId'>;
};

db.version(1).stores({
  trades: '++id, item, status, buyTime, sellTime',
  priceSnapshots: '++id, district, item, timestamp, type',
  customsEvents: '++id, timestamp, district, resolution',
  districts: 'id, name',
  districtVisits: '++id, cityId, timestamp',
  travelLegs: '++id, timestamp',
});

// Dexie versioning only needs the delta — tables from version 1 carry forward
// unchanged. A real version bump (not editing version(1) in place) is required so
// installs that already have a v1 database on disk actually get the new store.
db.version(2).stores({
  riskObservations: '++id, timestamp',
});

// `requestLog.timestamp` is indexed because it carries the whole retention sweep —
// trimming is a `below(cutoff)` range delete, which has to stay cheap on a table
// that reaches six figures of rows. `[endpoint+timestamp]` serves the export's
// "this endpoint, this window" reads without falling back to a full scan.
//
// `endpointShapes` is indexed on `[endpoint+shapeHash]` because the write path
// looks up exactly that pair on every single logged response, to decide between
// bumping an existing shape and recording a new one.
db.version(3).stores({
  requestLog: '++id, timestamp, endpoint, [endpoint+timestamp]',
  endpointShapes: '++id, endpoint, lastSeen, [endpoint+shapeHash]',
});

// `endpointShapes` stored one row per distinct token *set* and treated a count
// above one as evidence the game had changed. Against real traffic that fired on
// every endpoint within an hour of first use: one endpoint legitimately returns
// several structures (listing vs raid screen, city list vs travel confirmation vs
// error), and optional elements forked the set every time they toggled. Setting
// the store to null drops it outright rather than migrating — the rows were
// counting the wrong thing, so none of their content is worth carrying over, and
// `endpointProfiles` rebuilds from live traffic within a session.
db.version(4).stores({
  endpointShapes: null,
  endpointProfiles: '++id, endpoint, lastSeen',
});

// Keyed on the game's own `user_pet_id` rather than an auto-incrementing id — it's
// already a stable, unique identifier, and keying on it directly makes "have we seen
// this pet before" a plain `.get()` instead of a filtered scan.
db.version(5).stores({
  petRoster: 'userPetId, name',
});

// `stockPrices` is keyed on `"${symbol}:${hour}"` — a natural composite key, same
// reasoning as `petRoster` above — so re-polling an hour already stored (the game's
// `poll` action returns a rolling 47h window every time, and backfill via `chart`
// overlaps that further) is a plain overwrite via `bulkPut`, never a duplicate row.
// `stockRumors` is keyed on the game's own `rumor_code`, which is already unique.
// See docs/stock-market-tracker-plan.md.
db.version(6).stores({
  stockPrices: 'id, symbol, hour',
  stockRumors: 'rumorCode, symbol, truthFlag',
});

// Drops the old hand-carry trading tables — `trades`, `priceSnapshots`,
// `customsEvents`, `travelLegs`, `riskObservations` — now that the pet-courier
// system (v2) has fully replaced that model and nothing reads or writes them
// anymore (see the Trade Assistant removal). Same "set the store to null to drop
// it outright" approach as `endpointShapes` at version(4) — none of this data
// has been current since the game's 2026-08-11 v2 upgrade, so there's nothing
// worth migrating.
db.version(7).stores({
  trades: null,
  priceSnapshots: null,
  customsEvents: null,
  travelLegs: null,
  riskObservations: null,
});

// Street Intel Analytics (see background/features/streetIntel/analytics/):
// every card seen on the board and every attempt, keyed on the game's own
// `opportunity_id` so re-reading a panel or replaying the archive is a plain
// overwrite. `siDays` holds per-game-day totals that aren't per-card (paid
// scout Stamina). Drops are valued from the inventory's QuickSellPriceBook.
db.version(8).stores({
  siCards: 'id, firstSeen',
  siAttempts: 'id, at',
  siDays: 'day',
});

// Buy Targets (see background/features/buyTargets): everything it did, and
// every listing it saw at or below a target's max. The player's own buying
// history, so `clearAllData` below clears it with the rest.
db.version(9).stores({
  buyTargetEvents: '++id, at, itemId',
  buyTargetListings: 'listingId, itemId, firstSeenAt',
});

/** Wipes the derived, player-facing tables — everything behind the numbers shown in
 * the popup. `districts` is included; `ensureSeedData()` re-seeds it automatically
 * the next time the background worker wakes, since it just checks `count() === 0`.
 *
 * The HTTP archive is deliberately **not** touched. These are two different kinds
 * of data with two different lifecycles: the tables here are the player's game
 * history, while `requestLog`/`endpointShapes` are a developer-facing recording of
 * raw traffic with its own retention policy, its own exports, and its own clear
 * control in the archive's section of Settings. Clearing "the numbers I see" should
 * not silently destroy months of capture that exists to diagnose the game — so
 * `clearRequestLog()` is the only thing that empties it. */
export async function clearAllData(): Promise<void> {
  await db.transaction('rw', [db.districts, db.districtVisits, db.buyTargetEvents, db.buyTargetListings], async () => {
    await Promise.all([db.districts.clear(), db.districtVisits.clear(), db.buyTargetEvents.clear(), db.buyTargetListings.clear()]);
  });
}

/** Clears the HTTP archive and its shape index, and nothing else. The archive's
 *  own reset — every other derived table is left intact. */
export async function clearRequestLog(): Promise<void> {
  await db.transaction('rw', [db.requestLog, db.endpointProfiles], async () => {
    await Promise.all([db.requestLog.clear(), db.endpointProfiles.clear()]);
  });
}

export { db };
