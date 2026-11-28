export interface District {
  id: number;
  name: string;
  slug: string;
  nativeItem: string | null;
  smugglingBonus: number;
  bossLocked: boolean;
  levelRequired: number;
  travelTimeWalk: number;
  travelTimeTaxi: number;
  travelCostTaxi: number;
}

export interface PlayerStatsSnapshot {
  timestamp: number;
  cash: number;
  bank: number;
  energy: number;
  maxEnergy: number;
  stamina: number;
  maxStamina: number;
  nerve: number;
  maxNerve: number;
  vitality: number;
  maxVitality: number;
  strength: number;
  defence: number;
  agility: number;
  dexterity: number;
  level: number;
  xp: number;
  xpToNext: number;
  heat: number;
  currentCityId: number;
  currentDistrict: string;
  travelling: boolean;
  travelDestinationId: number | null;
  travelDestination: string | null;
  travelSecondsRemaining: number;
  jailed: boolean;
  hospitalized: boolean;
}

/**
 * Wire format for a stats.php poll, as parsed by the content script. Carries only
 * the numeric city id — resolving it to a district name is background's job, since
 * background owns the District table and content scripts intentionally know nothing
 * about persisted state (keeps parsing pure and race-free across multiple open tabs).
 */
export interface RawStatsPayload {
  timestamp: number;
  cash: number;
  bank: number;
  energy: number;
  maxEnergy: number;
  stamina: number;
  maxStamina: number;
  nerve: number;
  maxNerve: number;
  vitality: number;
  maxVitality: number;
  strength: number;
  defence: number;
  agility: number;
  dexterity: number;
  level: number;
  xp: number;
  xpToNext: number;
  heat: number;
  currentCityId: number;
  travelling: boolean;
  travelDestinationId: number | null;
  travelSecondsRemaining: number;
  jailed: boolean;
  hospitalized: boolean;
}

export interface PendingTravel {
  destinationCityId: number;
  destinationName: string;
  method: 'walk' | 'taxi';
  startedAt: number;
  arrivesAt: number;
}

export interface DistrictVisit {
  id?: number;
  cityId: number;
  district: string;
  timestamp: number;
}

/**
 * The player's own Fight Club standing — the hero scoreboard at the top of the
 * panel, plus their Hall of Fame rank when present. Confirmed the attack_hub
 * response ships markup for all three tabs (Targets, Combat Log, Top Fighters) in
 * one payload regardless of which is active client-side, so the rank is free to
 * read here alongside the hero stats.
 */
export interface FightClubHeroStats {
  rating: number;
  hitsLanded: number;
  hitsFailed: number;
  lethalityPct: number;
  hallOfFameRank: number | null;
}

/** The in-page Fight Club target-list toolbar's sort/filter choice — persisted so
 * the player doesn't have to re-enter a max-rating cutoff on every visit. */
export interface FightClubFilterPrefs {
  sort: 'default' | 'rating_asc' | 'respect_asc';
  maxRating: number | null;
}

/**
 * What the inventory's quick-sell total prices items from. The inventory page
 * itself carries no price at all. Tapping an item's $ button opens the Item
 * Market's sell sheet (since 2026-10-11), which asks for
 * `GET /actions/item_market_v2.php?view=sell&inv_id=N` (carrying `item.base`,
 * the shop price) and then `POST /actions/shops_v2.php action=dispose_quote`
 * (the exact payout). Both are kept whenever the game sends them, and the
 * quick-sell bar's "Fetch prices" batch sends the same pair itself for every
 * item still missing an exact quote.
 *
 * - `shopByInv`/`shopByName`: `item.base` from each sell-sheet read. Keyed
 *   by inventory id first, with the lowercased item name as the fallback for
 *   another copy. (Before 2026-10-11 these came from the old Item Market sell
 *   grid's `data-shop-price`; entries collected then are still used.)
 * - `quotes`: the real payout from every `dispose_quote` the game itself
 *   sends, keyed by inventory id. Exact, so it always wins over an estimate.
 * - `quotesByName`: the same payouts keyed by lowercased item name, so one
 *   quote also prices every other copy of that item. Upgrade level doesn't
 *   change the price: every copy quoted in the archives got the same
 *   amount, and copies at different levels (Omertà Medallion +0/+5, Plated
 *   Hard Hat +0/+5, Safecracker's Tools +3/+5) carry the same shop price.
 */
export interface QuickSellPriceBook {
  shopByInv: Record<string, { price: number; at: number }>;
  shopByName: Record<string, { price: number; at: number }>;
  quotes: Record<string, { cash: number; at: number }>;
  quotesByName: Record<string, { cash: number; at: number }>;
}

/** The Inventory Auto-Sell panel's last-used criteria, saved so the next
 *  visit starts where the player left off. Every list is matched against the
 *  inventory card's own attributes: `rarities` against `data-quality`
 *  (`grey`, `purple`, `underworld_epic`, …), `slots` against `data-type`,
 *  `neverSell` against `data-name` (lowercased, no `+N`). An empty `slots`
 *  means every slot; an empty `rarities` matches nothing, so a fresh install
 *  can't sell anything until a rarity is picked. */
export interface InventoryAutoSellCriteria {
  rarities: string[];
  slots: string[];
  /** Highest upgrade level (`+N`) still sold; `null` = any level. */
  maxUpgrade: number | null;
  /** Items whose quick-sell price is above this are kept; `null` = no cap.
   *  Checked against the game's own quote as each item is picked, not just
   *  the estimate shown in the preview. */
  maxPrice: number | null;
  neverSell: string[];
}

/** One `quicksell_bulk_quote` of the picked list. `stopped` means the batch
 *  must end: a rejection, an unrecognized response, a `count` that isn't
 *  the number of ids sent, or anything in `skipped`. */
export type InventoryBulkQuoteResult =
  | { status: 'quoted'; total: number; flagged: { name: string; note: string }[] }
  | { status: 'stopped'; error: string };

/** One `quicksell_bulk`. `stopAfter` is a sale that went through but came
 *  back looking wrong (not exactly the ids sent, or a paid amount other than
 *  `expect`): counted as sold, and the batch still ends. */
export type InventoryBulkSellResult =
  /** `banked`: what the post-sale deposit put in the bank (it sweeps all cash
   *  on hand, so it can include more than this sale), or `null` when the
   *  deposit failed (the reason is in `stopAfter`). */
  | { status: 'sold'; sold: number[]; payout: number; message: string; banked: number | null; stopAfter?: string }
  | { status: 'stopped'; error: string };

export type InventoryLockResult = { status: 'locked' } | { status: 'stopped'; error: string };

/** One item through the sell sheet's `view=sell` → `dispose_quote` pair, for
 *  the quick-sell bar's "Fetch prices" batch. `stopped` ends the batch. */
export type InventoryPriceResult =
  | { status: 'priced'; name: string; shopPrice: number; cash: number }
  | { status: 'stopped'; error: string };

/**
 * `GET /actions/attack.php?type=recon&target_id=X` — the game's own pre-attack
 * scouting read. Confirmed real (captured 2026-09): the server already computes
 * a win-probability estimate, a categorical threat/steal read, and a same-day
 * attack cap, all before a single attack is thrown. `successChance`/
 * `threatLevel`/`stealEstimate` already factor in things the response doesn't
 * otherwise expose (e.g. the target's current HP) — a target sitting near-dead
 * shows up as a high `successChance`/"Easy Pickings" `threatLevel` despite a
 * respectable `combatRating`, with no HP field anywhere in this payload. This
 * is deliberately *not* run through gameAction.ts's `postAction` — it's a GET,
 * carries no `_csrf`, and every capture seen so far comes back `ok:true` with
 * no rejection shape observed yet to build a `status-blocked`/`auth` split
 * against.
 */
export interface FightClubRecon {
  targetId: number;
  username: string;
  level: number;
  respect: number;
  combatRating: number;
  family: string;
  online: boolean;
  jailed: boolean;
  hospitalized: boolean;
  targetWeapon: string;
  targetArmor: string;
  myWeapon: string;
  myArmor: string;
  /** 0-100. The server's own win-probability estimate for this matchup. */
  successChance: number;
  /** Free-text bucket the game itself uses — seen so far: "Easy Pickings",
   *  "Favorable", "Even Match", "Dangerous". Not a closed enum: rendered as
   *  a plain label (with a neutral fallback color) for anything unrecognized,
   *  since the game could add a bucket at any point without warning. */
  threatLevel: string;
  /** Free-text bucket — seen so far: "Low-Medium", "Medium-High", "Unknown". */
  stealEstimate: string;
  dailyAttacks: number;
  dailyLimit: number;
  staminaCost: number;
  myStamina: number;
  /** When this scout was fetched — not from the response (it carries no
   *  timestamp), so callers know how stale a cached card badge is. */
  timestamp: number;
}

/** How often the player actually collects Real Estate properties — the Real
 *  Estate advisor overlay (content/features/realEstate) needs this to know how
 *  much vault capacity a property actually needs, since a longer gap between
 *  collections needs a bigger vault to avoid overflow. Player-adjustable via
 *  the overlay's own cadence chips, not a Settings toggle — it's read far more
 *  often than it's changed and belongs next to the numbers it drives. */
export interface RealEstateAdvisorPreferences {
  /** `measured`: figures from the player's own collections (the default);
   *  `whatIf`: as if collecting exactly once every `cadenceHours`. */
  basis: 'measured' | 'whatIf';
  cadenceHours: number;
}

/**
 * A pet's own `user_pet_id` plus its capacity/speed stats — see
 * docs/smuggling-v2-plan.md's "Pet roster discovery" note. Only learnable from a
 * `smug_tab=proto` response when the account has zero active shipments; persisted
 * once learned so the courier automation doesn't need that rare state on every run.
 *
 * The `milestone*` fields come from the same card's training-progress block — see
 * docs/pet-training.md for the two-step mechanic (Feed/Train earn spendable Pet
 * Points on the Menagerie page; only *allocating* those points into STR/DEF/AGI/DEX
 * advances this milestone). `null` here means the block wasn't present on the card
 * (observed only when a pet has crossed all the way to its final milestone — never
 * seen on this account, so unconfirmed) rather than "not yet parsed."
 */
export interface PetRosterEntry {
  userPetId: number;
  name: string;
  tier: string;
  capacity: number;
  travelPenaltyPct: number;
  /** "Training X / Y" — X milestones already crossed, out of Y total for this pet. */
  milestoneCurrent: number | null;
  milestoneMax: number | null;
  /** How many more allocated STR/DEF/AGI/DEX points (any mix) cross the next
   *  milestone — the same number the panel's "+N more" note shows. */
  pointsNeededForNextMilestone: number | null;
  /** What capacity/travel penalty become once that next milestone is crossed —
   *  equal to the pet's *current* capacity/travel when a milestone only improves
   *  travel time and leaves capacity unchanged (confirmed happens: see
   *  docs/pet-training.md's Fox/Pigeon/Raccoon data). */
  nextMilestoneCapacity: number | null;
  nextMilestoneTravelPenaltyPct: number | null;
  /**
   * Why the "Send <Pet>" button is missing from this card, verbatim from the
   * game's own `.sv2-cc-block` text — null when the pet is normally
   * draftable. Confirmed reason so far: `"Deployed as your combat pet"`
   * (equipping a pet for Fight Club blocks it from smuggling duty until
   * unequipped) — surfaced as free text rather than an enum since the card
   * copy is exactly as reliable a source for a reason the game adds later as
   * for this one. `petCourier.ts` excludes any pet with this set from the
   * idle-pet pool, since `v2_draft` rejects it outright (confirmed: `{"ok":
   * false,"error":"Pigeon is deployed as your combat pet. Unequip it
   * first."}`) — before this field existed, a pet in this state still
   * *looked* idle (just absent from the active fleet) to that check, so the
   * automation kept re-attempting the same doomed draft every run.
   */
  draftBlockedReason: string | null;
  lastSeen: number;
}

