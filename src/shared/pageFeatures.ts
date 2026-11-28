/**
 * Registry of every content-script feature that injects its own UI directly into
 * the live game page (as opposed to living only in the popup) — Fight Club's sort/
 * filter toolbar, Street Intel's best-value/best-odds highlights. Same self-
 * registering shape as notifications.ts: add an entry here and the Settings toggle
 * list picks it up automatically, nothing else to wire by hand.
 */
export const PAGE_FEATURE_DEFINITIONS = [
  {
    id: 'fightClubToolbar',
    label: 'Fight Club Toolbar',
    description: 'Adds a sort and max-rating filter toolbar to the Fight Club target list.',
  },
  {
    id: 'fightClubRecon',
    label: 'Fight Club Recon',
    description:
      'Surfaces the win-odds/threat/steal-estimate the game already computes for a target — automatically when you open their attack view, or on demand via a Recon button added to each target card.',
  },
  {
    id: 'goldRunPanel',
    label: 'Gold Run Panel',
    description:
      'A floating panel on the Fight Club page for reaching the daily gold cap: gold, Stamina and HP at a glance, the Stamina you still need, your district’s targets in one list, and a Fight button that checks the odds before attacking. Run to Cap, which fights for you, has its own switch in the panel and is off until you turn it on.',
    defaultOn: false,
  },
  {
    id: 'streetIntelHighlights',
    label: 'Street Intel Highlights',
    description: 'Highlights the best-value job, risky-but-lucrative jobs, and the best scout odds on the Street Intel page.',
  },
  {
    id: 'streetIntelExactOdds',
    label: 'Street Intel Exact Odds Before Scouting',
    description:
      'Needs Street Intel Highlights. In the "Choose your approach" dialog, every approach shows its exact odds before you scout — worked out from the game’s wiki, the card’s conditions and your own bonuses (it matched the game’s number on 99% of past scouts). Off: the estimates only appear after a scout this session, and guess an unscouted card’s base odds from its risk tier.',
    defaultOn: false,
  },
  {
    id: 'streetIntelComplicationHint',
    label: 'Street Intel Complication Hint',
    description:
      'When a complication comes up, marks the choice that has never won in that situation (FF AVOID) and the best one (FF PICK) right on the buttons, with each choice’s real win record from your history.',
  },
  {
    id: 'courierPanel',
    label: 'Pet Courier Panel',
    description: 'A floating panel on the Smuggling page with a Run button and last-run summary, so running couriers doesn’t need the popup open.',
  },
  {
    id: 'streetIntelStatusPanel',
    label: 'Street Intel Status Panel',
    description: 'A floating panel on the Street Intel page showing the Auto-Attempt toggle, today’s attempts and earnings, and the last result — no popup needed to check.',
  },
  {
    id: 'careerAutoPanel',
    label: 'Career Auto Panel',
    description:
      'A floating panel on the Careers page with everything the popup’s Career Auto tab has: the Auto-Run toggle, job picker, shift mode, next shift and today’s shifts. Each job card also gets an “Auto-run this job” button (with a confirm step) to pick it right where you see its perks.',
  },
  {
    id: 'crimesAutoPanel',
    label: 'Crimes Auto Panel',
    description:
      'A floating panel on Crime Alley with what the popup’s Crimes Auto tab has: the Auto-Run toggle, Check Now, next check, attempts, earnings, bails and bribes, and the last attempt.',
  },
  {
    id: 'realEstateAdvisor',
    label: 'Real Estate Advisor',
    description: 'Shows what each property actually earns you per day, flags any losing income to a vault too small for its revenue, and tells you the exact level (and cost) to fix it, on the Real Estate page.',
  },
  {
    id: 'menagerieAssistant',
    label: 'Menagerie Assistant',
    description: 'On the Menagerie Care tab, shows each pet’s banked stat points against what its next Smuggling capacity/speed milestone actually needs — no more switching between the two pages per pet to check.',
  },
  {
    id: 'streetRacingOverlay',
    label: 'Street Racing Overlay',
    description:
      'A floating panel on the Street Racing page listing every race with a Run button, so you can clear the day’s attempts without playing the timing mini-game — accuracy and race timing are sampled from this account’s own real results, not maxed out.',
  },
  {
    id: 'inventoryQuickSell',
    label: 'Inventory Quick-Sell Total',
    description:
      'On the Inventory page, adds up what every item currently shown would quick-sell for, following the tab, filter, rarity and search you have picked, and tags each item with its price. Prices fill in whenever you tap an item’s $ button, or all at once with Fetch prices, which taps $ for you on every unpriced item at a human pace (best rarity first, 10 at a time with breaks). Crime Req items are totalled on their own line.',
  },
  {
    id: 'inventoryAutoSell',
    label: 'Inventory Auto-Sell & Crime Locks',
    description:
      'On the Inventory page, flags Crime Req items you have no locked copy of (with a button to lock one of each), and quick-sells every item matching criteria you pick (rarity, slot, upgrade level, price cap, never-sell names) one after another, after a preview and confirm. Keeps one copy of every Crime Req item. Nothing runs until you press Confirm.',
  },
  {
    id: 'itemMarketBuyTargets',
    label: 'Item Market Buy Targets',
    description:
      'On a consumable’s Item Market page, a card to set how many you want and the most you’ll pay each, with the top buy order, 7-day price and cheapest listing; a Buy targets list on My Market. Buying itself is Buy Targets on the Dashboard, off until you turn it on.',
  },
  {
    id: 'stockMarketStatus',
    label: 'Stock Market Tracker',
    description:
      'Collects Stock Market price and rumor history in the background (for a future trading feature) and shows a status overlay confirming it on the Stock Market page. Turning this off stops the background collection immediately; the overlay itself clears on the next reload.',
  },
  {
    id: 'achievementChip',
    label: 'Achievement Tracker',
    description:
      'A small icon at the top-right of the page (on 28 pages so far) showing only the achievement lines relevant to that page — current tier, progress to the next one, and a Claim button the moment a line is ready. Click it to open.',
  },
  {
    id: 'forgeAdvisor',
    label: 'Forge Advisor',
    description:
      'On the Forge page, adds a line under each item: what landing its next rank really costs once failed attempts are counted (a failure takes the cash and keeps the item), the cash per stat point that rank adds, and the expected total to reach +8 and +10.',
  },
  {
    id: 'arenaOverlay',
    label: 'Arena Reminder Panel',
    description:
      'A floating panel on the Arena page with the page reminder’s toggle and status, and the season numbers the Fight Advisor is using for you (HP, damage, armour, and the STR limits they give).',
  },
  {
    id: 'arenaFightAdvisor',
    label: 'Arena Fight Advisor',
    description:
      'Badges every opponent and the boss on the Arena page Beatable, Coin-flip or Avoid with how often fights like it have been won, from the stats on their card, and numbers the attack order (riskiest first). A plan above the cards shows the pot you can expect to bank, the largest pot still worth risking on the boss, and whether a Refresh is worth it for this lineup.',
  },
  {
    id: 'arenaMasteryTag',
    label: 'Arena Needed for Mastery',
    description:
      'Needs the Arena Fight Advisor. When the page’s boss is one you still need to clear its family’s current Mastery tier, the advisor’s Boss line says so — e.g. “Needed for Mastery: 1 of 1 left for +1% DEF”. Mastery is read from the Ticket Exchange (open it once to start).',
  },
  {
    id: 'arenaGamePctGate',
    label: 'Arena Game % Safety Gate',
    description:
      'Needs the Arena Fight Advisor. Checks each regular opponent’s verdict against the game’s own % CHANCE: Beatable only when the game’s % reaches your cut-off (otherwise it shows Coin-flip), and Avoid below a second cut-off. Set the cut-offs, and see suggestions from your own fights, in Dashboard → Arena.',
    defaultOn: false,
  },
  {
    id: 'arenaShowGamePct',
    label: 'Arena Game % on Badges',
    description: 'Needs the Arena Fight Advisor. Adds the game’s own % CHANCE to each advisor badge (“game 15%”), so you can see at a glance when the two disagree.',
    defaultOn: false,
  },
  {
    id: 'arenaBankOrFight',
    label: 'Arena Bank-or-Fight Hint',
    description:
      'Needs the Arena Fight Advisor. While a pot is building, the advisor’s plan names any opponent not worth risking it on — when the win chance (the game’s %) is below pot ÷ (pot + bounty) — so you can bank first and fight them with nothing at risk.',
    defaultOn: false,
  },
  {
    id: 'arenaOpponentMemory',
    label: 'Arena Opponent Memory',
    description:
      'Needs the Arena Fight Advisor. Remembers every opponent you fight from now on (plus the ones still in the extension’s request archive, about the last 2 days): shows your record against them and how the last fight ended, and scores them with their real armour from that fight instead of the card’s DEF (gear adds armour the card doesn’t show). Older fights can be imported in Dashboard → Arena.',
    defaultOn: false,
  },
  {
    id: 'automationUpNextChip',
    label: 'Automation Up Next Chip',
    description:
      'A small button at the top-right of every game page showing when the next background automation check is due (gold while one is running). Tap it to see each automation in order, switch the Automation Queue on or off, or open the Dashboard.',
    defaultOn: false,
  },
  {
    id: 'garageBulkOps',
    label: 'Garage & Dealership Bulk Tools',
    description:
      'A floating panel on the Garage & Dealership page for buying vehicles in bulk (shows the total cost so you can withdraw it first), stripping parts from multiple vehicles at once, deleting multiple stripped bodies, and auto-fitting spare parts into one or many empty vehicles — all confirmed (with the exact cost) before running, and all showing live progress while they run. Vehicles you mark Do Not Touch (and your active vehicle, which the game itself protects) are greyed out and skipped for stripping/deleting.',
  },
] as const;

export type PageFeatureId = (typeof PAGE_FEATURE_DEFINITIONS)[number]['id'];

export type PageFeaturePreferences = Record<PageFeatureId, boolean>;

// Enabled by default (player request) — opt-out, not opt-in, same as notifications.
// The exception is a setting that changes how an existing feature behaves
// (`defaultOn: false`): that stays on today's behavior until switched on.
export const DEFAULT_PAGE_FEATURE_PREFERENCES: PageFeaturePreferences = Object.fromEntries(
  PAGE_FEATURE_DEFINITIONS.map((def) => [def.id, 'defaultOn' in def ? def.defaultOn : true]),
) as PageFeaturePreferences;
