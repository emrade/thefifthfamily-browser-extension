import type {
  AutomationQueueConfig,
  AutomationCatchUpConfig,
  AutomationCatchUpStatus,
  AutomationQueueLogEntry,
  AutomationStopLogEntry,
  PetScanState,
  StaleGameTabs,
  StreetIntelAnalyticsSeedState,
  RealEstateVaultState,
  ArenaLineupPoints,
  ArenaMyProfile,
  ArenaTrackRecord,
  ArenaWatchStatus,
  CareerAutoConfig,
  CareerAutoStatus,
  CareerGoalsConfig,
  CareerGoalsStatus,
  CareerEnergyStatus,
  ComplicationTypeStats,
  CourierAutoConfig,
  CourierRunSummary,
  CourierWatchState,
  CrimesAutoConfig,
  BuyTargetsConfig,
  BuyTargetsStatus,
  GoldRunConfig,
  GoldRunOdds,
  GoldRunState,
  CrimesAutoStatus,
  FightClubFilterPrefs,
  RealEstateAutoConfig,
  RealEstateAutoStatus,
  FightClubHeroStats,
  InventoryAutoSellCriteria,
  QuickSellPriceBook,
  PendingCourierReturn,
  PendingTravel,
  PlayerStatsSnapshot,
  RealEstateAdvisorPreferences,
  StockMarketPollStatus,
  StreetIntelAutoConfig,
  StreetIntelAutoStatus,
  StreetRacingStatus,
} from './types';
import type { CarSnapshot, GearSnapshot, GymSnapshot, LoadoutSnapshot, PetMemoryEntry, PetSnapshot, StatSources } from './statBreakdown';
import type { AcademySnapshot, BloodlineSnapshot, CareersSnapshot } from './statAdvisorSources';
import {
  CAREER_AUTO_DEFAULT_ACCURACY_WEIGHTS,
  REAL_ESTATE_AUTO_DEFAULT_INTERVAL_HOURS,
  STORAGE_KEYS,
  STREET_INTEL_AUTO_DEFAULT_EXTREME_MIN_VALUE,
  STREET_INTEL_AUTO_DEFAULT_MIN_CARD_VALUE,
  STREET_INTEL_AUTO_DEFAULT_MIN_SUCCESS_PCT,
} from './constants';
import { DEFAULT_GOLD_RUN_CONFIG } from './goldRun';
import { DEFAULT_NOTIFICATION_PREFERENCES, type NotificationPreferences } from './notifications';
import { DEFAULT_PAGE_FEATURE_PREFERENCES, type PageFeaturePreferences } from './pageFeatures';
import { DEFAULT_REQUEST_LOG_PREFERENCES, type RequestLogPreferences } from './requestLog/preferences';
import type { PlayerIntelMods } from './streetIntelPredict';
import type { ArenaMasteryState } from './arenaMastery';
import { normaliseMemory, type ArenaOpponentMemory } from './arenaOpponentMemory';
import { DEFAULT_ARENA_GATE_CONFIG, type ArenaGateConfig, type ArenaQuotedFight } from './arenaGate';

// No job selected yet — the popup's job picker is what actually populates
// careerId/careerName/energyCost/otEnergyCost, from a live CareerCatalogEntry,
// the first time the player picks one.
const DEFAULT_CAREER_AUTO_CONFIG: CareerAutoConfig = {
  enabled: false,
  careerId: null,
  careerName: '',
  energyCost: 0,
  otEnergyCost: null,
  accuracyWeights: CAREER_AUTO_DEFAULT_ACCURACY_WEIGHTS,
  shiftMode: 'normal',
  useEnergyItems: false,
  energyDrinkKeep: 50,
  useFreeRefill: false,
};

export const DEFAULT_CAREER_ENERGY_STATUS: CareerEnergyStatus = { itemDay: '', itemsUsed: {}, itemEnergy: 0, refillDoneDay: null };

// Career Advisor goal mode: off by default.
export const DEFAULT_CAREER_GOALS_CONFIG: CareerGoalsConfig = {
  enabled: false,
  goals: [],
};

export const DEFAULT_CAREER_GOALS_STATUS: CareerGoalsStatus = {
  completed: [],
  queueFinishedAt: null,
  queueFinishedCareerId: null,
  lastReminderAt: null,
  lockedNotified: [],
};

/** "Big cards only" fields, replaced by `minCardValue` — read once to migrate. */
interface LegacyStreetIntelAutoConfig {
  bigCardsOnly?: boolean;
  bigCardFloor?: number;
}