/** One entry in the fleet strip — a pet with an *active* shipment, whatever state
 *  it's in. Doesn't carry capacity/tier; that only shows on the assigned-courier
 *  banner (`SmugglingV2Snapshot.assignedCourier`) once that shipment is focused. */
export interface FleetEntry {
  shipmentId: number;
  petName: string;
  status: 'drafting' | 'moving' | 'ready-to-offload';
  etaSeconds: number | null;
}

/** One card in the Black Market Inventory grid — present for all 30 catalog items
 *  regardless of district, `buyableHere` reflecting only whether the player is
 *  currently standing in that item's origin district. */
export interface BlackMarketItem {
  itemId: number;
  name: string;
  family: string;
  originDistrict: string;
  price: number;
  buyableHere: boolean;
  stash: number;
}

/** One of the (always exactly two) open destination cells shown once a shipment
 *  draft exists. `stateBadge` is the unexplained `+N` — see the "narrowed, not
 *  solved" gap in docs/smuggling-v2-plan.md. */
export interface DestinationOption {
  district: string;
  locked: boolean;
  baseMinutes: number;
  courierMinutes: number;
  saleRateMult: number;
  stateBadge: string | null;
}

/**
 * Whether the "Send Every Courier" bulk-launch block (`v2_launch`) is
 * currently offered by the live UI — see
 * docs/smuggling-bulk-actions-plan.md's "clean single on/off signal" section.
 * Read directly off the block's own `sv2-lo`/`sv2-lo off` container class,
 * not inferred from destinations/idle-pet counts computed separately, so it
 * can never disagree with what a real player would see the button do — the
 * account-safety rule the whole doc is built around ("never construct
 * `v2_launch` in a state the real UI wouldn't offer the button for").
 */
/**
 * One courier in the "Send Every Courier" block: `data-pet`, the name, and
 * `data-carry`. The game lists exactly the couriers it will send: 2,602 of
 * the 2,610 successful launches 2026-10-01 → 10-20 sent only pets it listed
 * (the 8 others are the 2026-10-09 fleet-parse incident and three runs
 * racing a manual send on 10-17), and `data-carry` matched the units each
 * launch carried on all 2,599 that could be checked. It is live: the saved
 * roster only refreshes when the crew cards show, so it missed both the
 * capacity gains from the player's Menagerie upgrades (2026-10-19) and
 * newly unlocked pets.
 */
export interface LaunchPet {
  userPetId: number;
  name: string;
  carry: number;
}

export type LaunchAvailability =
  | {
      available: true;
      /** Where the couriers go: the fastest of the bulk picker's open
       *  routes this hour (`sv2-lo-dest` buttons that aren't `off`), not
       *  just the game's pre-selected `on` one (see shared/smugglingRoutes.ts)
       *  — read off the button's own `data-city`/`data-name` attributes
       *  (confirmed real: `data-city="1" data-name="Downtown"`).
       *  Not the same source as `DestinationOption` (that only exists once a
       *  shipment draft is open) — this comes straight off the bulk block. */
      destination: { cityId: number; name: string };
      /** The block's own courier picks (`sv2-lo-pet`): every idle courier
       *  the game will send, with what it carries now (`data-carry`). See
       *  `LaunchPet`. */
      pets: LaunchPet[];
    }
  | {
      available: false;
      /** Classified from the block's own `sv2-lo-why` text. `'unknown'`
       *  (with the raw text kept in `reasonText`) covers anything that
       *  doesn't match one of the three confirmed messages, so a fourth
       *  message the game adds later degrades to "don't act, surface the
       *  real text" instead of being silently misclassified as one of the
       *  three known reasons. */
      reasonKind: 'stuck-draft' | 'no-idle-pets' | 'destination-locked' | 'unknown';
      reasonText: string;
    };

/**
 * The single route the "Where You Can Send" ribbon (`sv2-rib`) marks as open
 * this hour (`sv2-rib-chip is-lane`) — present on *every* panel fetch,
 * independent of idle-pet count, unlike `LaunchAvailability` (which only
 * reveals a destination when at least one pet is idle; with zero idle pets
 * the "Send Every Courier" block just says "No idle couriers" and tells you
 * nothing about the destination). Confirmed real: a fetch with zero idle
 * pets and `launchAvailability.available: false` still had the ribbon
 * showing "The Docks" marked `is-lane`. `null` only when no chip carries
 * that class at all (the ribbon wasn't found, or genuinely nothing is open
 * this hour) — never because idle pets happened to be zero.
 */
export interface OpenRoute {
  district: string;
  /** True when this hour's open route is also one this account hasn't
   *  reached the level for yet — the same account-level lock
   *  `LaunchAvailability`'s `'destination-locked'` reason describes, read
   *  here independently via the ribbon's own `is-lock` class instead. */
  locked: boolean;
  /** The ribbon's own lock-reason text (e.g. "Lv 121"), `null` when `locked`
   *  is false. */
  lockReason: string | null;
}

/** The currently-open shipment's assigned pet, when a draft exists — capacity/speed
 *  here are that specific pet's stats, confirming (and feeding) the persisted
 *  PetRosterEntry for whichever pet this is. */
export interface AssignedCourier {
  shipmentId: number;
  petName: string;
  capacity: number;
  travelPenaltyPct: number;
  manifestCount: number;
}

/** Everything `smugglingPanelAdapter.ts` can pull from one `smug_tab=proto`
 *  response. `roster` and `destinations` are frequently empty — see each field's
 *  own doc comment for when they're populated. */
export interface SmugglingV2Snapshot {
  fleet: FleetEntry[];
  roster: PetRosterEntry[];
  blackMarket: BlackMarketItem[];
  destinations: DestinationOption[];
  assignedCourier: AssignedCourier | null;
  dailyProfitCapRemaining: number | null;
  /** The Daily Profit monitor's own red "Cap reached · resets midnight" label.
   *  The game's own statement that collecting is blocked, as opposed to
   *  `dailyProfitCapRemaining`'s raw figure, whose real cut-off is unknown:
   *  across every archived panel from 2026-09-15 to 09-22, the label appeared
   *  only with ≤ $792 left and never with less than $3.9M left otherwise.
   *  False when the monitor is missing. */
  dailyProfitCapReached: boolean;
  /**
   * "Hidden Cargo" — total unspent stash across every item, shared by the whole
   * account, distinct from any one pet's own carry capacity (`PetRosterEntry.capacity`).
   * Scales with player level (confirmed: "20 base at level 63... = 21" in one real
   * capture) — a `buy` fills this before a `v2_load` moves units from here onto a
   * pet's manifest, freeing the room back up. A pet whose own capacity exceeds this
   * max (common — George's 30 vs. a 21-slot stash) can only ever be loaded by
   * cycling buy→load→buy→load, never in one purchase. Null if the monitor board
   * itself isn't present.
   */
  hiddenCargo: { current: number; max: number } | null;
  /** See `LaunchAvailability`'s own doc — the single "can I send everyone
   *  idle right now" signal `v2_launch` automation gates on. */
  launchAvailability: LaunchAvailability;
  /** The `Game.smugV2OffloadAll(N)` argument when the bulk "Collect All"
   *  button exists on this fetch, `null` otherwise. Confirmed real: the
   *  button is entirely absent from the markup (not merely disabled) below
   *  2 ready deliveries — see docs/smuggling-bulk-actions-plan.md's
   *  design-requirement section. `N` always matches the live ready-delivery
   *  count exactly (57 real instances checked). */
  offloadAllCount: number | null;
  /** See `OpenRoute`'s own doc — the idle-pet-independent "which destination
   *  is open this hour" signal, read off the ribbon rather than the bulk
   *  block. */
  openRoute: OpenRoute | null;
}

/** What one click of "Run" actually did — shown in the in-page floating panel and
 *  kept as "last run" even after the panel closes and reopens. */
export interface CourierRunSummary {
  timestamp: number;
  /** Set when this call didn't run at all because another run was already
   *  in progress (the one-at-a-time guard); nothing was asked of the game. */
  notRun?: true;
  /** A collect (`v2_offload`/`v2_offload_all`) got no reply in time. The
   *  game may still have paid out, so the run banks whatever cash is on hand
   *  (see `runLeftCashOnHand`). */
  collectTimedOut?: true;
  offloaded: { petName: string; profit: number }[];
  // `items` rather than a single item/qty — a shipment can (and often does, once
  // pre-existing stash gets drained into it) carry a mix, not just what was
  // freshly bought this run.
  sent: { petName: string; items: { item: string; qty: number }[]; destination: string }[];
  skipped: { petName: string; reason: string }[];
  /** What one `v2_launch` call actually did — the bulk-dispatch counterpart
   *  to `sent`, populated instead of it whenever `launchAvailability` allows
   *  the bulk block (see docs/smuggling-bulk-actions-plan.md). `sent` stays
   *  in this type only for the old per-pet loop, which no longer runs
   *  (`v2_launch`'s own 1-idle-pet threshold covers every case it used to). */
  launched: { petCount: number; unitsSent: number; unitsBought: number; cashSpent: number; item: string; destination: string } | null;
  /** What one `v2_offload_all` call actually did — the bulk-offload
   *  counterpart to `offloaded`, populated instead of it whenever
   *  `offloadAllCount` is non-null (2+ ready deliveries). `offloaded` stays
   *  populated by the surviving single-shipment fallback for exactly 1
   *  ready delivery — the one case the bulk button doesn't cover. */
  offloadedBatch: { runsCollected: number; unitsSold: number; cashReceived: number; netProfit: number } | null;
  cashWithdrawn: number;
  /** Whatever cash-on-hand got swept into the bank at the end of this run, so it's
   *  not sitting exposed (the player's own worry: "so i don't get mugged and loose
   *  money"). Only attempted when the run itself put cash on hand — collected
   *  cargo, or withdrew to fund cargo — see petCourier.ts's `runLeftCashOnHand`.
   *  A failed or empty run leaves the player's own cash alone. */
  cashDeposited: number;
  stoppedReason: 'daily-cap-reached' | 'insufficient-funds' | 'no-idle-pets' | 'no-destination-available' | 'session-error' | 'shape-changed' | 'status-blocked' | 'repeated-rejection' | 'timed-out' | null;
  errors: string[];
}

/**
 * One step of a courier run, broadcast live as it happens — see
 * `messaging.ts`'s `courier-run-progress`. Purely a UI convenience: the
 * authoritative record is still the final `CourierRunSummary` a run resolves
 * with, which is what actually gets persisted. A dropped or missed progress
 * event (e.g. the panel wasn't open to hear it) costs nothing but a moment of
 * stale display — nothing here is relied on for correctness.
 */
export type CourierProgressEvent =
  | { kind: 'started' }
  | { kind: 'offloaded'; petName: string; profit: number }
  | { kind: 'drafting'; petName: string }
  | { kind: 'sent'; petName: string; items: { item: string; qty: number }[]; destination: string }
  | { kind: 'skipped'; petName: string; reason: string }
  | { kind: 'deposited'; amount: number }
  | { kind: 'error'; message: string }
  | { kind: 'finished' };

/** Read-only view into what the courier auto-watch background feature is
 *  currently tracking — the player's own ask: "even when it is active i have
 *  no idea what it is doing or even if it is doing anything." Assembled fresh
 *  on every request from live alarm state + storage, not itself persisted. */
