import type { District } from './types';

export const GAME_ORIGIN = 'https://www.thefifthfamily.com';

export const STORAGE_KEYS = {
  LATEST_STATS: 'ff_latest_stats',
  PENDING_TRAVEL: 'ff_pending_travel',
  NOTIFICATION_PREFERENCES: 'ff_notification_preferences',
  FIGHT_CLUB_STATS: 'ff_fight_club_stats',
  FIGHT_CLUB_FILTER: 'ff_fight_club_filter',
  PAGE_FEATURE_PREFERENCES: 'ff_page_feature_preferences',
  REQUEST_LOG_PREFERENCES: 'ff_request_log_preferences',
  REQUEST_LOG_EXPORT_CURSOR: 'ff_request_log_export_cursor',
  REQUEST_LOG_LAST_EXPORT_AT: 'ff_request_log_last_export_at',
  REQUEST_LOG_EXPORT_REMINDED: 'ff_request_log_export_reminded',
  LAST_COURIER_RUN: 'ff_last_courier_run',
  CAREER_AUTO_CONFIG: 'ff_career_auto_config',
  CAREER_AUTO_STATUS: 'ff_career_auto_status',
  CAREER_GOALS_CONFIG: 'ff_career_goals_config',
  CAREER_GOALS_STATUS: 'ff_career_goals_status',
  CAREER_ENERGY_STATUS: 'ff_career_energy_status',
  STREET_INTEL_AUTO_CONFIG: 'ff_street_intel_auto_config',
  STREET_INTEL_AUTO_STATUS: 'ff_street_intel_auto_status',
  STREET_INTEL_COMPLICATION_TALLY: 'ff_street_intel_complication_tally',
  STREET_INTEL_ANALYTICS_SEEDED: 'ff_street_intel_analytics_seeded',
  STREET_INTEL_PLAYER_MODS: 'ff_street_intel_player_mods',
  REAL_ESTATE_ADVISOR_PREFERENCES: 'ff_real_estate_advisor_preferences',
  STOCK_MARKET_BACKFILL_DONE: 'ff_stock_market_backfill_done',
  STOCK_MARKET_POLL_STATUS: 'ff_stock_market_poll_status',
  COURIER_AUTO_CONFIG: 'ff_courier_auto_config',
  COURIER_WATCH_STATE: 'ff_courier_watch_state',
  PENDING_COURIER_RETURNS: 'ff_pending_courier_returns',
  GOLD_RUN_CONFIG: 'ff_gold_run_config',
  GOLD_RUN_STATE: 'ff_gold_run_state',
  GOLD_RUN_ODDS: 'ff_gold_run_odds',
  CRIMES_AUTO_CONFIG: 'ff_crimes_auto_config',
  CRIMES_AUTO_STATUS: 'ff_crimes_auto_status',
  STREET_RACING_STATUS: 'ff_street_racing_status',
  GARAGE_DO_NOT_TOUCH: 'ff_garage_do_not_touch',
  ARENA_WATCH_STATUS: 'ff_arena_watch_status',
  ARENA_MY_PROFILE: 'ff_arena_my_profile',
  ARENA_MASTERY: 'ff_arena_mastery',
  ARENA_TRACK_RECORD: 'ff_arena_track_record',
  ARENA_LINEUP_POINTS: 'ff_arena_lineup_points',
  ARENA_OPPONENT_MEMORY: 'ff_arena_opponent_memory',
  ARENA_OPPONENT_MEMORY_SEEDED: 'ff_arena_opponent_memory_seeded',
  ARENA_GATE_CONFIG: 'ff_arena_gate_config',
  ARENA_QUOTE_RECORD: 'ff_arena_quote_record',
  ARENA_SEASON_START: 'ff_arena_season_start',
  REAL_ESTATE_VAULTS: 'ff_real_estate_vaults',
  QUICK_SELL_PRICE_BOOK: 'ff_quick_sell_price_book',
  INVENTORY_AUTO_SELL_CRITERIA: 'ff_inventory_auto_sell_criteria',
  REAL_ESTATE_AUTO_CONFIG: 'ff_real_estate_auto_config',
  REAL_ESTATE_AUTO_STATUS: 'ff_real_estate_auto_status',
  STALE_GAME_TABS: 'ff_stale_game_tabs',
  AUTOMATION_QUEUE_CONFIG: 'ff_automation_queue_config',
  AUTOMATION_QUEUE_LOG: 'ff_automation_queue_log',
  AUTOMATION_CATCH_UP_CONFIG: 'ff_automation_catch_up_config',
  AUTOMATION_CATCH_UP_STATUS: 'ff_automation_catch_up_status',
  AUTOMATION_STOP_LOG: 'ff_automation_stop_log',
  // Dashboard → Combat Stats sources (shared/statBreakdown.ts), one key each: the
  // page capture and the Refresh button both write them, never the same one.
  STAT_SRC_GYM: 'ff_stat_src_gym',
  STAT_SRC_GEAR: 'ff_stat_src_gear',
  STAT_SRC_PET: 'ff_stat_src_pet',
  STAT_SRC_CAR: 'ff_stat_src_car',
  STAT_SRC_LOADOUT: 'ff_stat_src_loadout',
  STAT_SRC_ACADEMY: 'ff_stat_src_academy',
  STAT_SRC_BLOODLINE: 'ff_stat_src_bloodline',
  STAT_SRC_CAREERS: 'ff_stat_src_careers',
  STAT_PET_MEMORY: 'ff_stat_pet_memory',
  PET_SCAN_STATE: 'ff_pet_scan_state',
  BUY_TARGETS_CONFIG: 'ff_buy_targets_config',
  BUY_TARGETS_STATUS: 'ff_buy_targets_status',
} as const;