const DEFAULT_STREET_INTEL_AUTO_CONFIG: StreetIntelAutoConfig = {
  enabled: false,
  minSuccessPct: STREET_INTEL_AUTO_DEFAULT_MIN_SUCCESS_PCT,
  // 'revealed' is the safe default — matches every install's existing
  // behavior before 'computed' existed. An existing stored config merges
  // this in automatically (see `getStreetIntelAutoConfig`) so nobody's
  // config silently opts into 'computed' on upgrade.
  oddsMode: 'revealed',
  // Smart scouting and smart complications stay opt-in; 'topPayout' is the
  // non-smart scouting behavior — see `StreetIntelAutoConfig.scoutMode`.
  scoutMode: 'topPayout',
  complicationMode: 'reuse',
  minCardValue: STREET_INTEL_AUTO_DEFAULT_MIN_CARD_VALUE,
  extremeMinEnabled: false,
  extremeMinValue: STREET_INTEL_AUTO_DEFAULT_EXTREME_MIN_VALUE,
};

// All three default off, no exception for `watchEnabled` — every kill switch
// in this extension exists so the player controls exactly when a background
// feature is and isn't running; defaulting any of them on would mean it can
// start acting before the player ever chose that, which defeats the point of
// having the switch at all. That outranks preserving detection's old
// always-on behavior for installs upgrading into this flag for the first
// time — an existing install simply starts with watch off until the player
// turns it on, same as every other auto feature already asks of them.
const DEFAULT_COURIER_AUTO_CONFIG: CourierAutoConfig = {
  watchEnabled: false,
  autoDispatchEnabled: false,
  autoOffloadEnabled: false,
};

// Both switches off by default, same convention as every other auto feature.
const DEFAULT_BUY_TARGETS_CONFIG: BuyTargetsConfig = {
  enabled: false,
  listingBuyerEnabled: false,
  targets: [],
};

const DEFAULT_BUY_TARGETS_STATUS: BuyTargetsStatus = {
  states: {},
  lastCycleAt: null,
  nextCheckAt: null,
  pausedMessage: null,
  pausedAt: null,
  waitingFor: null,
};

// Off by default, same convention as every other auto feature.
const DEFAULT_CRIMES_AUTO_CONFIG: CrimesAutoConfig = {
  enabled: false,
};

// Off by default: with it off, automations run exactly as they always have.
const DEFAULT_AUTOMATION_QUEUE_CONFIG: AutomationQueueConfig = {
  enabled: false,
  quietHoursEnabled: false,
  quietFromMin: 2 * 60, // 02:00, the player's choice (2026-11-11)
  quietToMin: 10 * 60, // 10:00
};

// Off by default, same convention as every other auto feature.
const DEFAULT_AUTOMATION_CATCH_UP_CONFIG: AutomationCatchUpConfig = {
  enabled: false,
};

// Off by default, same convention as every other auto feature.
const DEFAULT_REAL_ESTATE_AUTO_CONFIG: RealEstateAutoConfig = {
  enabled: false,
  intervalHours: REAL_ESTATE_AUTO_DEFAULT_INTERVAL_HOURS,
};

// 24h matches this account's own observed collection habit (see the Real
// Estate advisor's derivation) — a reasonable default for any install,
// adjustable live from the overlay's own cadence chips.
const DEFAULT_REAL_ESTATE_ADVISOR_PREFERENCES: RealEstateAdvisorPreferences = {
  basis: 'measured',
  cadenceHours: 24,
};

async function get<T>(key: string, fallback: T): Promise<T> {
  const result = await chrome.storage.local.get(key);
  return (result[key] as T) ?? fallback;
}

async function set(key: string, value: unknown): Promise<void> {
  await chrome.storage.local.set({ [key]: value });
}

async function remove(key: string): Promise<void> {
  await chrome.storage.local.remove(key);
}