export interface CourierWatchSummary {
  watchEnabled: boolean;
  autoDispatchEnabled: boolean;
  autoOffloadEnabled: boolean;
  /** Epoch ms the current rotation closes at, or `null` if the last check
   *  found dispatch unavailable (or nothing has checked yet). Only ever set
   *  by an actual `'open'` read — see `lastProbeResult`. Answers "can
   *  `v2_launch` actually fire right now" — for "which destination is open
   *  this hour" independent of idle-pet count, see `openRoute` instead. */
  destinationOpenUntil: number | null;
  /** Epoch ms of the last hourly *cycle*, whether or not it found anything
   *  actionable — `0` if none has run yet. A cycle with zero idle pets still
   *  runs (and reschedules), it just gets a `'no-idle-pets'` verdict instead
   *  of `'open'`/`'locked'` — see `lastProbeResult`. */
  lastCheckedAt: number;
  /** What the last cycle actually concluded about *dispatch* availability —
   *  `null` before the first cycle. Named `lastProbeResult` from when this
   *  came off a draft-then-cancel probe; now a direct, live read of the
   *  panel's own `launchAvailability` signal on every cycle (see
   *  docs/smuggling-bulk-actions-plan.md), so there's no "couldn't check"
   *  case left to distinguish from a real verdict — `'no-idle-pets'` is
   *  itself a confirmed answer (the panel's own "No idle couriers" reason),
   *  not a missed check. Renamed from `'skipped-no-idle-pets'`: nothing is
   *  ever skipped now (every cycle reads the live panel regardless of idle
   *  count), so the old name was a leftover from the probe-based design that
   *  genuinely did skip when it had no idle pet to draft with. */
  lastProbeResult: 'open' | 'locked' | 'no-idle-pets' | null;
  /** Epoch ms the next hourly check is scheduled for, or `null` if — for
   *  whatever reason — no alarm is currently armed. */
  nextDestCheckAt: number | null;
  /** Every pet currently in flight and when it's due back, soonest first. */
  pendingReturns: { petName: string; arrivesAt: number }[];
  /** See `OpenRoute`'s own doc — updated on every cycle regardless of
   *  `lastProbeResult`/idle-pet count, since the ribbon reveals this
   *  independently of whether anything is idle to send. */
  openRoute: OpenRoute | null;
  /** Why auto-watch last paused itself, shown until the player turns
   *  Background watch back on (which clears it). */
  pausedMessage: string | null;
  pausedAt: number | null;
}

/** Read-only snapshot for the in-page floating panel to render without
 *  triggering a run — the panel runs on the *game's* origin, not the
 *  extension's, so it can't reach `db.petRoster`/`storage` directly and has to
 *  ask background for this the same way it asks for a run. */
export interface CourierStatus {
  roster: PetRosterEntry[];
  lastRun: CourierRunSummary | null;
  watch: CourierWatchSummary;
  /** The run in progress right now, if any. */
  activeRun: CourierActiveRun | null;
}

/** A courier run that's still going: since when, and what it's waiting on
 *  right now. Kept in background memory only (see `petCourier.ts`). */
export interface CourierActiveRun {
  kind: 'dispatch' | 'offload';
  startedAt: number;
  /** What it's doing, e.g. "collecting Red-Tailed Hawk's cargo". */
  step: string;
  stepStartedAt: number;
}

/** User toggles for the courier auto-watch background feature (see
 *  `courierWatch.ts`) — read/written directly by the in-page courier panel,
 *  same direct-storage pattern as `CareerAutoConfig`. Two independent
 *  switches, not one — this system's own convention (applied consistently
 *  across every auto feature) is that anything automated can be turned off
 *  on its own, and offload/dispatch are genuinely two different automated
 *  actions with two different risk profiles (offload only collects what's
 *  already landed; dispatch spends cash and commits a pet to a new trip).
 *
 *  `watchEnabled` is the master switch for detection itself — the hourly
 *  destination check (a live read of the panel's own `launchAvailability`
 *  signal, see docs/smuggling-bulk-actions-plan.md) and the pet-return
 *  tracking alarm. Neither
 *  `autoDispatchEnabled` nor `autoOffloadEnabled` has any other trigger to
 *  run from (both only ever fire from inside the watch's own alarm
 *  handlers — see `courierWatch.ts`), so they're meaningless without it;
 *  turning `watchEnabled` off forces both back to `false` rather than
 *  leaving them showing "on" while nothing can ever act on them. Defaults to
 *  `false`, same off-by-default convention as every other kill switch in this
 *  extension (including the two action toggles below) — the player controls
 *  when a background feature starts running, not the install itself, even
 *  for a feature (detection) that previously had no switch at all and ran
 *  unconditionally. An existing install upgrading into this flag simply
 *  starts with watch off until turned on, the same thing every other auto
 *  feature already asks of a first-time user. */
export interface CourierAutoConfig {
  watchEnabled: boolean;
  autoDispatchEnabled: boolean;
  autoOffloadEnabled: boolean;
}

/** Background-owned runtime state for the hourly destination-rotation check —
 *  lets the pet-return alarm decide instantly whether a freshly-landed pet can
 *  be redispatched without a fresh panel read, and lets the panel (via
 *  `CourierWatchSummary`) show honestly what the last cycle actually found. */
export interface CourierWatchState {
  /** Epoch ms marking the end of the currently-open rotation hour, or `null`
   *  if the last check found dispatch unavailable (or none has checked
   *  yet). Only ever set by an actual `'open'` read. */
  destinationOpenUntil: number | null;
  /** Epoch ms of the last hourly cycle, whether or not it found dispatch
   *  available. */
  lastCheckedAt: number;
  /** See `CourierWatchSummary.lastProbeResult` — same field, persisted. */
  lastProbeResult: 'open' | 'locked' | 'no-idle-pets' | null;
  /** See `CourierWatchSummary.openRoute` — same field, persisted. */
  openRoute: OpenRoute | null;
  /** See `CourierWatchSummary.pausedMessage` — same field, persisted. */
  pausedMessage?: string | null;
  pausedAt?: number | null;
}

/** One in-flight shipment's computed return time, persisted so the dynamic
 *  `SMUGGLING_COURIER_RETURN` alarm survives a service-worker restart between
 *  being armed and firing — same reasoning as `PendingTravel`. */
export interface PendingCourierReturn {
  shipmentId: number;
  petName: string;
  arrivesAt: number;
}

/**
 * One crime card read from the live Crime Alley panel — see
 * `crimesAuto/crimesPanelParser.ts`. There is no persisted "which crimes to
 * grind" list: every cycle re-fetches the panel and targets whichever card
 * isn't `maxed` yet, in the order the page itself renders them (only the
 * player's *current*, unlocked district's crimes appear on the page at all —
 * the next district's cards simply aren't there until this one's boss is
 * beaten), so the automation always tracks the account's live district
 * without needing to be reconfigured when it advances.
 */
export interface CrimeCatalogEntry {
  crimeId: number;
  name: string;
  family: string;
  nerveCost: number;
  maxed: boolean;
}

/** User-configured — read/written directly by the popup, same as
 *  `CourierAutoConfig`. No crime/district selection to store: the runner
 *  always targets whatever the live panel shows (see `CrimeCatalogEntry`),
 *  so there is nothing here to pick beyond the on/off switch itself. */
export interface CrimesAutoConfig {
  enabled: boolean;
}

/** What one automated crime attempt actually did — shown in the popup as
 *  "last attempt", same role `CareerShiftResult` plays for Career Auto. */
export interface CrimeAttemptResult {
  timestamp: number;
  crimeId: number;
  crimeName: string;
  outcome: 'success' | 'busted-clean' | 'busted-bailed';
  cashGained: number;
  xpGained: number;
}

/**
 * Background-owned runtime state for the crimes auto-runner. Counters are
 * lifetime-since-last-reset (there's no natural "today" boundary the way a
 * career shift's daily cap has — Nerve just regenerates continuously), and
 * reset whenever the player flips automation back on after it finished a
 * district or they explicitly disable-then-re-enable it.
 */
export interface CrimesAutoStatus {
  lastAttempt: CrimeAttemptResult | null;
  attempts: number;
  successes: number;
  busts: number;
  cashEarned: number;
  xpEarned: number;
  /** Times bail was paid to clear a real jail sentence from a bust, and the
   *  cash-on-hand spent doing it (cash immediately before/after each bail
   *  call). The game takes whatever cash doesn't cover straight from the
   *  bank (see crimesAuto/runner.ts's `payBail`), and that bank part isn't
   *  counted here, so this undercounts the real bail cost. */
  bailsPaid: number;
  bailCashSpent: number;
  /** Same idea as the bail pair above, for heat-cap bribes. */
  bribesPaid: number;
  bribeCashSpent: number;
  /** Epoch ms the Crime Alley page (the district the player is standing in)
   *  was first seen with every crime `maxed` — `null` otherwise. The runner
   *  keeps checking while this is set and clears it once unfinished crimes
   *  show up again (see `runner.ts`). Older versions also switched
   *  Auto-Run off here, so old stored data can have this set with it off. */
  districtMasteredAt: number | null;
  pausedReason: 'error' | null;
  /** Same reasoning as `CareerAutoStatus.pausedMessage` — the notification
   *  that fired this is transient, so this is the only durable record of why. */
  pausedMessage: string | null;
  pausedAt: number | null;
}

/** One-at-a-time queue across background automations — see
 *  `background/automationQueue.ts` and docs/automation-queue.md.
 *  Off = every automation runs exactly as before the queue existed. */
export interface AutomationQueueConfig {
  enabled: boolean;
  /** Quiet hours (off by default): between `quietFromMin` and `quietToMin`
   *  (minutes after local midnight; may wrap past midnight) the queue steps
   *  aside and automations run as if it were off. For the player's nights:
   *  the computer only wakes for seconds at a time, and the queue's 3–8 s
   *  gap let one automation through per wake (archive, Oct 26 – Nov 11 2026). */
  quietHoursEnabled: boolean;
  quietFromMin: number;
  quietToMin: number;
}

/** Catch-up after sleep (off by default) — see background/automationCatchUp.ts. */
export interface AutomationCatchUpConfig {
  enabled: boolean;
}

/** The last time catch-up re-armed overdue checks, for the dashboard. */
export interface AutomationCatchUpStatus {
  lastAt: number | null;
  items: { feature: AutomationQueueFeature; lateMs: number }[];
}

export type AutomationQueueFeature =
  | 'pet-courier'
  | 'street-intel'
  | 'career-auto'
  | 'crimes-auto'
  | 'real-estate-auto'
  | 'stock-market'
  | 'street-racing'
  | 'garage'
  | 'inventory'
  | 'achievements'
  | 'gold-run'
  | 'stats-refresh'
  | 'pet-scan'
  | 'buy-targets';

export interface AutomationScheduleItem {
  feature: AutomationQueueFeature;
  /** running = mid-run now; waiting = queued behind another; scheduled =
   *  next check at `nextAt`; off = its own switch is off. */
  state: 'running' | 'waiting' | 'scheduled' | 'off';
  nextAt: number | null;
}

/** What the dashboard and the "Up next" chip show — built in the background
 *  (alarms + the queue's in-memory state), see automationSchedule.ts. */
export interface AutomationScheduleSnapshot {
  now: number;
  queueEnabled: boolean;
  /** Set while quiet hours have the queue stepping aside: when they end. */
  queueQuietUntil: number | null;
  holder: { feature: AutomationQueueFeature; startedAt: number } | null;
  items: AutomationScheduleItem[];
}