// Storage keys and alarm names left behind by the removed Arena Auto-Attack
// feature (removed 2026-09-24, see docs/arena-combat-mechanics.md). Cleared
// once on background startup so nothing stale lingers in a long-installed
// profile.
export const LEGACY_ARENA_AUTO_STORAGE_KEYS = ['ff_arena_auto_config', 'ff_arena_auto_status'] as const;
export const LEGACY_ARENA_AUTO_ALARM = 'ff-arena-auto';

// Left behind by the removed Halloween Fury Catcher (removed 2026-11-03).
// Cleared once on background startup, same as Arena Auto's above.
export const LEGACY_FURY_CATCHER_STORAGE_KEYS = ['ff_fury_catcher_config', 'ff_fury_catcher_status'] as const;
export const LEGACY_FURY_CATCHER_ALARM = 'ff-fury-catcher';
export const LEGACY_FURY_CATCHER_PREF_KEYS = { page: 'furyCatcherPanel', notification: 'furyCatcherStopped', health: 'furyCatcher' } as const;

export const ALARM_NAMES = {
  TRAVEL_ARRIVAL: 'ff-travel-arrival',
  STREET_INTEL_POLL: 'ff-street-intel-poll',
  REQUEST_LOG_SWEEP: 'ff-request-log-sweep',
  CAREER_AUTO: 'ff-career-auto',
  STREET_INTEL_AUTO: 'ff-street-intel-auto',
  STOCK_MARKET_POLL: 'ff-stock-market-poll',
  SMUGGLING_DEST_POLL: 'ff-smuggling-dest-poll',
  SMUGGLING_COURIER_RETURN: 'ff-smuggling-courier-return',
  CRIMES_AUTO: 'ff-crimes-auto',
  ARENA_WATCH: 'ff-arena-watch',
  REAL_ESTATE_VAULT: 'ff-real-estate-vault',
  REAL_ESTATE_AUTO: 'ff-real-estate-auto',
  GOLD_RUN_PAUSE_EXPIRY: 'ff-gold-run-pause-expiry',
  AUTOMATION_CATCH_UP: 'ff-automation-catch-up',
  BUY_TARGETS: 'ff-buy-targets',
} as const;

// --- Request log retention ---------------------------------------------------
//
// Sizing is grounded in this account's own measured traffic rather than a guess:
// the 2026-07-22 → 2026-08-08 export holds 9,135 price snapshots over 17 days
// (~537 `panel.php` views/day), and the two background pollers add a further
// 144/day (market, 10-min) + 288/day (street intel, 5-min). With player-driven
// actions that lands around 1,500 requests/day.
//
// Bodies are gzipped before they are stored (see requestLog/compress.ts). Panel
// responses are HTML fragments carrying a large inlined <style> block that is
// byte-identical on every response, so they compress by roughly 10× — which is
// what makes a 30-day window affordable (~75 MB) where storing raw text would not
// have been (~750 MB). Shorten this if you would rather trade history for space.
export const REQUEST_LOG_RETENTION_DAYS = 30;

// Secondary constraint, independent of age: a size budget. Bytes are the resource
// that actually runs out, and the row cap this replaces was a proxy calibrated
// against a request rate that turned out to be wrong by 14x — measured traffic is
// ~21,700 requests/day, not the 1,500 assumed, so a 120,000-row cap evicted after
// 5.5 days and made the retention setting meaningless.
//
// 100 MB is sized from that measurement rather than picked for headroom. With the
// capture policy applied (see requestLog/policy.ts) the archive takes ~3,150
// rows/day, so 30 days is ~94,000 rows; those average about 1 KB stored once
// gzipped — a stats response compresses to roughly 400 bytes, a panel to a few KB,
// and stats dominate by count. That lands near 92 MB for a full window.
//
// The archive page reports usage against this, so if real traffic drifts the
// number to change is visible rather than inferred.
export const REQUEST_LOG_MAX_BYTES = 100 * 1024 * 1024;

// Bodies above this are stored truncated (with `truncated: true` on the row) so a
// single unexpectedly huge response can't exhaust memory in the page hook or blow
// the structured-clone budget on the way to the background worker. Comfortably
// above any observed panel response, which run tens of KB.
export const REQUEST_LOG_MAX_BODY_BYTES = 512 * 1024;