export const storage = {
  getLatestStats: () => get<PlayerStatsSnapshot | null>(STORAGE_KEYS.LATEST_STATS, null),
  setLatestStats: (v: PlayerStatsSnapshot) => set(STORAGE_KEYS.LATEST_STATS, v),

  getPendingTravel: () => get<PendingTravel | null>(STORAGE_KEYS.PENDING_TRAVEL, null),
  setPendingTravel: (v: PendingTravel) => set(STORAGE_KEYS.PENDING_TRAVEL, v),
  clearPendingTravel: () => remove(STORAGE_KEYS.PENDING_TRAVEL),

  getFightClubStats: () => get<(FightClubHeroStats & { timestamp: number }) | null>(STORAGE_KEYS.FIGHT_CLUB_STATS, null),
  setFightClubStats: (v: FightClubHeroStats & { timestamp: number }) => set(STORAGE_KEYS.FIGHT_CLUB_STATS, v),

  getFightClubFilter: () => get<FightClubFilterPrefs | null>(STORAGE_KEYS.FIGHT_CLUB_FILTER, null),
  setFightClubFilter: (v: FightClubFilterPrefs) => set(STORAGE_KEYS.FIGHT_CLUB_FILTER, v),

  // Simple boolean-pair default — no merge-with-defaults needed, same shape
  // as Fight Club's filter prefs above.

  // Merged with the empty book so a book stored before a map was added
  // (0.33.0 had no `quotesByName`) still reads with every map present.
  getQuickSellPriceBook: async (): Promise<QuickSellPriceBook> => {
    const stored = await get<Partial<QuickSellPriceBook>>(STORAGE_KEYS.QUICK_SELL_PRICE_BOOK, {});
    return { shopByInv: {}, shopByName: {}, quotes: {}, quotesByName: {}, ...stored };
  },
  setQuickSellPriceBook: (v: QuickSellPriceBook) => set(STORAGE_KEYS.QUICK_SELL_PRICE_BOOK, v),

  getInventoryAutoSellCriteria: async (): Promise<InventoryAutoSellCriteria> => {
    const stored = await get<Partial<InventoryAutoSellCriteria>>(STORAGE_KEYS.INVENTORY_AUTO_SELL_CRITERIA, {});
    return { rarities: [], slots: [], maxUpgrade: null, maxPrice: null, neverSell: [], ...stored };
  },
  setInventoryAutoSellCriteria: (v: InventoryAutoSellCriteria) => set(STORAGE_KEYS.INVENTORY_AUTO_SELL_CRITERIA, v),

  // Merged with the defaults rather than returned as-is: a notification type added
  // in a later version won't exist yet in an existing install's stored object, and
  // should still come back enabled (the "default enabled" rule applies to new
  // notification types too, not just what existed when the player first set prefs).
  getNotificationPreferences: async (): Promise<NotificationPreferences> => {
    const stored = await get<Partial<NotificationPreferences>>(STORAGE_KEYS.NOTIFICATION_PREFERENCES, {});
    return { ...DEFAULT_NOTIFICATION_PREFERENCES, ...stored };
  },
  setNotificationPreferences: (v: NotificationPreferences) => set(STORAGE_KEYS.NOTIFICATION_PREFERENCES, v),

  // Same "merge with defaults" reasoning as notification prefs — a page feature
  // added in a later version should come back enabled for an existing install too.
  getPageFeaturePreferences: async (): Promise<PageFeaturePreferences> => {
    const stored = await get<Partial<PageFeaturePreferences>>(STORAGE_KEYS.PAGE_FEATURE_PREFERENCES, {});
    return { ...DEFAULT_PAGE_FEATURE_PREFERENCES, ...stored };
  },
  setPageFeaturePreferences: (v: PageFeaturePreferences) => set(STORAGE_KEYS.PAGE_FEATURE_PREFERENCES, v),

  // Same merge-with-defaults treatment as the two above, so a preference added in
  // a later version resolves rather than coming back undefined — which for
  // `retentionDays` would mean a NaN cutoff and a sweep that deletes everything.
  getRequestLogPreferences: async (): Promise<RequestLogPreferences> => {
    const stored = await get<Partial<RequestLogPreferences>>(STORAGE_KEYS.REQUEST_LOG_PREFERENCES, {});
    return { ...DEFAULT_REQUEST_LOG_PREFERENCES, ...stored };
  },
  setRequestLogPreferences: (v: RequestLogPreferences) => set(STORAGE_KEYS.REQUEST_LOG_PREFERENCES, v),

  // Highest `requestLog.id` included in the last full or "new since last
  // export" download — what the next incremental export starts after. null
  // until the first export.
  getRequestLogExportCursor: () => get<number | null>(STORAGE_KEYS.REQUEST_LOG_EXPORT_CURSOR, null),
  setRequestLogExportCursor: (v: number) => set(STORAGE_KEYS.REQUEST_LOG_EXPORT_CURSOR, v),
  /** When the last archive export was downloaded (any kind). */
  getRequestLogLastExportAt: () => get<number | null>(STORAGE_KEYS.REQUEST_LOG_LAST_EXPORT_AT, null),
  setRequestLogLastExportAt: (v: number) => set(STORAGE_KEYS.REQUEST_LOG_LAST_EXPORT_AT, v),
  /** The export reminder level already notified since the last export, so
   *  each level notifies once. */
  getRequestLogExportReminded: () => get<string | null>(STORAGE_KEYS.REQUEST_LOG_EXPORT_REMINDED, null),
  setRequestLogExportReminded: (v: string | null) => set(STORAGE_KEYS.REQUEST_LOG_EXPORT_REMINDED, v),

  getLastCourierRun: () => get<CourierRunSummary | null>(STORAGE_KEYS.LAST_COURIER_RUN, null),
  setLastCourierRun: (v: CourierRunSummary) => set(STORAGE_KEYS.LAST_COURIER_RUN, v),

  // Merge-with-defaults, same reasoning as notification/page-feature prefs — a
  // config field added in a later version (e.g. a new accuracy weight) should
  // still resolve for an existing install rather than coming back undefined.
  getCareerAutoConfig: async (): Promise<CareerAutoConfig> => {
    const stored = await get<Partial<CareerAutoConfig>>(STORAGE_KEYS.CAREER_AUTO_CONFIG, {});
    return { ...DEFAULT_CAREER_AUTO_CONFIG, ...stored };
  },
  setCareerAutoConfig: (v: CareerAutoConfig) => set(STORAGE_KEYS.CAREER_AUTO_CONFIG, v),

  // Background-owned runtime state (last shift, tracked cooldown, pause reason)
  // — simple nullable, same as `getLastCourierRun`, not merged with defaults
  // since there's no "default" shift result to fall back to.
  getCareerAutoStatus: () => get<CareerAutoStatus | null>(STORAGE_KEYS.CAREER_AUTO_STATUS, null),
  setCareerAutoStatus: (v: CareerAutoStatus) => set(STORAGE_KEYS.CAREER_AUTO_STATUS, v),

  getCareerGoalsConfig: async (): Promise<CareerGoalsConfig> => {
    const stored = await get<Partial<CareerGoalsConfig>>(STORAGE_KEYS.CAREER_GOALS_CONFIG, {});
    return { ...DEFAULT_CAREER_GOALS_CONFIG, ...stored };
  },
  setCareerGoalsConfig: (v: CareerGoalsConfig) => set(STORAGE_KEYS.CAREER_GOALS_CONFIG, v),
  getCareerGoalsStatus: async (): Promise<CareerGoalsStatus> => {
    const stored = await get<Partial<CareerGoalsStatus>>(STORAGE_KEYS.CAREER_GOALS_STATUS, {});
    return { ...DEFAULT_CAREER_GOALS_STATUS, ...stored };
  },
  setCareerGoalsStatus: (v: CareerGoalsStatus) => set(STORAGE_KEYS.CAREER_GOALS_STATUS, v),
  getCareerEnergyStatus: async (): Promise<CareerEnergyStatus> => ({
    ...DEFAULT_CAREER_ENERGY_STATUS,
    ...(await get<Partial<CareerEnergyStatus>>(STORAGE_KEYS.CAREER_ENERGY_STATUS, {})),
  }),
  setCareerEnergyStatus: (v: CareerEnergyStatus) => set(STORAGE_KEYS.CAREER_ENERGY_STATUS, v),

  // Same merge-with-defaults/simple-nullable split as the Career Auto pair above.
  getStreetIntelAutoConfig: async (): Promise<StreetIntelAutoConfig> => {
    const stored = await get<Partial<StreetIntelAutoConfig> & LegacyStreetIntelAutoConfig>(STORAGE_KEYS.STREET_INTEL_AUTO_CONFIG, {});
    const { bigCardsOnly, bigCardFloor, ...rest } = stored;
    const config = { ...DEFAULT_STREET_INTEL_AUTO_CONFIG, ...rest };
    // A config saved before the minimum card value replaced "Big cards only"
    // keeps what it did: its floor if that was on, no minimum if it was off.
    if (rest.minCardValue === undefined && Object.keys(stored).length > 0) {
      config.minCardValue = bigCardsOnly === true ? (bigCardFloor ?? STREET_INTEL_AUTO_DEFAULT_MIN_CARD_VALUE) : 0;
    }
    return config;
  },
  setStreetIntelAutoConfig: (v: StreetIntelAutoConfig) => set(STORAGE_KEYS.STREET_INTEL_AUTO_CONFIG, v),

  getStreetIntelAutoStatus: () => get<StreetIntelAutoStatus | null>(STORAGE_KEYS.STREET_INTEL_AUTO_STATUS, null),
  setStreetIntelAutoStatus: (v: StreetIntelAutoStatus) => set(STORAGE_KEYS.STREET_INTEL_AUTO_STATUS, v),
  /** The player's own Street Intel modifiers, from the latest scout or Street Intel page, for
   *  pre-scout odds — see `@/shared/streetIntelPredict`. Background-only writer
   *  (background/features/streetIntel/playerMods.ts). */
  getStreetIntelPlayerMods: () => get<PlayerIntelMods | null>(STORAGE_KEYS.STREET_INTEL_PLAYER_MODS, null),
  setStreetIntelPlayerMods: (v: PlayerIntelMods) => set(STORAGE_KEYS.STREET_INTEL_PLAYER_MODS, v),
  /** Complications resolved since `SEED_CUTOFF`, manual and automated — see
   *  background/features/streetIntel/complicationTally.ts. Background-only writer. */
  getStreetIntelComplicationTally: () => get<ComplicationTypeStats>(STORAGE_KEYS.STREET_INTEL_COMPLICATION_TALLY, {}),
  setStreetIntelComplicationTally: (v: ComplicationTypeStats) => set(STORAGE_KEYS.STREET_INTEL_COMPLICATION_TALLY, v),
  /** Street Intel Analytics' one-time history load — see
   *  background/features/streetIntel/analytics/. Null until the seed is in.
   *  A bare number is a load 0.52.0 finished in one go. */
  getStreetIntelAnalyticsSeeded: () => get<StreetIntelAnalyticsSeedState | number | null>(STORAGE_KEYS.STREET_INTEL_ANALYTICS_SEEDED, null),
  setStreetIntelAnalyticsSeeded: (v: StreetIntelAnalyticsSeedState) => set(STORAGE_KEYS.STREET_INTEL_ANALYTICS_SEEDED, v),

  // Same merge-with-defaults reasoning as the prefs above.
  getRealEstateAdvisorPreferences: async (): Promise<RealEstateAdvisorPreferences> => {
    const stored = await get<Partial<RealEstateAdvisorPreferences>>(STORAGE_KEYS.REAL_ESTATE_ADVISOR_PREFERENCES, {});
    return { ...DEFAULT_REAL_ESTATE_ADVISOR_PREFERENCES, ...stored };
  },
  setRealEstateAdvisorPreferences: (v: RealEstateAdvisorPreferences) => set(STORAGE_KEYS.REAL_ESTATE_ADVISOR_PREFERENCES, v),

  // Plain boolean, not merged with a default object like the prefs above —
  // there's no "default" backfill state to fall back to, just done or not.
  getStockMarketBackfillDone: () => get<boolean>(STORAGE_KEYS.STOCK_MARKET_BACKFILL_DONE, false),
  setStockMarketBackfillDone: (v: boolean) => set(STORAGE_KEYS.STOCK_MARKET_BACKFILL_DONE, v),

  // Same simple-nullable shape as Career Auto's status pair — no default
  // worth merging in for "has this ever run".
  getStockMarketPollStatus: () => get<StockMarketPollStatus>(STORAGE_KEYS.STOCK_MARKET_POLL_STATUS, { lastPollAt: null, lastError: null, paused: false }),
  setStockMarketPollStatus: (v: StockMarketPollStatus) => set(STORAGE_KEYS.STOCK_MARKET_POLL_STATUS, v),

  // Merge-with-defaults, same reasoning as Career/Street Intel Auto's config —
  // a field added later should still resolve for an existing install.
  getCourierAutoConfig: async (): Promise<CourierAutoConfig> => {
    const stored = await get<Partial<CourierAutoConfig>>(STORAGE_KEYS.COURIER_AUTO_CONFIG, {});
    return { ...DEFAULT_COURIER_AUTO_CONFIG, ...stored };
  },
  setCourierAutoConfig: (v: CourierAutoConfig) => set(STORAGE_KEYS.COURIER_AUTO_CONFIG, v),

  // Background-owned runtime state — simple nullable-default, no "default open
  // state" to merge in beyond "nothing checked yet".
  getCourierWatchState: () =>
    get<CourierWatchState>(STORAGE_KEYS.COURIER_WATCH_STATE, { destinationOpenUntil: null, lastCheckedAt: 0, lastProbeResult: null, openRoute: null }),
  setCourierWatchState: (v: CourierWatchState) => set(STORAGE_KEYS.COURIER_WATCH_STATE, v),

  // Empty array default — no pets in flight yet.
  getPendingCourierReturns: () => get<PendingCourierReturn[]>(STORAGE_KEYS.PENDING_COURIER_RETURNS, []),
  setPendingCourierReturns: (v: PendingCourierReturn[]) => set(STORAGE_KEYS.PENDING_COURIER_RETURNS, v),

  // Same merge-with-defaults/simple-nullable split as the Career Auto pair above.
  getCrimesAutoConfig: async (): Promise<CrimesAutoConfig> => {
    const stored = await get<Partial<CrimesAutoConfig>>(STORAGE_KEYS.CRIMES_AUTO_CONFIG, {});
    return { ...DEFAULT_CRIMES_AUTO_CONFIG, ...stored };
  },
  setCrimesAutoConfig: (v: CrimesAutoConfig) => set(STORAGE_KEYS.CRIMES_AUTO_CONFIG, v),

  getCrimesAutoStatus: () => get<CrimesAutoStatus | null>(STORAGE_KEYS.CRIMES_AUTO_STATUS, null),
  setCrimesAutoStatus: (v: CrimesAutoStatus) => set(STORAGE_KEYS.CRIMES_AUTO_STATUS, v),

  // Same simple-nullable shape as Crimes Auto's own status above — no
  // "today" merge to do, see `StreetRacingStatus`'s own doc.
  getStreetRacingStatus: () => get<StreetRacingStatus | null>(STORAGE_KEYS.STREET_RACING_STATUS, null),
  setStreetRacingStatus: (v: StreetRacingStatus) => set(STORAGE_KEYS.STREET_RACING_STATUS, v),

  // Player-marked "protect this vehicle" list for the Garage & Dealership
  // overlay — a purely local concept, not anything the game itself tracks
  // (unlike `isEquipped`, which the server already enforces). Plain array
  // of `GarageCar.id`, empty by default; no merge-with-defaults needed,
  // same shape as `PendingCourierReturns`.
  getGarageDoNotTouch: () => get<number[]>(STORAGE_KEYS.GARAGE_DO_NOT_TOUCH, []),
  setGarageDoNotTouch: (v: number[]) => set(STORAGE_KEYS.GARAGE_DO_NOT_TOUCH, v),

  // `null` until the reminder has run once — see watcher.ts's bootstrap.
  getArenaWatchStatus: () => get<ArenaWatchStatus | null>(STORAGE_KEYS.ARENA_WATCH_STATUS, null),
  setArenaWatchStatus: (v: ArenaWatchStatus) => set(STORAGE_KEYS.ARENA_WATCH_STATUS, v),

  // Written by the in-page fight advisor from captured `preview_loadout` and
  // `attack` responses; `null` until one of those has been seen.
  getArenaMyProfile: () => get<ArenaMyProfile | null>(STORAGE_KEYS.ARENA_MY_PROFILE, null),
  setArenaMyProfile: (v: ArenaMyProfile) => set(STORAGE_KEYS.ARENA_MY_PROFILE, v),
  /** Arena Mastery progress — the Ticket Exchange's record plus boss wins
   *  since (see `@/shared/arenaMastery`). Written by the content script. */
  getArenaMastery: () => get<ArenaMasteryState>(STORAGE_KEYS.ARENA_MASTERY, { syncedAt: null, ticketsHeld: null, beaten: [], winsSinceSync: 0 }),
  setArenaMastery: (v: ArenaMasteryState) => set(STORAGE_KEYS.ARENA_MASTERY, v),

  // Live verdict-vs-result record, written by the fight advisor; `null`
  // until its first judged fight.
  getArenaTrackRecord: () => get<ArenaTrackRecord | null>(STORAGE_KEYS.ARENA_TRACK_RECORD, null),
  setArenaTrackRecord: (v: ArenaTrackRecord) => set(STORAGE_KEYS.ARENA_TRACK_RECORD, v),

  // Fresh lineups' expected points this loadout, written by the fight
  // advisor; `null` until its first.
  getRealEstateVaults: () => get<RealEstateVaultState | null>(STORAGE_KEYS.REAL_ESTATE_VAULTS, null),
  setRealEstateVaults: (v: RealEstateVaultState) => set(STORAGE_KEYS.REAL_ESTATE_VAULTS, v),

  getArenaLineupPoints: () => get<ArenaLineupPoints | null>(STORAGE_KEYS.ARENA_LINEUP_POINTS, null),
  setArenaLineupPoints: (v: ArenaLineupPoints) => set(STORAGE_KEYS.ARENA_LINEUP_POINTS, v),

  getArenaOpponentMemory: async (): Promise<ArenaOpponentMemory> => normaliseMemory(await get<ArenaOpponentMemory>(STORAGE_KEYS.ARENA_OPPONENT_MEMORY, {})),
  setArenaOpponentMemory: (v: ArenaOpponentMemory) => set(STORAGE_KEYS.ARENA_OPPONENT_MEMORY, v),

  getArenaGateConfig: async (): Promise<ArenaGateConfig> => ({ ...DEFAULT_ARENA_GATE_CONFIG, ...(await get<Partial<ArenaGateConfig>>(STORAGE_KEYS.ARENA_GATE_CONFIG, {})) }),
  setArenaGateConfig: (v: ArenaGateConfig) => set(STORAGE_KEYS.ARENA_GATE_CONFIG, v),

  getArenaSeasonStart: () => get<number | null>(STORAGE_KEYS.ARENA_SEASON_START, null),
  setArenaSeasonStart: (v: number) => set(STORAGE_KEYS.ARENA_SEASON_START, v),

  getArenaQuoteRecord: () => get<ArenaQuotedFight[]>(STORAGE_KEYS.ARENA_QUOTE_RECORD, []),
  setArenaQuoteRecord: (v: ArenaQuotedFight[]) => set(STORAGE_KEYS.ARENA_QUOTE_RECORD, v),

  // Same merge-with-defaults/simple-nullable split as the Crimes Auto pair.
  getAutomationQueueConfig: async (): Promise<AutomationQueueConfig> => {
    const stored = await get<Partial<AutomationQueueConfig>>(STORAGE_KEYS.AUTOMATION_QUEUE_CONFIG, {});
    return { ...DEFAULT_AUTOMATION_QUEUE_CONFIG, ...stored };
  },
  setAutomationQueueConfig: (v: AutomationQueueConfig) => set(STORAGE_KEYS.AUTOMATION_QUEUE_CONFIG, v),
  /** Changes some fields, keeping the rest (several screens write this key). */
  updateAutomationQueueConfig: async (change: Partial<AutomationQueueConfig>): Promise<void> => {
    const current = await storage.getAutomationQueueConfig();
    await set(STORAGE_KEYS.AUTOMATION_QUEUE_CONFIG, { ...current, ...change });
  },

  getAutomationCatchUpConfig: async (): Promise<AutomationCatchUpConfig> => {
    const stored = await get<Partial<AutomationCatchUpConfig>>(STORAGE_KEYS.AUTOMATION_CATCH_UP_CONFIG, {});
    return { ...DEFAULT_AUTOMATION_CATCH_UP_CONFIG, ...stored };
  },
  setAutomationCatchUpConfig: (v: AutomationCatchUpConfig) => set(STORAGE_KEYS.AUTOMATION_CATCH_UP_CONFIG, v),
  getAutomationCatchUpStatus: () => get<AutomationCatchUpStatus>(STORAGE_KEYS.AUTOMATION_CATCH_UP_STATUS, { lastAt: null, items: [] }),
  setAutomationCatchUpStatus: (v: AutomationCatchUpStatus) => set(STORAGE_KEYS.AUTOMATION_CATCH_UP_STATUS, v),

  getAutomationQueueLog: () => get<AutomationQueueLogEntry[]>(STORAGE_KEYS.AUTOMATION_QUEUE_LOG, []),
  setAutomationQueueLog: (v: AutomationQueueLogEntry[]) => set(STORAGE_KEYS.AUTOMATION_QUEUE_LOG, v),

  getAutomationStopLog: () => get<AutomationStopLogEntry[]>(STORAGE_KEYS.AUTOMATION_STOP_LOG, []),
  setAutomationStopLog: (v: AutomationStopLogEntry[]) => set(STORAGE_KEYS.AUTOMATION_STOP_LOG, v),

  // Dashboard → Combat Stats sources; each null until its page has been read.
  getStatSources: async (): Promise<StatSources> => ({
    gym: await get<GymSnapshot | null>(STORAGE_KEYS.STAT_SRC_GYM, null),
    gear: await get<GearSnapshot | null>(STORAGE_KEYS.STAT_SRC_GEAR, null),
    pet: await get<PetSnapshot | null>(STORAGE_KEYS.STAT_SRC_PET, null),
    car: await get<CarSnapshot | null>(STORAGE_KEYS.STAT_SRC_CAR, null),
    loadout: await get<LoadoutSnapshot | null>(STORAGE_KEYS.STAT_SRC_LOADOUT, null),
    academy: await get<AcademySnapshot | null>(STORAGE_KEYS.STAT_SRC_ACADEMY, null),
    bloodline: await get<BloodlineSnapshot | null>(STORAGE_KEYS.STAT_SRC_BLOODLINE, null),
    careers: await get<CareersSnapshot | null>(STORAGE_KEYS.STAT_SRC_CAREERS, null),
    petMemory: await get<Record<string, PetMemoryEntry>>(STORAGE_KEYS.STAT_PET_MEMORY, {}),
  }),
  /** Remembers the active pet's real stats (see PetMemoryEntry). Read and
   *  merged so other pets' entries are kept; an older reading never replaces
   *  a newer one. */
  rememberActivePet: async (pet: PetSnapshot): Promise<void> => {
    const memory = await get<Record<string, PetMemoryEntry>>(STORAGE_KEYS.STAT_PET_MEMORY, {});
    const key = pet.name.toLowerCase();
    if (memory[key] && memory[key].at > pet.at) return;
    memory[key] = { name: pet.name, rarity: pet.rarity, trained: pet.trained, inCombat: pet.inCombat, at: pet.at };
    await set(STORAGE_KEYS.STAT_PET_MEMORY, memory);
  },
  getPetScanState: () =>
    get<PetScanState>(STORAGE_KEYS.PET_SCAN_STATE, { mode: 'read', running: false, startedAt: null, finishedAt: null, total: 0, done: 0, current: null, read: [], spent: [], skipped: [], error: null, restored: null, stopRequested: false }),
  setPetScanState: (v: PetScanState) => set(STORAGE_KEYS.PET_SCAN_STATE, v),
  setStatSourceAcademy: (v: AcademySnapshot) => set(STORAGE_KEYS.STAT_SRC_ACADEMY, v),
  setStatSourceBloodline: (v: BloodlineSnapshot) => set(STORAGE_KEYS.STAT_SRC_BLOODLINE, v),
  getStatSourceCareers: () => get<CareersSnapshot | null>(STORAGE_KEYS.STAT_SRC_CAREERS, null),
  setStatSourceCareers: (v: CareersSnapshot) => set(STORAGE_KEYS.STAT_SRC_CAREERS, v),
  setStatSourceGym: (v: GymSnapshot) => set(STORAGE_KEYS.STAT_SRC_GYM, v),
  setStatSourceGear: (v: GearSnapshot) => set(STORAGE_KEYS.STAT_SRC_GEAR, v),
  setStatSourcePet: (v: PetSnapshot) => set(STORAGE_KEYS.STAT_SRC_PET, v),
  setStatSourceCar: (v: CarSnapshot) => set(STORAGE_KEYS.STAT_SRC_CAR, v),
  setStatSourceLoadout: (v: LoadoutSnapshot) => set(STORAGE_KEYS.STAT_SRC_LOADOUT, v),

  getRealEstateAutoConfig: async (): Promise<RealEstateAutoConfig> => {
    const stored = await get<Partial<RealEstateAutoConfig>>(STORAGE_KEYS.REAL_ESTATE_AUTO_CONFIG, {});
    return { ...DEFAULT_REAL_ESTATE_AUTO_CONFIG, ...stored };
  },
  setRealEstateAutoConfig: (v: RealEstateAutoConfig) => set(STORAGE_KEYS.REAL_ESTATE_AUTO_CONFIG, v),

  getRealEstateAutoStatus: () => get<RealEstateAutoStatus | null>(STORAGE_KEYS.REAL_ESTATE_AUTO_STATUS, null),
  setRealEstateAutoStatus: (v: RealEstateAutoStatus) => set(STORAGE_KEYS.REAL_ESTATE_AUTO_STATUS, v),

  getStaleGameTabs: () => get<StaleGameTabs | null>(STORAGE_KEYS.STALE_GAME_TABS, null),
  setStaleGameTabs: (v: StaleGameTabs) => set(STORAGE_KEYS.STALE_GAME_TABS, v),
  clearStaleGameTabs: () => remove(STORAGE_KEYS.STALE_GAME_TABS),

  getGoldRunConfig: async (): Promise<GoldRunConfig> => ({ ...DEFAULT_GOLD_RUN_CONFIG, ...(await get<Partial<GoldRunConfig>>(STORAGE_KEYS.GOLD_RUN_CONFIG, {})) }),
  setGoldRunConfig: (v: GoldRunConfig) => set(STORAGE_KEYS.GOLD_RUN_CONFIG, v),

  getGoldRunState: () => get<GoldRunState | null>(STORAGE_KEYS.GOLD_RUN_STATE, null),
  setGoldRunState: (v: GoldRunState) => set(STORAGE_KEYS.GOLD_RUN_STATE, v),

  getGoldRunOdds: () => get<GoldRunOdds>(STORAGE_KEYS.GOLD_RUN_ODDS, {}),
  setGoldRunOdds: (v: GoldRunOdds) => set(STORAGE_KEYS.GOLD_RUN_ODDS, v),

  // Buy Targets: the config is written by the item-page card and the
  // Dashboard (the player); the status only by the background runner.
  getBuyTargetsConfig: async (): Promise<BuyTargetsConfig> => ({ ...DEFAULT_BUY_TARGETS_CONFIG, ...(await get<Partial<BuyTargetsConfig>>(STORAGE_KEYS.BUY_TARGETS_CONFIG, {})) }),
  setBuyTargetsConfig: (v: BuyTargetsConfig) => set(STORAGE_KEYS.BUY_TARGETS_CONFIG, v),
  getBuyTargetsStatus: async (): Promise<BuyTargetsStatus> => ({ ...DEFAULT_BUY_TARGETS_STATUS, ...(await get<Partial<BuyTargetsStatus>>(STORAGE_KEYS.BUY_TARGETS_STATUS, {})) }),
  setBuyTargetsStatus: (v: BuyTargetsStatus) => set(STORAGE_KEYS.BUY_TARGETS_STATUS, v),

  clearAll: () => chrome.storage.local.remove(Object.values(STORAGE_KEYS)),
};