/** One turn through the queue, kept for the dashboard. `outcome`:
 *  'ok' / 'error' = the feature's own run finished or threw;
 *  'forced-wait' = waited the maximum and went ahead anyway;
 *  'skipped' = a stock price check skipped because the queue was busy. */
export interface AutomationQueueLogEntry {
  feature: AutomationQueueFeature;
  queuedAt: number;
  startedAt: number | null;
  endedAt: number;
  waitedMs: number;
  outcome: 'ok' | 'error' | 'forced-wait' | 'skipped';
  /** A previous holder was treated as gone after the maximum hold time. */
  tookOverStale?: AutomationQueueFeature;
}

/** Progress of Combat Stats → Advisor → Pet's "Read all pets' stats"
 *  (background/features/petStatScan.ts). */
/** One pet's share of a confirmed points plan (Combat Stats → Pet planner). */
export interface PetSpendPlanEntry {
  petId: number;
  name: string;
  alloc: { str: number; def: number; agi: number; dex: number };
}

export interface PetScanState {
  /** 'read' = Read all pets' stats; 'spend' = the points planner. */
  mode: 'read' | 'spend';
  running: boolean;
  startedAt: number | null;
  finishedAt: number | null;
  /** Pets to visit (not counting the one active at the start). */
  total: number;
  done: number;
  current: string | null;
  read: string[];
  /** Spend mode: what was spent on each pet, e.g. "+8 DEX". */
  spent: { name: string; text: string }[];
  skipped: { name: string; reason: string }[];
  error: string | null;
  /** The pet put back at the end, null when it couldn't be. */
  restored: string | null;
  stopRequested: boolean;
}

/** One time an automation switched itself off (or paused itself) without
 *  the player asking, kept so the reason survives switching it back on.
 *  Written by `shared/stopLog.ts`; shown on Dashboard → Automations and
 *  copied into every HTTP-archive export header (`stopLog`). */
export interface AutomationStopLogEntry {
  at: number;
  feature: AutomationQueueFeature;
  message: string;
}

/**
 * One job listed on the Careers panel, as read from the live page — see
 * `careersPanelParser.ts`. `otEnergyCost`/`otAvailable` reflect a real quirk
 * confirmed from the panel markup: a job's Overtime button (and its own energy
 * cost) simply doesn't exist in the HTML until that job reaches rank 2 — a
 * never-worked job's card has only the normal Work Shift button.
 */
export interface CareerCatalogEntry {
  careerId: number;
  name: string;
  /** Which of the game's own career-page tabs this job is filed under
   *  ("Iron River Syndicate", "Society for Balance & Prosperity", etc.) —
   *  read from the real `cv2-fam-name` section header, not inferred. A job
   *  the account has already worked also appears in a synthetic "Recent"
   *  tab (see `parseCareersCatalog`'s own doc) — `family` is always the
   *  real tab name, never `"Recent"`, once that job's real tab has also
   *  been seen in the same fetch. */
  family: string;
  energyCost: number;
  otEnergyCost: number | null;
  otAvailable: boolean;
}

/** One accuracy value the auto-runner may submit, and how often relative to the
 *  others — see `careerAuto/runner.ts`'s weighted pick. Deliberately a short list
 *  of exact values rather than a random range: every real accuracy this account
 *  has ever submitted was one of a handful of discrete numbers (the mini-game
 *  snaps to zones, not continuous 0–100), so a smooth random spread would look
 *  less natural than picking from the same small set the account already has
 *  real history for. */
export interface CareerAccuracyWeight {
  value: number;
  weight: number;
}

/** User-configured — read/written directly by the popup, same as
 *  `NotificationPreferences`/`PageFeaturePreferences`. `energyCost`/`otEnergyCost`
 *  are captured once at job-selection time from a `CareerCatalogEntry` rather than
 *  re-fetched on every run, since a job's energy cost is not expected to change —
 *  the popup's "Refresh job list" action re-syncs it if ever needed.
 *
 *  Deliberately **no** `otAvailable` field here, unlike `CareerCatalogEntry` — it
 *  used to exist and be ANDed into `runner.ts`'s overtime decision alongside the
 *  live per-cycle `isCareerOvertimeUnlocked` check. Unlike the costs above,
 *  whether OT is unlocked genuinely does change (the moment a job reaches rank
 *  2) and this account's own automation ran that whole way through, so a value
 *  frozen from job-selection time — before rank 2, for any job picked early —
 *  silently vetoed OT forever no matter what the live check said. Confirmed
 *  real (2026-09-19): 80+ automated shifts, energy well over the OT cost on
 *  many of them, zero ever ran Overtime; manual play used it freely the whole
 *  time. The live check alone is now authoritative. */
export interface CareerAutoConfig {
  enabled: boolean;
  careerId: number | null;
  careerName: string;
  energyCost: number;
  otEnergyCost: number | null;
  accuracyWeights: CareerAccuracyWeight[];
  /** 'normal' (default): only ever runs normal shifts. Rank goes by shift
   *  count and Overtime is still one shift for twice the energy, so normal
   *  climbs ranks (and unlocks Rank Rewards) twice as fast per energy.
   *  'hybrid': Overtime whenever the job is rank 2+ and energy covers it,
   *  otherwise a normal shift — the behavior before this setting existed. In
   *  practice mostly normal shifts: energy reaches the normal cost long before
   *  the Overtime one, so Overtime only fires off a stockpile.
   *  'overtime': waits for the Overtime cost and never spends energy on a
   *  normal shift once the job is rank 2+ — 3× cash and XP for 2× energy. A
   *  rank-1 job can't do Overtime yet, so it runs normal shifts until rank 2. */
  shiftMode: 'normal' | 'hybrid' | 'overtime';
  /** When a shift is ready (off cooldown) but energy is short, top up with
   *  Energy Drinks / Boosters / Adrenaline Shots: just enough for that
   *  shift, smallest first, never past max energy. Off by default. */
  useEnergyItems: boolean;
  /** Energy Drinks always left in stock (agreed with the player 2026-11-10). */
  energyDrinkKeep: number;
  /** Same moment, the free daily energy refill. Off by default. */
  useFreeRefill: boolean;
}

/** Career Auto's energy top-ups today, background-owned. Its own key, not
 *  `CareerAutoStatus`, which the runner rewrites whole on every shift. */
export interface CareerEnergyStatus {
  /** Game day (resets 23:00 UTC) the counts belong to. */
  itemDay: string;
  itemsUsed: Record<string, number>;
  itemEnergy: number;
  /** Game day the free energy refill was used, or seen already used. */
  refillDoneDay: string | null;
}

/** What one automated shift actually did — the background-owned counterpart to
 *  `CourierRunSummary`, shown in the Career Auto popup tab as "last shift." */
export interface CareerShiftResult {
  timestamp: number;
  careerId: number;
  careerName: string;
  overtime: boolean;
  accuracy: number;
  tier: string;
  tierLabel: string;
  cash: number;
  xp: number;
  promoted: boolean;
  leveledUp: boolean;
  rankName: string;
}

/**
 * Background-owned runtime state for the career auto-runner — distinct from
 * `CareerAutoConfig` (what the player chose) the same way `CourierRunSummary`
 * is distinct from a settings object. `nextEligibleAt` is this feature's own
 * tracking of the job's cooldown, seeded only from `cooldown_seconds` on a
 * response to a call *this automation* made — see `runner.ts`'s note on the
 * residual risk of that going stale if the same job is also run manually.
 */
export interface CareerAutoStatus {
  lastShift: CareerShiftResult | null;
  nextEligibleAt: number | null;
  pausedReason: 'fired' | 'error' | null;
  /** The actual diagnostic text `pause()` fired as a notification — that
   *  notification is transient (missed toast = message gone forever), so
   *  this is the only durable record of *why* it stopped, shown in the
   *  popup's paused banner instead of a generic canned line. */
  pausedMessage: string | null;
  pausedAt: number | null;
  /** Count of shifts run since `shiftsTodayDate`, a local calendar-day key
   *  (`YYYY-M-D`) — not UTC, so it resets at the player's own midnight, not an
   *  arbitrary one. Rolling the day over is the *reader's* job, not something
   *  written proactively at midnight: both `runner.ts` (about to record a new
   *  shift) and the popup (about to display the count) compare this key against
   *  today's before trusting `shiftsToday`, and treat a stale key as 0. */
  shiftsToday: number;
  shiftsTodayDate: string;
  /** Sum of `CareerShiftResult.cash` across every shift counted in
   *  `shiftsToday` — same `shiftsTodayDate` key governs both, so they reset
   *  together at read time rather than needing a second date field. */
  cashToday: number;
  /** Why the last check didn't run a shift, for the popup's line under Next
   *  Shift. Cleared by a shift or a pause; optional because statuses saved
   *  before it existed don't have it. */
  waiting?: CareerAutoWaiting | null;
}

/** What a Career Auto check found blocking it. `until`/`readyAt` are the
 *  game's own countdowns, shown for context only: checks still run on the
 *  short fallback interval, since bailing out, a hospital discharge or an
 *  energy refill can end the wait early. */
export type CareerAutoWaiting =
  | { kind: 'cooldown' | 'jail' | 'hospital' | 'travel'; until: number }
  | { kind: 'energy'; need: number; have: number; readyAt: number | null };

/** One Career Advisor goal: work `careerId` until its rank-`targetRank` perk
 *  (R1–R4) is earned. */
export interface CareerGoal {
  careerId: number;
  careerName: string;
  targetRank: 1 | 2 | 3 | 4;
}

/** Written by the Dashboard's Career Advisor; the background only ever
 *  removes a finished goal from `goals` (fresh read, then write). Every
 *  toggle defaults off. See docs/career-advisor-plan.md. */
export interface CareerGoalsConfig {
  /** Goal mode: Career Auto works the first unfinished goal's job. Needs
   *  Career Auto itself switched on. */
  enabled: boolean;
  goals: CareerGoal[];
}

/** Background-owned (the Dashboard asks the background to change it). */
export interface CareerGoalsStatus {
  /** Last goals finished, newest first (at most 10). */
  completed: { careerName: string; targetRank: number; perk: string; at: number }[];
  /** Set when goal mode finished its last goal; reminders repeat while set. */
  queueFinishedAt: number | null;
  queueFinishedCareerId: number | null;
  lastReminderAt: number | null;
  /** Goals already reported as waiting for a level, so it's said once. */
  lockedNotified: number[];
}

/** User-configured — read/written directly by the popup, same as
 *  `CareerAutoConfig`. `minSuccessPct` gates which opportunities are worth
 *  scouting into an attempt at all: the automation walks candidates by
 *  reward-per-Stamina value and stops at the first whose best scouted
 *  approach clears this floor, skipping the rest of the cycle if none do.
 *  Default (50) is grounded in this account's own real history — see
 *  docs/street-intel-plan.md's auto-attempt section — not an arbitrary guess. */