// Hourly. The sweep is a cheap indexed range-delete, and running it well more
// often than the retention window means a browser left closed for days still
// trims promptly on the next wake rather than in one large burst.
export const REQUEST_LOG_SWEEP_INTERVAL_MINUTES = 60;

// --- Structural change detection --------------------------------------------
//
// An endpoint is only judged against once enough of its normal behaviour has been
// observed. Measured against a real capture, one endpoint routinely returns
// several unrelated structures — `panel.php?type=smuggling` returns a market
// listing or a customs raid screen, `travel.php` returns a city list, a travel
// confirmation, or an error — and a cooldown timer blinks whole clusters of
// classes in and out between consecutive polls. Every one of those is normal, so
// anything seen during warmup is absorbed into the endpoint's vocabulary rather
// than reported.
export const SHAPE_WARMUP_OBSERVATIONS = 25;
export const SHAPE_WARMUP_MS = 6 * 60 * 60 * 1000;

// A token has to have appeared in *every* observation of an endpoint before its
// disappearance counts as a removal, and the endpoint must have been sampled at
// least this many times before that claim is trusted at all.
//
// The floor was 25 and that was far too low — it produced a false alarm on live
// data within hours. "Present in all N so far" is weak evidence when N is small:
// a token that genuinely appears with probability p looks universal with
// probability p^N.
//
//        p |        N=25       N=200       N=400
//     -----|------------------------------------
//     0.91 |    9.5e-02    6.4e-09    4.1e-17
//     0.95 |    2.8e-01    3.5e-05    1.2e-09
//     0.99 |    7.8e-01    1.3e-01    1.8e-02
//
// Street Intel's `.si-card-modifier` sits at 91%. At N=25 it had roughly a 1-in-10
// chance of looking universal on its own, and that endpoint carries about seven
// such optional decorations — so a false positive was close to certain. It fired
// at exactly 25 observations, and the token was back to 91% presence by the next
// export.
//
// 400 also covers the harder case of a token present 99% of the time, which 200
// would still misjudge 13% of the time. The cost is detection latency on quiet
// endpoints, which is the right trade: this answers "what changed recently",
// not "page me now", and a false alarm costs more than a slow true one. The real
// detection to date — stats.php dropping the whole `battle_pass` object when the
// pass expired — fired at 1,038 observations and is unaffected.
export const SHAPE_UNIVERSAL_MIN_OBSERVATIONS = 400;

// Guards against a variant switch reading as a mass removal. When a raid screen
// replaces a market listing, every listing token legitimately vanishes at once —
// so a removal is only reported when it is *targeted*, i.e. a small slice of the
// vocabulary. A real field being dropped moves a handful of tokens; a different
// page moves nearly all of them.
export const SHAPE_REMOVAL_MAX_FRACTION = 0.3;

// How many further observations a mass disappearance must survive before it is
// reported as a rewrite rather than dismissed as a variant.
//
// This exists because the variant guard above, left alone, is blind to exactly
// the event most worth catching. A rewritten endpoint drops most of its
// vocabulary at once, which is indistinguishable *at that instant* from a raid
// screen replacing a market listing — so the guard suppresses it and nothing is
// reported. What separates them is what happens next: a variant resolves back
// within minutes, a rewrite never does. 40 observations is comfortably longer
// than any variant seen in real data, and short enough to notice within a day.
export const SHAPE_REWRITE_CONFIRM_OBSERVATIONS = 40;

// Structural events kept per endpoint. Bounded so a pathological endpoint can't
// grow its profile row without limit; the newest are kept.
export const SHAPE_MAX_EVENTS = 50;

// Opportunities rotate on their own per-card expiry timers (independent of the
// player's own action cooldown), so catching a new medium-risk-or-better one needs
// recurring polling, not a single check timed off one cooldown. 5 minutes comfortably
// catches opportunities against the shortest observed expiries (~80s–1100s) without
// polling so often it's chatty.
export const STREET_INTEL_POLL_INTERVAL_MS = 5 * 60_000;

// Seed data confirmed from a real `POST /api/travel.php action=get_cities` capture —
// used to bootstrap the District table before the player has ever opened Travel in a
// given install. Overwritten by the live payload the first time it's observed, so this
// only matters for the very first few minutes of use.
export const SEED_DISTRICTS: District[] = [
  { id: 1, name: 'Downtown', slug: 'downtown', nativeItem: 'Counterfeit Passports', smugglingBonus: 0, bossLocked: false, levelRequired: 0, travelTimeWalk: 660, travelTimeTaxi: 330, travelCostTaxi: 4000 },
  { id: 2, name: 'The Docks', slug: 'docks', nativeItem: 'Uncut Diamonds', smugglingBonus: 0, bossLocked: true, levelRequired: 25, travelTimeWalk: 1200, travelTimeTaxi: 600, travelCostTaxi: 7750 },
  { id: 3, name: 'The Underground', slug: 'underground', nativeItem: 'Black-Market Steroids', smugglingBonus: 0, bossLocked: true, levelRequired: 50, travelTimeWalk: 2100, travelTimeTaxi: 990, travelCostTaxi: 18750 },
  { id: 4, name: 'The Strip', slug: 'strip', nativeItem: 'Stolen Artwork', smugglingBonus: 0, bossLocked: false, levelRequired: 10, travelTimeWalk: 900, travelTimeTaxi: 480, travelCostTaxi: 5500 },
  { id: 5, name: 'Arms District', slug: 'arms', nativeItem: 'Military Munitions', smugglingBonus: 0, bossLocked: true, levelRequired: 35, travelTimeWalk: 1650, travelTimeTaxi: 780, travelCostTaxi: 11750 },
  { id: 6, name: 'The Penthouse', slug: 'penthouse', nativeItem: 'Forged Bonds', smugglingBonus: 0, bossLocked: true, levelRequired: 75, travelTimeWalk: 2700, travelTimeTaxi: 1200, travelCostTaxi: 27750 },
  { id: 7, name: 'The Waterfront', slug: 'waterfront', nativeItem: 'Rare Antiquities', smugglingBonus: 2.5, bossLocked: true, levelRequired: 90, travelTimeWalk: 3150, travelTimeTaxi: 1440, travelCostTaxi: 35250 },
  { id: 8, name: 'The Syndicate', slug: 'syndicate', nativeItem: null, smugglingBonus: 0, bossLocked: true, levelRequired: 110, travelTimeWalk: 3600, travelTimeTaxi: 1590, travelCostTaxi: 42750 },
];

// Arrival confirmation retry policy for the Travel Arrival Notification.
export const ARRIVAL_CONFIRM_RETRIES = 3;
export const ARRIVAL_CONFIRM_RETRY_DELAY_MS = 5_000;

// --- Career auto-runner -------------------------------------------------------
//
// How long to wait before re-checking eligibility when the last check found the
// account simply not ready yet — not enough energy, or travelling/jailed/
// hospitalized — none of which resolve on a fixed schedule the way a market
// shift or a cooldown timer does, so this is a plain re-poll interval rather
// than something derived from a server-provided countdown.
export const CAREER_AUTO_FALLBACK_INTERVAL_MS = 2 * 60_000;

// How long after the popup writes a config change (enabling, or switching jobs)
// before the first eligibility check under it fires. Not 0 — a moment's grace
// so the write has settled before background reacts to it — but short enough
// to read as "immediate" rather than waiting out the full fallback interval
// above, which flipping the toggle on very much should not do.
export const CAREER_AUTO_IMMEDIATE_CHECK_DELAY_MS = 3_000;

// Small buffer added after a tracked cooldown's expiry before the next
// attempt fires — guards against firing a few hundred ms early on clock skew
// and getting an ordinary rejection back for it.
export const CAREER_AUTO_BUFFER_MS = 5_000;

// Career Auto energy top-ups and Career Advisor goal mode
// (docs/career-advisor-plan.md). Reminder while the
// goal list is finished and Career Auto keeps running the last job: agreed
// with the player 2026-11-10.
export const CAREER_GOALS_REMINDER_MS = 4 * 60 * 60_000;
// Most energy items one check may use, so a misread energy figure can't
// empty the inventory in one go. A 46-energy shift needs at most 5 drinks.
export const CAREER_GOALS_MAX_ITEMS_PER_CHECK = 8;
// Gap between item uses, like a player tapping: the player's own uses sit
// 2–4 s apart (archive 2026-11-10). postAction adds its own 0.6 s on top.
export const CAREER_GOALS_ITEM_GAP_MS: [number, number] = [1_500, 3_000];

// Derived from this account's real `career.php` history (see
// docs/career-auto-plan.md): every accuracy value it has ever submitted was
// one of exactly three numbers — 95 (76 times, "perfect"), 70 (16 times,
// "good"), 35 (once, "miss") — never anything in between. The mini-game
// appears to snap to discrete zones, not continuous 0-100 precision, so a
// smoothly-randomized value would look less natural than picking from the
// same small set the account already has genuine history for. 35 ("miss") is
// left out on purpose — there's no reason to deliberately replicate a bad
// outcome — leaving a weighted pick between the other two, matching their
// real ~82/17 split.
export const CAREER_AUTO_DEFAULT_ACCURACY_WEIGHTS = [
  { value: 95, weight: 85 },
  { value: 70, weight: 15 },
];

// --- Street Intel auto-attempt ------------------------------------------------
//
// Used only when the shared account-wide action cooldown isn't active (or
// isn't known) — once it's genuinely on, the next check is scheduled exactly
// at its real expiry instead, since Scout/Go-Blind are disabled game-wide
// during it regardless of how often this checked. Opportunities themselves
// rotate on independent per-card timers with no server signal for "a new one
// is about to appear," so this is a plain re-poll interval for "is anything
// worth acting on yet", not something derived from a countdown.
export const STREET_INTEL_AUTO_FALLBACK_INTERVAL_MS = 60_000;