export interface StreetIntelAutoConfig {
  enabled: boolean;
  minSuccessPct: number;
  /** 'revealed' (default): only ever ranks/attempts an approach the scout
   *  actually gave real odds for — zero formula risk, but a card where the
   *  one revealed approach misses the floor gets skipped even if a hidden
   *  approach would have been great. 'computed': after scouting, also scores
   *  every hidden approach on the same card via the exact formula (see
   *  `@/shared/streetIntelEstimate`) using that same scout's real `base_pct`
   *  and shared modifiers — worst-case ~3pt error (env_stat defaulted to 0),
   *  90.8% exact on real historical data — and lets a hidden approach win the
   *  ranking. Confirmed live (2026-09-06) that `attempt` accepts any approach
   *  regardless of which one was revealed — see
   *  docs/street-intel-partial-reveal.md's "Correction" note. */
  oddsMode: 'revealed' | 'computed';
  /** 'topPayout' (default): scout only the `STREET_INTEL_AUTO_TOP_PAYOUT_SCOUTS`
   *  (2) highest-paying affordable candidates (by reward midpoint), then rank
   *  those. Replaced the original scout-every-affordable-candidate behavior
   *  (~30% of all Stamina went on scouting) before either mode shipped.
   *  Replay: $18.2M/day scouting everything vs $20.6M top 2 vs $20.1M top 3.
   *  'smart': scout candidates in order of their
   *  best *possible* EV (a pre-scout upper bound on odds — see
   *  `upperBoundEstimate` in `@/shared/streetIntelEstimate`) and stop as soon
   *  as the best real EV already found beats every remaining candidate's
   *  bound. Same pick in almost every case, far fewer paid scouts — replayed
   *  against 2026-09-14..10-04 history: scouting 203 -> 64 Stamina/day, net
   *  +14% (verification/street-intel/simulate_target_selection.py).
   *  'exact': as 'smart', but each card is ranked by its exact pre-scout odds
   *  (`@/shared/streetIntelPredict` — wiki base, the card's condition
   *  sentence, the player's modifiers; 99% exact) instead of the risk-tier
   *  bound, and a card predicted under `minSuccessPct` isn't scouted. A card
   *  that can't be predicted falls back to the bound. Replayed for October
   *  (verification/street-intel/simulate_scout_modes.py): $41.32M/day vs
   *  smart $41.21M, 43.7 vs 45.3 scout Stamina.
   *  'blind': no scout — attempts the best-EV card whose predicted
   *  odds clear `minSuccessPct`, sending the game's own Go Blind request
   *  (`scouted=0`, otherwise identical). When no card can be predicted or
   *  none clears, that cycle runs as 'exact'. Blind attempts were found to
   *  land at least as often as scouted ones (docs/street-intel-plan.md,
   *  "Go blind: first live results"). */
  scoutMode: StreetIntelScoutMode;
  /** 'reuse' (default): reuse the attempt's own approach, `steel_yourself`
   *  falling back to the best overall fallback win rate — the original
   *  behavior. 'avoidBlocked': same pick, unless that choice is known to be
   *  a losing one for this specific complication scenario (see
   *  `@/shared/streetIntelComplications`), in which case the best remaining
   *  choice for that scenario is used instead. Blocked picks went 0/91 in the
   *  2026-10-04 analysis and cost 86% of all complication cash lost
   *  (verification/street-intel/verify_complication_blocked_choices.py). */
  complicationMode: StreetIntelComplicationMode;
  /** Minimum card value: skip (and don't scout) any card whose reward
   *  midpoint is under this, saving Stamina for bigger ones — they pay far
   *  more per Stamina (see `STREET_INTEL_AUTO_DEFAULT_MIN_CARD_VALUE`). 0
   *  means no minimum. Lifted while Stamina is at least
   *  `STREET_INTEL_AUTO_MIN_CARD_STAMINA_RELEASE` of max, so a full bar never
   *  wastes regen. Replaced the "Big cards only" toggle and its floor. */
  minCardValue: number;
  /** Extreme-risk cards must also be worth `extremeMinValue` — they fail ~40%
   *  of the time under $1M while paying about the same per Stamina as
   *  high-risk cards of the same size (Aug 10–Oct 30: 142 attempts), so it
   *  cuts failures at roughly no change in cash. Off by default; the
   *  Analytics tab suggests it only if it would add cash. Lifted with
   *  `minCardValue` once Stamina is near full. */
  extremeMinEnabled: boolean;
  extremeMinValue: number;
}

export type StreetIntelScoutMode = 'topPayout' | 'smart' | 'exact' | 'blind';
export type StreetIntelComplicationMode = 'reuse' | 'avoidBlocked';

/** Running totals for one scoutMode+complicationMode combination — what lets
 *  the player compare the original behavior against the new modes on their
 *  own live results rather than only on the historical replay. Net per
 *  Stamina (`(gross - cashLost) / (scoutStamina + attemptStamina)`) is the
 *  number that matters: Street Intel is Stamina-bound, not cooldown-bound. */
export interface StreetIntelModeTally {
  since: number;
  cycles: number;
  /** Stamina actually charged for scouting — a `cached: true` re-scout is
   *  free and isn't counted. */
  scoutStamina: number;
  attempts: number;
  attemptStamina: number;
  gross: number;
  cashLost: number;
  complications: number;
  complicationWins: number;
}

/** What one automated attempt (+ its complication, if one came up) actually
 *  did — the Street Intel counterpart to `CareerShiftResult`. */
export interface StreetIntelAttemptResult {
  timestamp: number;
  opportunityTitle: string;
  riskTier: 'low' | 'medium' | 'high' | 'extreme';
  legendary: boolean;
  approach: string;
  scoutedPct: number;
  /** Whether `scoutedPct` came from the scout's own real `estimate_pct`
   *  ('real') or from the 'computed' odds mode scoring a hidden approach via
   *  the exact formula (see `StreetIntelAutoConfig.oddsMode`). Always 'real'
   *  when `oddsMode` is 'revealed'. 'predicted' for a blind attempt: no
   *  scout, odds from `@/shared/streetIntelPredict`. */
  pctSource: 'real' | 'computed' | 'predicted';
  /** True when attempted without scouting (`scoutMode: 'blind'`). Optional for
   *  attempts recorded before it existed. */
  blind?: boolean;
  outcomeBand: string;
  reward: number;
  jailSeconds: number;
  hadComplication: boolean;
  /** The scenario's own narrative text (`complication.type` from the
   *  `attempt` response, e.g. "You hear footsteps behind the door.") — the
   *  key `complicationTypeStats` below tallies by. Null alongside
   *  `complicationChoice: null` when there was no complication at all. */
  complicationType: string | null;
  complicationChoice: string | null;
  /** True when `complicationChoice` came from the `steel_yourself`-has-no-
   *  equivalent fallback (picked by real historical fallback win rate — see
   *  `pickComplicationChoice` in actionRunner.ts) rather than directly
   *  reusing the approach that actually won the attempt. Null alongside
   *  `complicationChoice: null` when there was no complication at all. See
   *  docs/street-intel-complication-tracking.md. */
  complicationWasFallback: boolean | null;
  complicationSuccess: boolean | null;
  /** Set only when `complicationMode: 'avoidBlocked'` overrode the choice the
   *  original rule would have made — that original choice, for the record. */
  complicationAvoided?: string | null;
  /** Which modes this attempt ran under. Optional only because attempts
   *  recorded by builds before these modes existed don't have them. */
  scoutMode?: StreetIntelScoutMode;
  complicationMode?: StreetIntelComplicationMode;
}

/**
 * One opportunity the runner actually scouted during a cycle — a real API
 * call and real Stamina spent, whether or not it ended up chosen. Without
 * this, only the winning candidate's `estimate_pct` was ever visible (on
 * `StreetIntelAttemptResult`); everything scouted-and-rejected along the way
 * (e.g. the best-value opportunity coming in under the success threshold and
 * getting passed over for something cheaper) left no trace at all.
 */
/** One approach's odds as considered during ranking — either the scout's own
 *  real number, or (only under `oddsMode: 'computed'`) a hidden approach
 *  scored via the exact formula. Logging both side by side, for every
 *  approach on the card rather than just the winner, is what lets you tell
 *  after the fact whether 'computed' mode actually changed the pick versus
 *  what 'revealed' mode would have done with the same card. */
export interface ScoutedApproachEstimate {
  key: string;
  estimatePct: number;
  source: 'real' | 'computed';
}

export interface ScoutedCandidateLog {
  title: string;
  riskTier: 'low' | 'medium' | 'high' | 'extreme';
  legendary: boolean;
  staminaCost: number;
  /** reward-midpoint ÷ staminaCost — the same ranking value the runner
   *  sorted candidates by, so the log shows *why* this one was tried before
   *  the others. */
  valueRatio: number;
  /** Null if the scout call itself came back `ok:false` (e.g. a stamina
   *  race) rather than with real estimates. */
  approach: string | null;
  estimatePct: number | null;
  /** Null alongside `approach: null`. See `StreetIntelAttemptResult.pctSource`. */
  pctSource: 'real' | 'computed' | 'predicted' | null;
  /** Every approach this candidate was actually ranked among — just the
   *  scout's revealed approach(es) under `oddsMode: 'revealed'`, or every
   *  approach on the card (real + computed) under 'computed'. Empty if the
   *  scout call itself failed. */
  approaches: ScoutedApproachEstimate[];
  /** True for the one candidate (at most) that cleared `minSuccessPct` and
   *  was actually attempted. */
  chosen: boolean;
}

/**
 * Background-owned runtime state for the Street Intel auto-runner — same
 * split from `StreetIntelAutoConfig` that `CareerAutoStatus` has from
 * `CareerAutoConfig`. Unlike Career, there's no `'fired'`-equivalent pause
 * reason here: a `disaster` outcome (real jail time) is a confirmed, expected
 * result this feature keeps running through — not an anomaly to stop for. The
 * only pause reason is a response shape this feature doesn't recognize at all.
 */
/** Running win/loss tally for one complication choice, in one situation. */
export interface ComplicationChoiceStats {
  attempts: number;
  successes: number;
}

/**
 * Win/loss tallies for one complication choice, split by *why* that choice
 * was made — see docs/street-intel-complication-tracking.md. `direct` is a
 * choice that matched whatever approach actually won the attempt (a strong
 * signal: it was genuinely the best-scouted option). `fallback` is a choice
 * that only got picked because the real winner was `steel_yourself` (no
 * complication equivalent), so it's the *second*-best scouted approach, not
 * the best — a weaker bet by construction. Kept separate rather than folded
 * into one count per choice, since conflating them would muddy whichever
 * signal either one actually carries.
 */
export interface ComplicationTrackingBucket {
  direct: ComplicationChoiceStats;
  fallback: ComplicationChoiceStats;
}

export type ComplicationChoiceKey = 'fight' | 'run' | 'talk';

/**
 * Win/loss tally per choice, further split by the complication's own scenario
 * text (`complication.type`, e.g. "You hear footsteps behind the door.") —
 * a richer signal than `ComplicationTrackingBucket`'s direct/fallback split,
 * since different scenarios plausibly favor different choices regardless of
 * which approach won the attempt (see docs/street-intel-estimate-calculation.md's
 * "Complication Analysis" section for the hypothesis this exists to test).
 * Keyed by the literal scenario string rather than any enum, since the full
 * set of possible scenarios isn't confirmed closed. Same "accumulates for as
 * long as the automation runs" reasoning as `complicationStats`. Acted on
 * only under `complicationMode: 'avoidBlocked'`, and only to rule a choice
 * *out* for a scenario (0 wins in 2+ tries) — see
 * `@/shared/streetIntelComplications`.
 */
export type ComplicationTypeStats = Record<string, Record<ComplicationChoiceKey, ComplicationChoiceStats>>;