// Same reasoning as CAREER_AUTO_BUFFER_MS — a small guard past the tracked
// cooldown's expiry against firing a hair early on clock skew.
export const STREET_INTEL_AUTO_BUFFER_MS = 5_000;

// Same reasoning as CAREER_AUTO_IMMEDIATE_CHECK_DELAY_MS — enabling the
// automation shouldn't wait out the full fallback interval above before its
// first check.
export const STREET_INTEL_AUTO_IMMEDIATE_CHECK_DELAY_MS = 3_000;

// Grounded in this account's own real `street_intel.php` history (see
// docs/street-intel-plan.md's auto-attempt section): every real attempt was
// scouted first, and none was ever made below a ~40% estimated success — the
// one 40-49% sample already included both a failure and the account's only
// sub-60% disaster. 50 sits just above that realized floor.
export const STREET_INTEL_AUTO_DEFAULT_MIN_SUCCESS_PCT = 50;

// Default minimum card value, on the card's reward midpoint (the same number
// the runner ranks by). Cash per Stamina climbs steeply with card size
// (Aug 10-Oct 30: ~$10-17k under $250k, ~$45k at $500k-1M, ~$65-75k at
// $1-2M, ~$113k at $2M+), and Stamina is the limit — it almost never sits
// full. $750k is where the board's supply of cards at or above it matched
// the Stamina actually spent per day (Oct 12-30); the Analytics tab
// recomputes that from the last 7 days and suggests a value.
export const STREET_INTEL_AUTO_DEFAULT_MIN_CARD_VALUE = 750_000;

// Extreme cards fail ~40% of the time at every size, but only pay more per
// Stamina than high-risk cards once past $1M — see
// `StreetIntelAutoConfig.extremeMinEnabled`.
export const STREET_INTEL_AUTO_DEFAULT_EXTREME_MIN_VALUE = 1_000_000;

// At or above this share of max Stamina, the minimum card value (and the
// extreme rule) are lifted, so regen isn't lost to a full bar while it waits.
export const STREET_INTEL_AUTO_MIN_CARD_STAMINA_RELEASE = 0.9;

/** How many cards `scoutMode: 'topPayout'` scouts per cycle — the highest-
 *  paying ones. 2 beat 3 in the 2026-10-04 replay ($20.6M vs $20.1M/day):
 *  the third card rarely won, but its scout cost Stamina every cycle. */
export const STREET_INTEL_AUTO_TOP_PAYOUT_SCOUTS = 2;

// --- Stock market tracker -----------------------------------------------------
//
// See docs/stock-market-tracker-plan.md. Confirmed from the live panel's own
// inline script (`V2.launchTs`): the real-world ms timestamp its hour counter
// (`hour: 0`) counts up from, at exactly one hour per real hour. This is what
// lets a price point be stored and joined against a rumor's `generatedHour`/
// `expiresHour` by that same integer hour rather than a timestamp.
export const STOCK_MARKET_LAUNCH_TS = 1783119600000;

// Price only ticks once per real hour (see STOCK_MARKET_LAUNCH_TS above), so
// polling faster than that buys nothing — this is purely a safety margin
// against one missed alarm costing a whole hour of coverage, not an attempt
// to catch a faster-moving number.
export const STOCK_MARKET_POLL_INTERVAL_MS = 30 * 60_000;

// --- Pet courier auto-watch ---------------------------------------------------
//
// Smuggling's two open destinations rotate on a confirmed 60-minute cycle, tied
// to the top of the hour (UTC) — confirmed against this account's own real
// request archive: every observed destination-state transition landed within
// ~36s of `:00`. This buffer covers that observed jitter with margin.
export const COURIER_DEST_POLL_BUFFER_MS = 60_000;

// Same reasoning as CAREER_AUTO_BUFFER_MS/STREET_INTEL_AUTO_BUFFER_MS — a small
// guard so a status-blocked or fleet-return alarm doesn't fire a moment early.
export const COURIER_RETURN_BUFFER_MS = 2_000;

// Same reasoning as CAREER_AUTO_IMMEDIATE_CHECK_DELAY_MS — flipping
// auto-dispatch on from the panel shouldn't wait out however much of the
// current hourly cycle is left before it does anything.
export const COURIER_AUTO_IMMEDIATE_CHECK_DELAY_MS = 3_000;

// --- Crimes auto-runner -------------------------------------------------------
//
// Unlike a career shift, `crimes.php` gives no cooldown countdown to align
// to — the only thing gating the next attempt is Nerve regenerating on its
// own, which this feature has no exact timer for (same reasoning
// CAREER_AUTO_FALLBACK_INTERVAL_MS documents for its own energy/travel/jail
// gate). This is that same plain re-poll interval, reused for "not enough
// Nerve yet" and for the "nothing this feature can do" travel/hospital gate.
export const CRIMES_AUTO_FALLBACK_INTERVAL_MS = 60_000;

// When every crime on the Crime Alley page is already Mastered. The page
// shows the district the player is standing in, so this is usually a visit to
// a district they finished earlier (confirmed 2026-11-10: a taxi to The
// Underground switched the runner off for the rest of the day). The runner
// keeps checking at this slower pace instead of switching off, and carries
// on once unfinished crimes show up again. Slower than the 1-min fallback
// because the crimes page is a ~0.5 MB read and nothing is due here; a taxi
// back takes ~10 min, so 5 min loses little Nerve.
export const CRIMES_AUTO_ALL_MASTERED_RECHECK_MS = 5 * 60_000;

// After an attempt that resolved one way or another (a success, a bust
// resolved by an immediate bail, or heat cleared by an immediate bribe), the
// account is immediately eligible again — this is just a short breather
// before the next commit rather than a real cooldown, so the loop doesn't
// fire two commits back-to-back in the same tick.
export const CRIMES_AUTO_RETRY_DELAY_MS = 2_500;

// Same reasoning as CAREER_AUTO_IMMEDIATE_CHECK_DELAY_MS — enabling the
// automation from the popup shouldn't wait out the full fallback interval
// above before its first check.
export const CRIMES_AUTO_IMMEDIATE_CHECK_DELAY_MS = 3_000;

// --- Street Racing overlay ----------------------------------------------------
//
// Originally derived from this account's real `races_v2.php` history: 23 real
// `attempt_race` calls submitted `accuracy` values ranging continuously from
// 74-96 (mean 88.7, median 90, stdev 5.9) — every value in that range was
// distinct, unlike Career Auto's mini-game, which (see
// CAREER_AUTO_DEFAULT_ACCURACY_WEIGHTS) snaps to a handful of discrete
// zones. This one looks genuinely continuous, so a value sampled from a
// normal distribution around this account's own real mean/stdev — not a
// fixed number, and never the maximum — matches its actual play better than
// either a constant or a small discrete set.
//
// Re-verified 2026-09-20 against 149 completed real `attempt_race` calls
// (Aug 12 - Sep 20) via `verification/street-racing/verify_manual_accuracy.py`
// — the first re-check to actually pull an expanded archive set rather than
// take the account owner's word for it. This *disproved* an earlier revision
// of this comment that claimed "since practicing, manual attempts
// consistently land 90+" based on a single post-practice data point: real
// play plateaus around mean 89.0/stdev 5.2 from Aug 24 onward, not 90+, and
// still dips into the mid-70s occasionally (74 twice, most recently
// 2026-09-11 — well after the claimed "practiced" cutoff, not just early
// unfamiliarity). Per the account owner, this matches how the mini-game
// actually works: it's a click-timing/concentration game, not a
// skill-progression one, so low scores are occasional focus lapses rather
// than a skill floor that rises with practice — consistent with the data,
// where sub-80 scores are real but rare (7.1% of the post-plateau sample,
// not evenly spread through the range). This also matters beyond just the
// bonus cash a 100%-base race pays: unlike those, a race with a base win
// chance under 100% (e.g. Tunnel Circuit's 69.6%) can only ever gain up to
// `(accuracy-50)*0.1` percentage points from `accuracy` — confirmed real,
// both wins and losses in the same session matched this exactly — so a low
// draw here isn't just a smaller bonus, it can be the actual difference
// between winning and losing.
// Revised 2026-09-21, per the account owner directly, after a strong
// 8-race manual session that morning (93, 94, 85, 95, 95, 95, 93, 94 — all
// wins, session mean 93.0): MEAN moved from 91 to 93 to match that
// session's mean exactly. Flagged at the time that this outruns what the
// broader trend supports on its own — the 8-week plateau mean including
// that session is 89.3 (was 89.0 the day before), and even a recency-
// weighted estimate off the last 3 weeks + that session lands around 90.4,
// not 93 — a single strong day barely moves 90-some prior data points, by
// construction. Account owner's call to use the session's own mean anyway;
// see `verification/street-racing/README.md`'s 2026-09-21 entry for the
// full weekly breakdown this was weighed against. STDDEV left at 4 (not
// widened) — with MEAN=93 that puts P(sampleClampedNormal clamps to
// MIN=85) at ~2.3%, confirmed acceptable directly by the account owner
// (who'd assumed it was closer to 30%+ before checking).
// Revised 2026-09-24, per the account owner directly, to compete on the
// Street Kings leaderboard's `avg_speed` tiebreak (see
// docs/street-racing-leaderboard.md — speed = effective top speed ×
// (0.7 + 0.3 × accuracy/100), so accuracy is the only speed lever left once
// the car is maxed). The 19-win players just above the account were
// averaging ~96 accuracy on the same car and weather, vs ~92.7 realized
// from the previous 93/4/85/97 settings. MEAN 96.5 / STDDEV 1.5 / MIN 92 /
// MAX 99 realizes ~96.5 (~285.9 on an overcast day, vs 285.5 for the
// top 19-win player that day), and clamps to MAX only ~9% of the time.
// This deliberately departs from the account's own manual-play stats
// above.
export const STREET_RACING_ACCURACY_MEAN = 96.5;
export const STREET_RACING_ACCURACY_STDDEV = 1.5;
export const STREET_RACING_ACCURACY_MIN = 92;
// 97, not 98 — the 2026-09-20 re-verification found a real all-time high of
// 97 across the full 149-attempt sample (previously assumed to be 96, with
// 98 picked as a one-above-ceiling cushion). Set to the account's actual
// verified ATH rather than a cushion above it, per the account owner
// directly. Shared as the ceiling for the hard-race distribution below too,
// though that one hasn't been re-verified against this same archive set.
// Raised to 99 on 2026-09-24, per the account owner, once leaderboard data
// showed other players' daily averages can't be reached without accuracy
// above 97 (assuming the 275 Zenith One, the fastest dealer car, and the
// best weather available that day): e.g. TheCouchPotato ≥97.1 over 19
// wins, and ZeeZee exactly 100 on every one of 10 wins. So 98–100 are
// values real players send.
export const STREET_RACING_ACCURACY_MAX = 99;