export interface StreetIntelAutoStatus {
  lastAttempt: StreetIntelAttemptResult | null;
  nextEligibleAt: number | null;
  pausedReason: 'error' | null;
  /** Same reasoning as `CareerAutoStatus.pausedMessage` — the notification
   *  fired alongside a pause is transient, this is the durable record. */
  pausedMessage: string | null;
  pausedAt: number | null;
  /** Same local-calendar-day-key pattern as `CareerAutoStatus.shiftsToday` —
   *  see its comment for why the rollover is read-time, not write-time. */
  attemptsToday: number;
  attemptsTodayDate: string;
  /** Sum of `StreetIntelAttemptResult.reward` across every attempt counted in
   *  `attemptsToday` — same `attemptsTodayDate` key governs both. Deliberately
   *  not netted against `cash_lost` from a failed complication (that's a
   *  separate, rarer number — see docs/street-intel-complication-tracking.md
   *  — and netting it here would make this tile silently disagree with
   *  `lastAttempt.reward`, which is also gross). */
  cashToday: number;
  /** Every candidate scouted on the most recent eligible cycle, in the order
   *  tried — populated even on a cycle where nothing cleared the threshold
   *  and no attempt happened at all, which is exactly the case that's
   *  otherwise invisible. Overwritten in full each cycle, not appended to —
   *  this is "what just happened," not a growing history. */
  lastCycleScouted: ScoutedCandidateLog[];
  lastCycleAt: number | null;
  /** Unlike `lastCycleScouted`, this *does* accumulate across every cycle,
   *  for as long as the account keeps running this automation — there's
   *  currently no odds data for any complication choice at all, so this is
   *  the only way to eventually know which choice actually wins more, rather
   *  than guessing. See docs/street-intel-complication-tracking.md. */
  complicationStats: Record<ComplicationChoiceKey, ComplicationTrackingBucket>;
  /** See `ComplicationTypeStats`'s own doc comment. The auto-runner's
   *  all-time record, kept as history only: ranking (FF PICK/AVOID,
   *  `avoidBlocked`) reads the seed table plus the separate post-cutoff tally
   *  instead, which also counts manual play — see
   *  background/features/streetIntel/complicationTally.ts. */
  complicationTypeStats: ComplicationTypeStats;
  /** How many affordable candidates the last cycle left unscouted because
   *  smart scouting proved none of them could beat what it had already found.
   *  Under `scoutMode: 'topPayout'`, the candidates past the top-payout cap.
   *  Optional for pre-existing statuses. */
  lastCycleSkipped?: number;
  /** Keyed `${scoutMode}+${complicationMode}` — see `StreetIntelModeTally`.
   *  Optional for pre-existing statuses. */
  modeTallies?: Record<string, StreetIntelModeTally>;
  /** Why the last check didn't attempt anything; null after an attempt.
   *  Optional for pre-existing statuses. */
  waiting?: StreetIntelAutoWaiting | null;
}

/** Progress of Street Intel Analytics' one-time history load: the seed is
 *  in, and the extension's own archive is replayed from `cutoff` up to
 *  `replayUntil` (the first start after the update), `replayedThrough`
 *  saved after every batch so a suspended background resumes there. */
export interface StreetIntelAnalyticsSeedState {
  cutoff: number;
  replayUntil: number;
  replayedThrough: number;
}

/** What a Street Intel Auto check found blocking it, same idea as
 *  `CareerAutoWaiting`. `until` is the game's own countdown, for context only:
 *  blocked checks still poll, since bailing out or a discharge can end it
 *  early. `stamina` is the cheapest scout + attempt on the board; `no-pick`
 *  means nothing affordable cleared the success floor (or nothing was listed);
 *  `saving` is waiting for a card at the minimum card value. */
export type StreetIntelAutoWaiting =
  | { kind: 'cooldown' | 'jail' | 'hospital' | 'travel'; until: number }
  | { kind: 'stamina'; need: number; have: number }
  | { kind: 'no-pick' }
  /** A Gold Run is using the Stamina; see background/features/goldRun. */
  | { kind: 'gold-run' }
  /** Nothing on the board meets the minimum card value; saving Stamina
   *  until one appears (or the bar reaches its release point). */
  | { kind: 'saving'; floor: number; have: number; releaseAt: number };

/**
 * One hourly price sample for one stock market symbol — see
 * docs/stock-market-tracker-plan.md. `id` is a natural composite key
 * (`"${symbol}:${hour}"`) rather than an auto-increment one, so re-polling the
 * same hour (the game's own `poll` action returns a rolling 47h window, and
 * `chart` timeframes overlap it further) is a plain overwrite-in-place, never
 * a duplicate row.
 *
 * `hour` is the game's own hour counter (hours since `STOCK_MARKET_LAUNCH_TS`,
 * confirmed 1:1 with real time) — the same unit `StockRumorRecord.generatedHour`/
 * `expiresHour` use, which is what makes joining a rumor to "the price when it
 * fired" and "the price when it resolved" a plain lookup rather than a
 * timestamp-nearest-match.
 */
export interface StockPricePoint {
  id: string;
  symbol: string;
  hour: number;
  price: number;
  /** Real-world ms, derived from `hour` — kept alongside it only so a raw
   *  export reads as a normal timestamp without recomputing one. */
  timestamp: number;
}

/**
 * One stock market rumor, tracked from the moment it's first seen (as the
 * live, unresolved `rumor` a poll returns) through to its resolution (once it
 * ages into that poll's `whispers` history, which is the only place the game
 * reveals whether it was actually `truthFlag: 'True'` or `'False'`).
 *
 * This is the whole point of the tracker: the game itself only keeps ~5-9 of
 * these per stock (its own rolling whispers window) and only 30 days of price
 * history, so this table is the only place this data survives past that —
 * see docs/stock-market-tracker-plan.md for what it's for.
 */
export interface StockRumorRecord {
  /** The game's own id for this rumor (e.g. `"BSEC-Y01-R005"`) — stable and
   *  already unique, so it's the primary key rather than a synthetic one. */
  rumorCode: string;
  symbol: string;
  direction: string;
  severity: string;
  quality: string;
  playerText: string;
  generatedHour: number;
  expiresHour: number;
  /** Null while this is still the live, unresolved rumor. Becomes `'True'`/
   *  `'False'` once it appears in a `whispers` list, and never changes again
   *  after that (the game never revises a resolved rumor). */
  truthFlag: 'True' | 'False' | null;
  firstSeenAt: number;
  /** Updated on every poll that still sees this rumor_code, resolved or not —
   *  lets a later analysis tell "still being tracked" apart from "the account
   *  stopped polling a while ago" without needing the poller's own logs. */
  lastSeenAt: number;
  resolvedAt: number | null;
}

/** Runtime status of the background poller in poller.ts — same "simple
 *  nullable, not merged with defaults" shape as CareerAutoStatus, since
 *  there's no meaningful default for "when did this last run". Read by the
 *  in-page overlay (content/features/stockMarket) via a message round-trip,
 *  the only way it can reach this — the overlay runs on the game's origin,
 *  the data lives in the extension's own IndexedDB, which only the
 *  background service worker/popup can open directly. */
export interface StockMarketPollStatus {
  lastPollAt: number | null;
  /** Set on the most recent failed attempt, cleared on the next success —
   *  not accumulated, so a transient failure that later recovers doesn't
   *  keep reading as broken forever. Still set (to the pause reason) while
   *  `paused` is true. */
  lastError: string | null;
  /** True once the poller has hard-stopped itself after a response it
   *  doesn't recognize at all — deliberately narrower than "any failure":
   *  an ordinary rejection (hospitalized, jailed, or anything else the game
   *  reports through its normal `{ok:false,"error":"..."}` channel) is not
   *  cause for this, since that's just the game's regular error reporting,
   *  the same thing a legitimate player would see. This exists for the
   *  genuinely unrecognized case — because blindly retrying an interaction
   *  the game itself may be treating as unusual, indefinitely and
   *  unattended, is a real account-safety question, not just a wasted call.
   *  Same reasoning Career Auto / Street Intel Auto already pause for, ported
   *  here even though this feature spends nothing and risks no game state,
   *  because the risk being guarded against isn't resource loss — it's
   *  unattended repetition of something the game's response says is not
   *  normal. Cleared only by an explicit resume (see poller.ts's `resume`). */
  paused: boolean;
}

/** One entry from `races_v2.php`'s `get_all` — the racing overlay's own list.
 *  Manual/tap-triggered (see `runRace` in `background/features/streetRacing`),
 *  not a background auto-runner, so unlike Crimes/Career Auto there is no
 *  config type here: nothing to pick ahead of time beyond which race the
 *  player taps. `attemptsToday`/`dailyCap` are the server's own count, not a
 *  locally-tracked one — the same call that runs a race also returns the
 *  post-attempt values, so there's nothing to drift out of sync locally. */
export interface RaceCatalogEntry {
  id: number;
  name: string;
  opponentName: string;
  opponentTitle: string;
  cityName: string;
  cashReward: number;
  xpReward: number;
  staminaCost: number;
  dailyAttempts: number;
  attemptsToday: number;
  unlocked: boolean;
  requiredBossId: number | null;
  bossCleared: boolean;
  grudgeLocked: boolean;
  wins: number;
  losses: number;
  currentStreak: number;
  bestStreak: number;
  /** `'district'` or `'family'` — a `'family'` race is one of the five
   *  weekly Family Challenges (Iron River/SBP/Kito-gumi/Viola/Volkskaya),
   *  which are additionally gated by `RaceCatalog.allegiance` regardless of
   *  `unlocked`/`bossCleared` — see `familySlug`'s own doc. */
  raceType: string;
  /** Only set for a `raceType === 'family'` entry — the same
   *  opponent-name-to-slug mapping the live panel's own client JS uses
   *  (`{"Iron River":"iron_river","SBP":"sbp",...}[opponent_name]`) to
   *  decide whether this is the family the player picked for the week.
   *  `null` for a `'district'` race, or if `opponentName` is ever an
   *  unrecognized value the mapping doesn't cover. */
  familySlug: string | null;
  /** The game's own pre-race win-odds display (confirmed real: Tunnel
   *  Circuit showed `100` for every guaranteed-win opponent this account had
   *  faced until "Static," which showed `70`). Below 100 means `accuracy`
   *  can actually decide the outcome, not just the size of a cash bonus — see
   *  `STREET_RACING_ACCURACY_HARD_RACE_MEAN`'s own doc in shared/constants.ts. */
  oddsPct: number;
}

export interface RaceCatalog {
  weather: string;
  weatherPct: number;
  car: {
    name: string;
    category: string;
    vehicleClass: string;
    topSpeed: number;
    handling: number;
    acceleration: number;
  };
  races: RaceCatalogEntry[];
  /** The one family slug (see `RaceCatalogEntry.familySlug`) the player
   *  picked this week, confirmed from real captures to reset to `null` on a
   *  weekly boundary until they pick again via `choose_family` — a
   *  `'family'`-type race is only actually runnable when this matches its
   *  own `familySlug`; every other family race is locked ("Not Your
   *  Family") for the rest of the week regardless of anything else about
   *  it. */
  allegiance: string | null;
  allegianceFavor: number;
  allegianceCap: number;
}

/** What one manually-triggered race attempt actually did — same "last
 *  attempt" role `CrimeAttemptResult` plays for Crimes Auto, just returned
 *  directly to the overlay's `chrome.runtime.sendMessage` call rather than
 *  only stored, since the overlay needs it immediately to update the race
 *  row that was just run. */
export interface RaceAttemptResult {
  timestamp: number;
  raceId: number;
  raceName: string;
  opponentName: string;
  won: boolean;
  /** The value actually submitted as `accuracy` — sampled from this
   *  account's own real minigame-result spread, see
   *  `STREET_RACING_ACCURACY_MEAN`'s doc for where that spread came from. */
  accuracySent: number;
  cashAwarded: number;
  xpAwarded: number;
  wins: number;
  losses: number;
  attemptsToday: number;
  dailyCap: number;
  currentStreak: number;
}

/** Background-owned lifetime tally for the Street Racing overlay — same
 *  "simple running counters, no daily boundary tracked locally" shape as
 *  Crimes Auto's, since the per-race daily cap is already the server's own
 *  `attemptsToday`/`dailyCap` on each `RaceCatalogEntry`/`RaceAttemptResult`
 *  rather than something this needs to reset itself. */