// A race whose own `odds_pct` (from the race catalog) is under 100% can only
// ever gain up to `(accuracy-50)*0.1` percentage points of win chance from
// `accuracy` — confirmed real (Tunnel Circuit, 2026-09-20): both wins and
// losses in the same session matched this formula exactly. Unlike a
// guaranteed-win race, where a low accuracy draw only costs a smaller cash
// bonus, a low draw here can be the literal difference between winning and
// losing. Sampled from a separate, tighter, higher distribution than the
// general one above rather than just always sending the max — a real player
// naturally focusing harder on a race that isn't already guaranteed is a
// plausible reason to skew high, but always sending an identical value on
// every hard race would be its own tell.
// Raised 96 -> 97 on 2026-09-24 alongside the general MEAN's move to 96.5,
// so hard races still skew at or above the general distribution.
export const STREET_RACING_ACCURACY_HARD_RACE_MEAN = 97;
export const STREET_RACING_ACCURACY_HARD_RACE_STDDEV = 1.5;
export const STREET_RACING_ACCURACY_HARD_RACE_MIN = 92;

// Derived from the same history: matching `can_race` -> `attempt_race`
// timestamp pairs for the same `race_id` landed 22-25s apart in 22 of 23
// samples (mean ~23.4s, stdev ~1s excluding one 31.7s outlier) — the
// mini-game's own on-screen animation length. Firing `attempt_race`
// immediately after `can_race` would make an automated race look instant
// next to that real timing, so the runner waits this long (sampled per
// attempt, not fixed) before submitting the result.
export const STREET_RACING_MINIGAME_DELAY_MEAN_MS = 23_400;
export const STREET_RACING_MINIGAME_DELAY_STDDEV_MS = 1_000;
export const STREET_RACING_MINIGAME_DELAY_MIN_MS = 20_000;
export const STREET_RACING_MINIGAME_DELAY_MAX_MS = 27_000;

// --- Arena page reminder -------------------------------------------------------

// A small guard past a page's own tracked `unlocks_next_at` against firing a
// hair early on clock skew. Same reasoning as CAREER_AUTO_BUFFER_MS.
export const ARENA_WATCH_BUFFER_MS = 5_000;

// First check after the player is first seen on the Arena page (see the
// 'arena-viewed' message). Same reasoning as CAREER_AUTO_IMMEDIATE_CHECK_DELAY_MS.
export const ARENA_WATCH_BOOTSTRAP_DELAY_MS = 3_000;

// Reminder cadence while a page needs the player: ready to open, or opened
// but not banked yet (see background/features/arena/watcher.ts). Also the
// blind fallback when a panel read can't produce a real timer. The player
// kept 15 minutes when asked (2026-09-24).
export const ARENA_WATCH_REPEAT_MS = 15 * 60_000;

// Fixed notification id for the reminder, so each repeat replaces the last
// one instead of piling up (the watcher clears it first, so it still pops
// and sounds again).
export const ARENA_REMINDER_NOTIFICATION_ID = 'ff-arena-reminder';
export const REAL_ESTATE_VAULT_NOTIFICATION_ID = 'ff-real-estate-vault';

// --- Real Estate Auto-Collect -------------------------------------------------
//
// A safety net, not a second collector (player's choice, 2026-10-15): it only
// collects once this long has passed since the last collection, the player's
// own included, so on a day they check in by hand it never runs. 12h sits
// under the Underground Fight Club's ~14h fill, the first big vault to fill.
export const REAL_ESTATE_AUTO_DEFAULT_INTERVAL_HOURS = 12;
export const REAL_ESTATE_AUTO_MIN_INTERVAL_HOURS = 2;
export const REAL_ESTATE_AUTO_MAX_INTERVAL_HOURS = 48;