export interface StreetRacingStatus {
  lastAttempt: RaceAttemptResult | null;
  attempts: number;
  wins: number;
  losses: number;
  cashEarned: number;
  xpEarned: number;
}

/** One owned vehicle from `chop_shop_proto.php`'s `catalog` action — the
 *  Garage & Dealership overlay's own list (confirmed real, 2026-09-17
 *  archive: `GET /api/panel.php?type=chop_shop` titles itself "Garage &
 *  Dealership"). `isEquipped` is the one vehicle the game itself already
 *  refuses to strip or sell the body of — the live panel's own client JS
 *  disables both buttons whenever `equipped` is true, confirmed by reading
 *  its rendered `renderVehicle`/`bind()` — so the overlay mirrors that same
 *  exclusion rather than relying on the server to reject it. */
export interface GarageCar {
  id: number;
  carModelId: number;
  isEquipped: boolean;
  durability: number;
  name: string;
  category: string;
  vehicleClass: string;
  image: string;
  chopValue: number;
  baseSpeed: number;
  baseHandling: number;
  baseAccel: number;
  bonusStr: number;
  bonusDef: number;
  bonusAgl: number;
  bonusDex: number;
  partsFitted: number;
  modifiable: boolean;
  complete: boolean;
}

/** One purchasable model from the same `catalog` call's `dealer` array —
 *  `buyable: false` means the model has no native part set defined server-
 *  side yet (confirmed real: the live panel disables its own Buy button for
 *  exactly this case, labelled "No parts"), not merely unaffordable. */
export interface GarageDealerListing {
  id: number;
  name: string;
  category: string;
  vehicleClass: string;
  image: string;
  baseSpeed: number;
  baseHandling: number;
  baseAccel: number;
  bonusStr: number;
  bonusDef: number;
  bonusAgl: number;
  bonusDex: number;
  priceCash: number;
  pricePlatinum: number;
  modifiable: boolean;
  buyable: boolean;
  owned: boolean;
}

export interface GarageCatalog {
  cars: GarageCar[];
  dealer: GarageDealerListing[];
  cash: number;
  platinum: number;
}

/** The five fitted-component slots every modifiable vehicle has — confirmed
 *  real from both `chop_shop_proto.php`'s `inventory` action (which groups
 *  loose parts by exactly these keys) and the live panel's own client JS
 *  (`SLOT_META`). `aerodynamics` is the wire key for what the UI labels
 *  "Clutch" — kept as the raw key here since every API call and response
 *  uses it verbatim; display code maps it to the label separately. */
export type GarageSlotKey = 'engine' | 'transmission' | 'tires' | 'suspension' | 'aerodynamics';

/** One loose (uninstalled) part from `inventory`'s per-slot arrays — the
 *  same shape a fitted slot's `loadout` entry has, minus `refit_fee`/
 *  `is_native` (fields that only make sense once a part is actually
 *  installed somewhere) plus `fullPrice`/`quicksell` (only meaningful while
 *  it's sitting loose). `originModel` is `null` for a part that never came
 *  off a named vehicle body (unconfirmed whether this actually occurs in
 *  practice — every real capture so far had one — but the field is
 *  nullable in the response shape, so this doesn't assume it's always set). */
export interface GaragePartEntry {
  userPartId: number;
  name: string;
  topSpeed: number;
  accel: number;
  handling: number;
  installFee: number;
  fullPrice: number;
  quicksell: number;
  originModel: string | null;
  locked: boolean;
}

export type GaragePartsInventory = Record<GarageSlotKey, GaragePartEntry[]>;

/** Per-vehicle detail from `get_state` — fetched on demand (not part of the
 *  catalog call) since `bodyQuicksell` is the one real number the Bulk
 *  Delete tab needs before it can total up a confirm price, and there's no
 *  formula worth guessing it from (confirmed real: a 1993 Karnov Uno's
 *  `chop_value` of 1000 quicksold its body for $833, not a clean fraction of
 *  it — see docs/reverse-engineering-formulas conventions, this is exactly
 *  the "don't hand-wave, go get the real number" case). `migrated`/`missing`
 *  back the Fit Parts overlay: a chassis that predates the component system
 *  (`migrated: false`) needs a one-time free `migrate` call before any
 *  `install` will do anything, and `missing` is the exact list of empty
 *  slots — the catalog's own `partsFitted` count says *how many* are empty
 *  but not *which*, which auto-fit planning needs to know before it can
 *  pick compatible spare parts. */
export interface GarageCarState {
  carId: number;
  equipped: boolean;
  complete: boolean;
  partsFitted: number;
  bodyQuicksell: number;
  migrated: boolean;
  missing: GarageSlotKey[];
}

/** `complete` mirrors `get_state`'s own post-install value directly — lets
 *  the Fit Parts overlay know a just-fitted vehicle is now raceable without
 *  a second round trip. */
export interface GarageInstallResult {
  message: string;
  complete: boolean;
}

/** Installs the free native part set on a pre-component-system chassis —
 *  present in the live client JS (`write("migrate", ...)`) but never
 *  actually triggered in either captured archive, so its response shape
 *  beyond `{ok:true,message}` is unconfirmed. Fit Parts treats it as a
 *  zero-cost, all-five-slots-at-once step rather than guessing at anything
 *  more granular. */
export interface GarageMigrateResult {
  message: string;
}

export interface GarageBuyResult {
  message: string;
  userCarId: number;
}

/** `affected` is how many *other* vehicles got unequipped because a part
 *  native to the stripped one was fitted there — confirmed real from the
 *  live panel's own chop confirmation copy, which warns about exactly this
 *  before the call is made. */
export interface GarageStripResult {
  message: string;
  payout: number;
  partsRemoved: number;
  affected: number;
}

export interface GarageSellBodyResult {
  message: string;
  payout: number;
}

/** The highest tier this line has actually had claimed so far — `'unproven'`
 *  means none yet (confirmed real: the live achievements panel's own
 *  `eyebrow` label literally reads "Unproven" for that case, lowercase tier
 *  names — "silver", "gold" — once one has been claimed). Distinct from
 *  `AchievementLine.ready`, which is a *further* tier already earned but not
 *  yet claimed — the panel's own `eyebrow` renders "Ready" for that case,
 *  overriding whatever the last-claimed tier was. */
export type AchievementTierLabel = 'unproven' | 'bronze' | 'silver' | 'gold' | 'crown';

/** A tier crossed but not yet claimed — confirmed real (2026-09-17 archive):
 *  "First Chop"'s `eyebrow` read "Ready" while its `.av2-claim` button paid
 *  $1,000,000 + 25 Mafia Gold, a *different* (smaller) figure than the
 *  $10,000,000 + 100 Gold shown in that same line's own reward preview —
 *  that preview describes the tier *after* this one (see `AchievementLine`'s
 *  own doc), so the ready reward has to be read from the claim button's own
 *  text, never assumed to match the preview. */
export interface AchievementReadyClaim {
  lineId: string;
  /** Already formatted by the game itself ("$1,000,000 + 25 Mafia Gold") —
   *  kept as display text rather than parsed into cash/gold numbers since
   *  nothing here needs to compute with it, only show it. */
  rewardText: string;
}

/** The upcoming tier's requirement and payout — `null` only when every tier
 *  on this line is already claimed (confirmed real: Estate's "Breaking
 *  Ground" line, `eyebrow: "crown"`, next-text literally "All four counts
 *  proven." instead of the usual "requirement · N / M" shape, and no reward
 *  block at all — that specific case is `AchievementLine.allTiersComplete`,
 *  not this type). */
export interface AchievementNextTier {
  /** e.g. "Own 10 unique vehicles" — the game's own plain-English copy. */
  requirementText: string;
  current: number;
  target: number;
  rewardText: string;
}

export interface AchievementLine {
  name: string;
  description: string;
  /** Highest tier already claimed — see `AchievementTierLabel`'s own doc for
   *  why this is never simply "the ready tier" or "the next tier." */
  tier: AchievementTierLabel;
  ready: AchievementReadyClaim | null;
  next: AchievementNextTier | null;
  allTiersComplete: boolean;
}

/** The category-wide bonus for maxing every line in it — confirmed real
 *  only in its locked state so far (every capture so far showed
 *  `locked: true`); an unlocked/claimable Capstone's markup is unconfirmed,
 *  so nothing here assumes one beyond the fields already visible while
 *  locked. */
export interface AchievementCapstone {
  name: string;
  description: string;
  current: number;
  target: number;
  rewardCash: number;
  rewardGold: number;
  locked: boolean;
}

export interface AchievementCategory {
  name: string;
  lines: AchievementLine[];
  capstone: AchievementCapstone | null;
}

/** Response from a single-line `claim` action (as opposed to the
 *  account-wide `claim_all`) — only ever confirmed as `{ok:true,message}` in
 *  the live client JS (`Av2.claimLine`); no real capture of one firing
 *  exists in either archive, unlike `claim_all`'s own confirmed 22-reward
 *  capture, so no `cash`/`gold` fields are assumed here. */
export interface AchievementClaimResult {
  message: string;
}

// --- Arena ------------------------------------------------------------------

/** Where the current Arena page stands, as the background reminder last saw
 *  it (see background/features/arena/watcher.ts). */
export type ArenaPageState =
  /** The next page's timer has run out and it hasn't been opened yet. */
  | 'ready'
  /** A page is open with something left to do: live opponents, an
   *  engageable boss, or an unbanked pot. */
  | 'in-progress'
  /** Nothing open and the next page's timer is still running. */
  | 'waiting'
  /** Today's 6 pages are used. */
  | 'day-complete';

export interface ArenaWatchStatus {
  state: ArenaPageState | null;
  /** The next page's own unlock time from the page's countdown, when one
   *  is running. */
  nextUnlockAt: number | null;
  /** When the reminder will look again (the watcher's own alarm). */
  nextCheckAt: number | null;
  checkedAt: number;
}

/** The player's own side of an Arena fight for the current season — the
 *  numbers the fight advisor's kill-race score needs (see
 *  docs/arena-combat-mechanics.md). Locked for the whole season, so it only
 *  changes at season lock-in. */
export interface ArenaMyProfile {
  /** `preview`: estimated from `preview_loadout`'s locked stats at lock-in.
   *  `fights`: measured from the combat logs of this season's fights, which
   *  replaces the estimate from the first fight on. */
  source: 'preview' | 'fights';
  maxHp: number;
  /** The player's own mean `base_dmg` per fight: the median across this
   *  season's fights (it shifts a few % by opponent, and a running mean
   *  drifts high). */
  baseDamage: number;
  /** The player's own `reduction` (armour) as the opponent's hits see it:
   *  the median across this season's fights (it varies 673–777 by
   *  opponent). */
  reduction: number;
  /** Number of fights sampled this season (0 for `preview`). */
  fightCount: number;
  /** Per-fight values behind the medians, newest last, capped at
   *  `ARENA_PROFILE_MAX_SAMPLES`. Empty for `preview`. */
  baseSamples: number[];
  reductionSamples: number[];
  /** Locked stats from `preview_loadout`, when seen this season. */
  lockedStats: { strength: number; defence: number; agility: number; dexterity: number } | null;
  updatedAt: number;
}

export interface ArenaVerdictCount {
  fights: number;
  won: number;
}

export interface ArenaVerdictTally {
  beatable: ArenaVerdictCount;
  coinflip: ArenaVerdictCount;
  avoid: ArenaVerdictCount;
}

/** A verdict band with its own win chance (see shared/arenaCombat.ts
 *  `ARENA_BAND_PRIOR`). Regular coin-flips split by score (below / above
 *  1.0) and lean. */