/** Added to every scheduled check, so it isn't on the exact minute each time. */
export const REAL_ESTATE_AUTO_JITTER_MS: [number, number] = [60_000, 10 * 60_000];

/** Retry when the check couldn't run (no game session yet, offline). */
export const REAL_ESTATE_AUTO_RETRY_MS = 30 * 60_000;

/** Re-check while jailed or hospitalized, in case of an early release. */
export const REAL_ESTATE_AUTO_BLOCKED_RECHECK_MS = 2 * 60_000;

export const REAL_ESTATE_AUTO_IMMEDIATE_CHECK_DELAY_MS = 3_000;

/** Auto-collect runs kept for the popup's history list. */
export const REAL_ESTATE_AUTO_HISTORY_MAX = 30;

/** Gold Run (docs/gold-run-plan.md). The game's daily gold limit, used only
 *  until a won fight reports the real `gold_cap`. */
export const GOLD_RUN_DEFAULT_CAP = 350;
export const GOLD_RUN_DEFAULT_MIN_CHANCE_PCT = 60;
export const GOLD_RUN_DEFAULT_HEAL_FLOOR_PCT = 50;
/** Every recon on record (1,881) quoted 5; recon's own `stamina_cost` wins. */
export const GOLD_RUN_STAMINA_PER_FIGHT = 5;
/** Fights at 60%+ since 2026-10-25 averaged 5.14 gold (156 fights). Used until
 *  today has `GOLD_RUN_MIN_FIGHTS_FOR_OWN_AVERAGE` fights of its own. */
export const GOLD_RUN_DEFAULT_GOLD_PER_FIGHT = 5.14;
export const GOLD_RUN_MIN_FIGHTS_FOR_OWN_AVERAGE = 10;
/** A paused run ends after this, which releases the Stamina reserve. */
export const GOLD_RUN_PAUSE_TTL_MS = 30 * 60_000;
/** How long one by-hand "Fight next" holds the Stamina reserve. */
export const GOLD_RUN_MANUAL_RESERVE_MS = 5 * 60_000;
/** Consecutive "target unavailable" rejections before a run pauses. */
export const GOLD_RUN_MAX_REJECT_STREAK = 3;
/** Skipped recons in a row before a run pauses. The first live run did 13 in a
 *  row, where by-hand play skipped 2 recons in 138 (Nov 4-5). */
export const GOLD_RUN_MAX_SKIP_STREAK = 8;
/** How long a target's recon odds are remembered. A target's odds moved 1.8
 *  points on average between checks, over gaps of up to 9 days (86 pairs). */
export const GOLD_RUN_ODDS_TTL_MS = 7 * 24 * 60 * 60_000;
/** A remembered target this far under the cutoff isn't reconned again. None of
 *  the 8 targets under 55% later reached 60%; 5 of the 21 at 55-59% did. */
export const GOLD_RUN_ODDS_MARGIN_PCT = 5;
/** 20 cards a page, so at most the 100 highest-level targets. */
export const GOLD_RUN_MAX_LIST_PAGES = 5;
/** Re-read the list on opening the panel if it's older than this. */
export const GOLD_RUN_LIST_STALE_MS = 5 * 60_000;
/** Page traffic on Nov 4-5: recon to attack usually 1.3-2.2 s (fastest 1.08),
 *  attack to list reload about 1.5-4 s, reload to next recon about 2-4 s. */
export const GOLD_RUN_RECON_TO_ATTACK_MS: [number, number] = [1_200, 2_300];
export const GOLD_RUN_ATTACK_TO_LIST_MS: [number, number] = [1_500, 4_000];
export const GOLD_RUN_LIST_TO_RECON_MS: [number, number] = [2_000, 4_000];
export const GOLD_RUN_SKIP_TO_RECON_MS: [number, number] = [3_000, 6_000];
export const GOLD_RUN_PAGE_GAP_MS: [number, number] = [1_500, 3_000];

// --- Buy Targets (docs/buy-targets-plan.md) ------------------------------------
//
// The player's choice (2026-11-28): check each watched item every 5 minutes.
// A small random extra keeps checks from landing on the exact same second.
export const BUY_TARGETS_INTERVAL_MS = 5 * 60_000;
export const BUY_TARGETS_JITTER_MS = 30_000;
// After a settings change, check soon instead of waiting out the interval.
export const BUY_TARGETS_IMMEDIATE_CHECK_DELAY_MS = 5_000;
// Default drop threshold: only lower a top order when it saves at least 5%.
export const BUY_TARGETS_DEFAULT_DROP_PCT = 5;
// Pause between the page reads of one check, like someone moving between items.
export const BUY_TARGETS_READ_GAP_MIN_MS = 1_200;
export const BUY_TARGETS_READ_GAP_MAX_MS = 3_000;