export type ArenaBand =
  | 'regularBeatable'
  | 'regularAvoid'
  | 'regularLowLeanWin'
  | 'regularLowLeanLoss'
  | 'regularHighLeanWin'
  | 'regularHighLeanLoss'
  | 'bossBeatable'
  | 'bossCoinflip'
  | 'bossAvoid';

/** How the fight advisor's verdicts have actually turned out, recorded live
 *  from each captured `attack` response against the verdict that was on the
 *  card before the fight (see fightAdvisor.ts). Added to the archive baseline
 *  in shared/arenaCombat.ts for the all-time figures. */
export interface ArenaTrackRecord {
  /** Every fight judged live since recording started. */
  live: ArenaVerdictTally;
  /** The current season only, keyed by the locked max HP (a new loadout
   *  resets it). */
  season: { maxHp: number; tally: ArenaVerdictTally } | null;
  /** The latest result that went against its verdict: a Beatable loss or an
   *  Avoid win. */
  surprise: { name: string; kind: 'beatable' | 'avoid'; won: boolean; score: number; at: number } | null;
  startedAt: number;
  /** Every fight judged live since 2026-10-20, by the band its win chance came
   *  from; what moves each band off its archive record. Missing on records
   *  saved before then. */
  bands?: Partial<Record<ArenaBand, ArenaVerdictCount>>;
}

/** One owned property's vault as last seen (Properties panel) or as a
 *  collection left it. See shared/realEstateVaults.ts. */
export interface RealEstateVault {
  /** The game's property id (from its Collect button), or the name. */
  key: string;
  name: string;
  hourly: number;
  cap: number;
  /** What the vault held at `at`. */
  vault: number;
  at: number;
}

/** The vault reminder's record: every owned property, and whether this
 *  round (since the last collection seen) has already been notified. */
export interface RealEstateVaultState {
  vaults: RealEstateVault[];
  notifiedAt: number | null;
  /** Successful collections seen, newest last, the last
   *  `REAL_ESTATE_COLLECTION_HISTORY_DAYS` days: the Real Estate advisor
   *  measures what each property actually nets from these. Missing on a
   *  record from before it was kept; filled from the request archive then. */
  collections?: { at: number; key: string | null }[];
}

export interface RealEstateAutoConfig {
  enabled: boolean;
  /** Collect once this many hours have passed since the last collection,
   *  whoever made it. */
  intervalHours: number;
}

/** One auto-collect: what the game's Collect All paid and what the deposit
 *  after it banked. */
export interface RealEstateAutoRun {
  at: number;
  /** Collect All's `total`, the figure its own "Collected $X" message shows. */
  collected: number;
  /** Collect All's `devotion_skim`: the share that went to the family. */
  devotion: number;
  properties: number;
  /** "Deposited $X" from the deposit after it (all cash on hand, so it can
   *  include more than this collection), or `null` when it didn't bank. */
  banked: number | null;
  /** Hours since the previous collection when it ran. */
  afterHours: number;
}

export interface RealEstateAutoTally {
  runs: number;
  collected: number;
  banked: number;
}

export interface RealEstateAutoStatus {
  /** Newest first, capped at `REAL_ESTATE_AUTO_HISTORY_MAX`. */
  history: RealEstateAutoRun[];
  /** Game day (23:00 UTC reset) that `today` counts. */
  todayKey: string;
  today: RealEstateAutoTally;
  lifetime: RealEstateAutoTally;
  nextCheckAt: number | null;
  lastCheckAt: number | null;
  /** Last collection by anyone, as of the last check. */
  lastCollectionAt: number | null;
  note: string | null;
  /** Set while checks can't run (no game session, offline, jail): the vault
   *  reminder keeps notifying during it, since nothing is collecting. */
  blockedSince: number | null;
  /** The Collect All idempotency key of a request with no definitive answer
   *  (network error), reused on the retry the way the page does, so a
   *  collect that did land isn't paid twice. */
  pendingKey: string | null;
  pausedMessage: string | null;
  pausedAt: number | null;
}

/** Expected points of each fresh lineup (four regulars, none fought yet)
 *  the fight advisor has seen with the current loadout: what a Refresh
 *  re-roll is measured against. A new locked max HP starts it over. */
export interface ArenaLineupPoints {
  maxHp: number;
  /** Newest last, one per distinct lineup, capped at
   *  `ARENA_LINEUP_MAX_SAMPLES`. */
  lineups: { key: string; points: number; at: number }[];
}

/** Game tabs opened before an update, still running the previous version's
 *  content scripts until reloaded (background/features/gameTabs). */
export interface StaleGameTabs {
  version: string;
  previousVersion: string | null;
  tabIds: number[];
  reloading: boolean;
}

/** Gold Run settings, written by the in-page panel. Design:
 *  docs/gold-run-plan.md. */
export interface GoldRunConfig {
  /** Kill switch for run-to-cap. Off by default; by-hand fights don't need it. */
  automationEnabled: boolean;
  /** Recon `success_chance` a target must reach. */
  minChancePct: number;
  /** Below this share of max HP, no fight starts. */
  healFloorPct: number;
}

export interface GoldRunTarget {
  id: number;
  name: string;
  level: number;
  rating: number;
  online: boolean;
  /** Last recon's `success_chance`, if reconned. */
  chance: number | null;
  /** Why it won't be tried for now. Refresh clears it, then the rules that need
   *  no recon (above your level, remembered low odds) apply again. */
  skipped: string | null;
}

/** One fight, parsed from `POST /actions/attack.php`. `goldToday`/`goldCap`
 *  mean nothing on a loss: the game reports 0 and 200 then. */
export interface GoldRunFightResult {
  won: boolean;
  defender: string;
  defenderLevel: number;
  goldGained: number;
  goldToday: number;
  goldCap: number;
  xpGained: number;
  cashStolen: number;
  attackerLevel: number;
  stamina: number;
  maxStamina: number;
  /** `stats.vitality`: includes the half of the damage a win gives back. */
  hp: number;
  maxHp: number;
}

export interface GoldRunLogEntry {
  at: number;
  name: string;
  level: number;
  outcome: 'won' | 'lost' | 'skipped';
  chance: number | null;
  gold: number;
  detail: string;
}

export type GoldRunPauseKind = 'player' | 'stamina' | 'heal' | 'lost' | 'blocked' | 'no-targets' | 'rejections' | 'skips' | 'unexpected' | 'restart';

/** Last recon odds per target id, kept across days. */
export type GoldRunOdds = Record<number, { chance: number; at: number }>;

export interface GoldRunState {
  /** Game day (resets 23:00 UTC) the counters below belong to. */
  dayKey: string;
  goldToday: number;
  goldCap: number;
  fightsToday: number;
  goldEarnedToday: number;
  /** Fought today, hidden from the list and from the game's stale cards. */
  attackedIds: number[];
  run: 'idle' | 'running' | 'paused';
  pauseKind: GoldRunPauseKind | null;
  pausedAt: number | null;
  /** Latest thing to tell the player, in any mode. */
  notice: string | null;
  runFights: number;
  runGold: number;
  rejectStreak: number;
  /** Recons in a row that ended in a skip. */
  skipStreak: number;
  /** Own level, for skipping targets above it. Null until first read. */
  myLevel: number | null;
  /** A by-hand fight holds the Stamina reserve until this time. */
  reserveUntil: number;
  /** While true, the panel's action buttons wait. */
  busy: boolean;
  stamina: number | null;
  maxStamina: number | null;
  hp: number | null;
  maxHp: number | null;
  targets: GoldRunTarget[];
  targetsAt: number;
  /** The query the game itself last used for its target list, minus `_t`. */
  hubQuery: string | null;
  log: GoldRunLogEntry[];
}

// --- Buy Targets (background/features/buyTargets, docs/buy-targets-plan.md) ---

/** One item the player wants to buy: keep a buy order on top for it, never
 *  above `maxPrice`, until `wanted` units have arrived. */
export interface BuyTarget {
  itemId: number;
  name: string;
  /** For display only, as the market sent them. */
  image: string;
  icon: string;
  /** Total units to receive, counting everything already received. */
  wanted: number;
  /** Highest price per unit the order (or a listing buy) may pay. */
  maxPrice: number;
  /** While on top, drop to just above the next order only when that saves at
   *  least this share of the current price. 5 = 5%. */
  dropPct: number;
  /** False = paused: its order (if any) is left in the game untouched. */
  active: boolean;
  createdAt: number;
}

export interface BuyTargetsConfig {
  /** Master switch. Off by default. */
  enabled: boolean;
  /** Also buy listings at or below a target's max. Off by default. */
  listingBuyerEnabled: boolean;
  targets: BuyTarget[];
}

/** Where a target stands after its last check. */
export type BuyTargetPhase =
  | 'new' // not checked yet
  | 'on-top' // our order is the highest
  | 'priced-out' // the top order is above the max
  | 'no-bank' // not enough in the bank to place the order
  | 'below-floor' // the max is under half the 7-day price, the game won't take it
  | 'done' // wanted reached
  | 'paused'; // target paused by the player

export interface BuyTargetState {
  itemId: number;
  /** Units received toward the target (order fills + listing buys). */
  received: number;
  /** Money spent on those units. */
  spent: number;
  /** The order this feature placed and manages, or null. */
  orderId: number | null;
  orderPrice: number;
  orderQtyTotal: number;
  /** Units the order still wants, as of the last check. */
  orderRemaining: number;
  orderExp: number;
  phase: BuyTargetPhase;
  /** Highest order that isn't ours, at the last check (0 = none). */
  topOther: number;
  /** Cheapest listing at the last check (0 = none). */
  lowestListing: number;
  /** 7-day price (`item.median`) at the last check. */
  median: number;
  /** Our order's place in the order book, 1 = top (0 = not listed). */
  rank: number;
  lastCheckAt: number;
  /** Set once per priced-out stretch so the notification isn't repeated. */
  pricedOutNotified: boolean;
}

export interface BuyTargetsStatus {
  states: Record<string, BuyTargetState>;
  lastCycleAt: number | null;
  nextCheckAt: number | null;
  pausedMessage: string | null;
  pausedAt: number | null;
  /** Why the last check did nothing and will try again (travelling, in jail
   *  or hospital, no answer from the game); null when it ran normally.
   *  Absent in status saved before 0.70.1. */
  waitingFor?: string | null;
}

export type BuyTargetEventKind =
  | 'order-placed'
  | 'rebid-up'
  | 'rebid-down'
  | 'resized'
  | 'order-cancelled'
  | 'order-expired'
  | 'fill'
  | 'listing-buy'
  | 'target-reached'
  | 'priced-out'
  | 'note';

/** One line of the Buy Targets log (Dexie `buyTargetEvents`). */
export interface BuyTargetEvent {
  id?: number;
  at: number;
  itemId: number;
  itemName: string;
  kind: BuyTargetEventKind;
  qty: number;
  /** Price per unit (the new price for a re-bid). */
  price: number;
  /** Previous price for a re-bid. */
  fromPrice: number;
  /** Money moved: spent for a fill / listing buy. */
  total: number;
  /** 7-day price at the time, for "paid vs market". */
  median: number;
  note: string;
}

/** A listing seen at or below a target's max (Dexie `buyTargetListings`),
 *  recorded whether or not the listing buyer is on. */
export interface BuyTargetListingSighting {
  listingId: number;
  itemId: number;
  itemName: string;
  price: number;
  /** Largest quantity seen on it. */
  qty: number;
  firstSeenAt: number;
  lastSeenAt: number;
  /** Units this feature bought from it. */
  bought: number;
}
