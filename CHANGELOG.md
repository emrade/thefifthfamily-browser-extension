# Changelog

All notable changes to this extension, by version. Reconstructed from git
history (each entry's version is read directly from `package.json` at that
commit, not just from commit message wording, so it's accurate even for the
handful of releases that bumped the version inline with a feature/fix commit
rather than in a separate `chore: bump version` commit).

To keep this current: add a new `## [x.y.z] - YYYY-MM-DD` section at the top
whenever a version is bumped for release, listing what actually shipped.

## [0.70.3] - 2026-11-29

### Fixed
- **Pet couriers switched off every night.** A sleeping computer wakes for a
  few seconds about every 15 minutes, so a request started in one wake had no
  reply by the next; after 3 of those in a row, Background watch paused itself
  (25 to 29 Nov, each between 03:34 and 06:51 WAT). No reply now means "try
  again in a minute", the same rule Crimes and Career Auto use since 0.62.0.
  Each retry re-reads the smuggling page first, so a send or collect that did
  go through isn't repeated, and a timed-out collect still banks the cash on
  hand. A reply the extension doesn't recognise still pauses it.
- **Real Estate auto-collect switched off after one slow reply.** Only a
  dropped connection was treated as "try again"; a 30-second timeout paused it
  ("The operation timed out.", 24 Nov 06:37 WAT) and it stayed off for days,
  letting full vaults overflow (about $28M on 28 Nov alone). A timeout now
  retries shortly; a collect that went through without a reply is safe to
  retry, since its idempotency key is reused and the game pays once.

After updating, turn Background watch and Real Estate auto-collect back on:
both are still off from their last pause.

## [0.70.2] - 2026-11-29

### Changed
- **Buy Targets: clearer price ceiling.** The single price field looked like
  the price the order is placed at, so "Priced out" was confusing. It's now
  called "Most you'll pay each" (on the item card and the Dashboard), with a
  line explaining that the order sits at the top order + $1 and follows the
  market up to that, never higher. Once a target is saved, the card shows the
  order's live price, its place in the book (on top, or #2, #3...) and your
  ceiling side by side.

## [0.70.1] - 2026-11-29

### Fixed
- **Buy Targets stopped while you were travelling.** The market refuses orders
  mid-trip ("You can't use the market while travelling!"), and that wording
  wasn't recognised, so the first check stopped the whole feature and it stayed
  off after you landed. Each check now reads whether you're travelling, in jail
  or in hospital first and sends the market nothing until you're back; the next
  check is timed for your landing (or within 5 minutes). Targets set mid-trip
  are handled on the first check after. If the market refuses for that reason
  anyway, it's a wait, not a stop. The Dashboard and the item card say why it's
  waiting.
- **Set target needed two clicks.** Clicking the button straight after typing
  in a field redrew the card between press and release, so the browser dropped
  the click and the card went back to its intro text. The card now waits for
  the click to finish before redrawing, so one click saves.

## [0.70.0] - 2026-11-28

### Added
- **Buy Targets (Item Market).** Set how many of a consumable you want and the
  most you'll pay each, and the extension keeps one buy order for it at the top
  of the order book until you have them. Every 5 minutes it raises your order to
  $1 above the top order when you're outbid (never above your max), lowers it
  when the orders above you clear and that saves at least 5% (adjustable per
  item), re-places it when it expires after 7 days, and stops at your quantity.
  Orders are paid from the bank, and the game's own rules apply: no order under
  half the 7-day price. Most cheap trades in an item's recent sales are sellers
  filling buy orders (they pay no tax that way), which is why it works through
  orders rather than waiting for cheap listings.
  - Set targets on a consumable's market page (a card under Buy / Sell) and
    see them all on the My Market tab.
  - Dashboard → Automations → Buy Targets: the switches, every target with its
    order, units and spend over a chosen period, average paid against the 7-day
    price, money held in orders, cheap listings seen, and the full log.
  - Optional listing buyer (its own switch): buys listings at or below your max,
    withdrawing exactly the cost just before and putting it back if the buy
    fails. Cheap listings are recorded either way.
  - **Off by default** (both switches). Pausing a target or switching off leaves
    its order in the game as it is; removing a target cancels its order.
  - Stops itself and tells you why on anything unexpected: an unrecognised
    page or reply, an order changed or cancelled outside it, or "Not enough
    cash" twice on one listing (it tops up and retries once first, like Pet
    Couriers and Crimes Auto). Notifications when it stops, when a target is
    reached, and when the top order goes above your max.

### Changed
- Features that put cash on hand to spend it now take turns: Pet Couriers and
  the listing buyer can't spend or bank each other's withdrawals. A courier run
  may wait a moment for a listing buy to finish; nothing it sends has changed.

## [0.69.2] - 2026-11-21

### Fixed
- Street Intel pre-scout odds (Go blind, Smart exact odds, the in-game odds
  display) now keep your bonuses current from the Street Intel page itself:
  rank, prestige, recon and each card type's mastery. They used to update
  only from scouts, so with Go blind (no scouts) they stayed at 1 November's
  values while recon and mastery grew, and odds read 2 to 5 points low on
  most cards. Collection still comes from scouts.

### Changed
- Internal: the odds formula and the complication rule live in their own
  files, shared with the family companion tool. No change in behaviour.

## [0.69.1] - 2026-11-16

### Fixed
- **The Real Estate Advisor shows again when you come back to the page.** If
  you left Real Estate and returned (or the game redrew the page) within the
  same hour and without a new vault collection, the per-property ribbons and
  the "FF plan" on properties you don't own yet didn't appear. The advisor
  skipped redrawing because the game's numbers hadn't changed, without noticing
  the cards were new and had none of its boxes on them. It now redraws whenever
  they're missing. The bug dated from the advisor's first version.

### Changed
- **The HTTP archive no longer keeps the casino games' sound files** (.wav and
  other audio, about 1.5 MB per casino session, no game data). Rows already
  recorded are removed by the archive's regular cleanup. Other game assets,
  such as Roulette's bet table, are still kept.

## [0.69.0] - 2026-11-15

### Added
- **The HTTP archive now records the casino games.** Blackjack, Baccarat,
  Roulette, Mines and Plinko run inside embedded frames, and none of their
  requests were recorded before, so the archive only held Keno rounds. The
  request recorder now runs inside the game's frames too, and what it captures
  there goes to the archive only: no in-page feature or automation sees frame
  traffic, so nothing else behaves differently. This is the data needed to
  measure the casino payout bonus per game. The page a frame first loads (where
  a game may keep its payout table) is still not recorded.

## [0.68.1] - 2026-11-15

### Fixed
- **Career Auto's free energy refill no longer throws away energy.** The refill
  fills energy to max, so anything on hand when it goes in is lost. It was used
  after any shift that left less than one shift's cost, which is rarely 0: on
  15 Nov it went in with 27 of 37 on hand. Now, if a shift leaves more than
  about 0, it waits for regen to reach the next shift, runs it, then refills.
  Close to the 23:00 UTC reset, when that shift couldn't happen in time, it
  refills straight away so the day's refill isn't lost. Simulated with the real
  code over 400 random 3-day runs: energy lost per refill fell from ~6 on
  average (up to 36) to ~0.4, with no refill left unused at a reset.
- **Energy items no longer stall after you use the refill by hand.** With both
  switches on, items wait while the refill is unused. Career Auto remembered
  "unused" for the whole day, so items could stay held back for about 2 hours.
  It now re-checks after every shift.

## [0.68.0] - 2026-11-13

### Added
- **Street Intel Analytics now counts drops.** Both suggestions (minimum card value
  and extreme card minimum) come in two versions: counting cash only, and counting
  cash + the drops' estimated sale value. When they agree you see one answer; when
  they don't, each has its own line, numbers and Apply button, so you choose. Drops
  are worth 2–3× the cash per Stamina but only pay once sold. On 12 Nov, from $800k,
  cash only said raise to $1M, while cash + drops said keep $800k. The medium $881k/
  $888k card drops gold on about 12% of tries ($325k per Stamina with cash), and $1M
  would have skipped it. The drops version needs 100 attempts per side, not 30,
  because one gold drop can otherwise pass for a real difference. Results by card
  adds a Drops/S column, and Today vs average adds cash + drops per Stamina. See
  `docs/street-intel-drops-by-card.md`.

## [0.67.0] - 2026-11-11

### Added
- **Crimes Auto panel on Crime Alley.** A floating panel, like Career Auto's on the
  Careers page, with the Auto-Run switch, Check Now, the "stopped" and "nothing left in
  this district" notes, next check, attempts, successes, busts, cash, XP, bails, bribes
  and the last attempt. You can switch it off under Settings → Crimes.
- **"Dashboard ↗" in the in-page panels** that have their own Dashboard page: Career
  Auto, Crimes Auto, Street Intel, Pet Couriers, Real Estate Auto-Collect, Arena and
  Fight Club Recon. It switches to a Dashboard tab that's already open instead of
  opening another.

### Fixed
- **Career Auto no longer loses energy when both energy switches are on.** An energy
  item used to fill the gap straight away, so the shift left energy over, and the free
  refill straight after overwrote it. On 11 Nov an Adrenaline Shot at 10/29 energy left
  6, which the refill then wiped. Now, while today's refill is unused, items wait too:
  regen reaches the shift, the shift leaves about 0, and then the refill goes in. Once
  the refill is used, items cover a shortfall with the mix that leaves the least over
  (2 Energy Drinks for a gap of 19, not an Adrenaline Shot). If no mix of your items
  covers the shift, it waits for regen instead of using items.

## [0.66.0] - 2026-11-11

### Added
- **Automation Queue quiet hours** (Dashboard → Automations, off by default). Between
  two times you choose (default 2:00 AM to 10:00 AM, this computer's time), the queue
  steps aside and automations run side by side, as they did before the queue. Overnight
  the computer wakes for only a few seconds at a time, and the queue's 3–8 s gap let
  just one automation through per wake. Over 8 nights with the queue, about half as
  many automation actions ran between 01:00 and 08:00 UTC as on the 9 nights before it.
- **Catch up after sleep** (Dashboard → Automations, off by default). Firefox's
  timers pause while the computer sleeps, so checks ran late after a sleep. For
  example, a stock check due at 11:18 ran at 11:33 your time. With this on, any check
  more than a minute overdue runs within about a minute of the computer waking.
  Automations you've switched off are left alone.

### Changed
- A check more than a minute late now shows "Overdue by …" with the time it was due,
  instead of "due now", on the Automations page and the in-game "Up next" chip.
- The popup's Settings and the "Up next" chip now change only the queue's on/off, so
  they keep your quiet hours.

## [0.65.1] - 2026-11-11

### Fixed
- **Career Auto's free daily refill no longer wastes energy.** It used to be used as
  soon as a shift was short of energy, so with 28 energy for a 29-energy shift the 28
  was lost. Now Career Auto waits for regen and uses the refill straight after the
  shift, when your energy is at its lowest (usually 0). Only if regen won't reach the
  next shift before the daily reset (23:00 UTC) is it used early, so it doesn't
  expire. Energy items work as before.

## [0.65.0] - 2026-11-11

### Added
- **Career Auto → Advisor tab.** Dashboard → Career Auto now has two tabs: Auto-Run
  (as before) and Advisor, read from your Careers page:
  - **Perk finder**: pick perks (e.g. Crime Success) and see every job that gives them,
    with the rank it comes at, your progress, shifts and energy still needed, time on
    energy regen and the fastest time, and the other perks you'd get on the way. Sort
    any column, hide earned perks or jobs above your level, filter by family; add a
    goal or switch Career Auto to the job (asks first).
  - **Perk totals**: per perk, what your careers give now, what's reachable at your
    level, the total across all jobs, and the cap on all sources combined (from the
    game's wiki: e.g. Property Income 75%, Passive Income 90%, Crime Success 150).
  - **Goals**: an ordered list of "job → rank". With **Goal mode** on (off by default)
    Career Auto works the first unfinished goal with normal shifts, moves on when the
    perk is earned, and notifies you. Goals above your level wait (told once). When
    the list is done it keeps running the last job and reminds you every 4 hours until
    you add a goal, pick a job or press Keep running.
  - Ranks unlock at 1, 10, 35, 85 and 185 total shifts (checked on every shift in the
    request history).
- **Career Auto energy top-ups** (each off by default): when a shift is ready but
  energy is short, use **energy items** (Energy Drinks, Boosters, Adrenaline Shots:
  just enough for that shift, smallest first, never past max energy, keeping 50 Energy
  Drinks by default) and/or the **free daily energy refill**. Works for any job Career
  Auto runs; tops up to the Overtime cost in Overtime mode. Today's use is shown on
  the Auto-Run tab.
- Two notifications under Settings → Crime & Jobs: Career Goal Reached and Career
  Goals All Done.

### Fixed
- **Crimes Auto no longer switches itself off when you travel.** The Crime Alley page
  shows the district you're standing in, so visiting a district you'd already finished
  read as "district mastered" and turned Auto-Run off for good (it happened on
  2026-11-10 and wasted ~10 hours of Nerve). It now waits, checking every 5 minutes,
  and carries on by itself once unfinished crimes show up again; the notification
  fires once per stay.

## [0.64.1] - 2026-11-09

### Changed
- **Dashboard → Stats is now Combat Stats**, named for what it shows (your four combat
  stats, where they come from and how to raise them). Its address is now
  `#/combat-stats`, leaving "stats" free for a general stats page later; the Menagerie
  Assistant's planner link points to the new address. An old `#/stats` bookmark opens
  the Overview, and the page forgets its last-opened tab and sort once.

## [0.64.0] - 2026-11-09

### Added
- **Stats → Advisor → Pet: real pet stats.** The game only shows a pet's stats while
  it's the active one, so the extension now remembers each pet's real stats (training
  and growth included) whenever it reads your Menagerie Care tab, and the advisor uses
  them instead of the wiki's base stats. Each pet row says which it shows.
- **Read all pets' stats.** One button sets each pet active for a few seconds (a random
  4-7 s apart), reads its real stats, and puts your active pet back, also after Stop or
  an error. Spends nothing.
- **Pet points planner.** Choose per pet how to spend its stat points (best combat stat,
  even split, or one stat), set several at once, see each pet's next courier milestone
  and what the spend adds in combat, then confirm. Every point counts toward courier
  milestones whatever the stat. Spends at most 6 points per request, like your own
  clicks, and never more than a pet has.
- **"Plan point spending for all pets"** on the in-game Menagerie Assistant panel opens
  the planner on the Dashboard.

### Changed
- Pet Couriers skip their turn while the Stats page is switching pets (the active pet
  can't do courier runs), and a pet run won't start during a courier run.

## [0.63.0] - 2026-11-09

### Added
- **Dashboard → Stats.** Where each of your four combat stats comes from, read from
  the game's own pages: the Gym's totals, your trained stats, every equipped item (forge
  levels included), your car, your active pet, V2 Vigilantes, and what your percentage
  bonuses add on top. Each stat card shows what it buys right now (block, dodge or crit
  chance, and how many points to the next %), the Arena's locked value for the season,
  and a bar with its parts written out. The percentage bonuses are listed by origin
  (Bloodline, Career, Academy, Family, Vault, Estate) from the Arena's season lock-in.
  A Refresh button reads the Gym, Inventory, Menagerie, Chop Shop, Academy, Bloodline
  and Careers pages once; the page also updates whenever you open them in the game.
- **Stats → Advisor**, in three tabs, each opening with a one-line verdict:
  - **Car:** every car you own or can buy, ranked by what it would add after your
    bonuses, with racing stats beside each and a warning on cars missing parts.
  - **Pet:** your pets ranked against the active one (base stats from the game's
    wiki), pets you could buy, and where to put the active pet's spare stat points.
  - **Bonuses:** the next Academy course in each combat lane (cost and time), Bloodline
    tiers you can take or that unlock with your level, and Career rank rewards, sortable
    by fewest shifts or biggest gain.
  Gains are estimates; fight-only bonuses (damage, block, crit damage) are marked as
  such.

## [0.62.0] - 2026-11-09

### Added
- **Stop history.** Every time an automation switches itself off (Crimes, Career,
  Street Intel, Pet Couriers, Real Estate Auto-Collect, the Stock Market tracker, Gold
  Run), the time, automation and reason are kept in a lasting log. Previously the reason
  was erased the moment you switched the feature back on, so a stop found in the morning
  couldn't be explained. Shown on Dashboard → Automations ("Stopped by itself"), and
  saved in every HTTP Archive download (header field `stopLog`, kept through
  `scripts/merge-archives.py`).

### Fixed
- **Crimes Auto and Career Auto no longer switch off when a request gets no answer.**
  A lost connection or a 30-second timeout, typically the closed laptop going back to
  sleep mid-request, now means "try again later" (Crimes in a minute, Career on its
  usual 2-minute check). On 2026-11-09 a crime commit that never reached the game
  switched Crimes Auto off for the rest of the night while Nerve filled to the top.
  A reply the extension doesn't recognise still switches the feature off as before.
- Crimes Auto and Career Auto could also go quietly idle (still showing on, nothing
  scheduled) when reading your status got no answer. They now try again.

## [0.61.0] - 2026-11-09

### Changed
- **The suggested minimum card value now checks whether a higher minimum earns
  more.** Before, it took the highest $50k step at which enough cards still
  came along to use your Stamina, assuming higher always pays. On Nov 8 that
  said $850k from $800k, which only cut a $849,850 card paying the same per
  Stamina as the cards just above it ($56.6k against $56.0k). Now it raises
  only when the cards it would cut paid clearly less per Stamina over the last
  30 days than the cards their Stamina would go to: at least 10% less, beyond
  what chance explains, with 30+ attempts each. Otherwise it says **keep**,
  and it still suggests **lowering** when too few cards come along at your
  minimum. Suggested amounts sit between card values seen on the board in the
  last week, and the Analytics tab explains each result with the numbers
  behind it. Checked by replaying the archive through the real code at past
  dates (`verification/street-intel/verify_min_card_suggestion.py`): from
  $800k it says keep on every date checked (Oct 22 – Nov 8); from $500k or
  none it raises to $700k (Oct 22) or about $850k (Nov).
- **Go blind is a regular scouting mode now, not a test.** Nov 1-8, 468 blind
  attempts made $92.8k per Stamina against $82.4k for scouted cards of the
  same size in late October, with no drop in wins. The "Go blind test"
  section is gone from the popup and the in-page panel, and the mode is
  labeled "Go blind". It no longer keeps its blind-vs-scouted counts.

## [0.60.2] - 2026-11-07

### Fixed
- **Gold Run no longer lists the same players several times.** When the last page
  of a district's target list held exactly 20 players, the panel kept asking for
  pages past the end, up to its limit of 5. The game answers those with the last
  page again, so a list of 20 became 100 rows and the counts were inflated ("35 to
  try, of 95" was really 7 of 19). Those extra requests are something the real
  game client never sent on Nov 1-6, and they're gone: the panel now stops at the
  game's own "Page N / M" label. Each player is also kept only once, as the list
  can shift during a read and put someone on two pages. Fights and gold were not
  affected. Replayed against 323 archived list responses, with no players lost.
  Not yet run on the live game. A list saved by 0.60.1 keeps its duplicates until
  you press Refresh, start a run or the game day resets.

## [0.60.1] - 2026-11-05

### Fixed
- **Run to Cap no longer scans target after target.** Its first live run reached
  the cap, but sent 22 recons for 5 fights, including 13 skips in a row, where
  playing by hand skipped 2 in 138. That looks like a script. Targets above your
  level are now skipped without a recon (nobody at 140+ reached 60% with the
  player at 137-138). Each target's odds are remembered for 7 days, and anyone
  more than 5 points under your minimum isn't checked again. Eight skips in a row
  pause the run. Replaying that run's real list gives 12 recons for the same 5
  fights, and 9 on a repeat visit. Not yet run on the live game.
- **Run to Cap waits 2-4 s after loading the list before its first recon,** like
  normal play. It had gone 0.2 s after.

### Changed
- **The HTTP Archive page leads with the export you use.** Download New Since
  Last Export is now the main button, followed by Full Archive and Shape Digest.
  The list of over 100 endpoints sits in a closed Export Specific Endpoints
  section, with a search box and a shorter scrolling list.

## [0.60.0] - 2026-11-05

### Added
- **Gold Run panel on the Fight Club page.** Off until you turn on Gold Run
  Panel in Settings. Shows today's gold against the 350 cap, Stamina and HP,
  how much Stamina the rest of the day's gold needs and how much to top up,
  and your district's targets in one list. A Fight button checks the game's
  odds first and only attacks at your minimum (60% by default, adjustable):
  all 14 losses in 1,425 past fights came at 55% or lower.
- **Run to Cap.** Has its own switch in the panel, off by default. Fights one
  target at a time at about the pace of playing by hand and stops at the gold
  cap. It never uses items or travels: it pauses and tells you when it needs
  Stamina, healing (below 50% HP by default) or a new district, after a lost
  fight, or on anything it doesn't recognise. A paused run ends after 30
  minutes, and a run still going at the daily reset ends too. Street Intel
  Auto leaves Stamina alone during a run. Tested against archived responses,
  not yet on the live game; see `docs/gold-run-plan.md`.
- **Gold Run Paused or Finished notification.**

### Changed
- **The Settings page is split into tabs, with search.** All 44 settings now
  sit under Combat, Crime & Jobs, Money & Items and General, with notifications
  next to the feature they belong to. Search covers every tab. Long descriptions
  show one line with a More link. Your saved settings and what they do haven't
  changed.

## [0.59.1] - 2026-11-03

### Fixed
- **Safety Gate suggestions no longer offer an Apply that changes
  nothing.** With no fights quoted between 85% and 91%, it suggested
  "Beatable from 92%" over a setting of 90%, though both count exactly the
  same 79 fights. When your setting counts the same fights as the
  suggestion, the card now says "Your Beatable from 90% fits your fights …
  Nothing to change", with a note on the untested range. Apply only appears
  when it would change which fights are counted, e.g. a cut-off low enough
  to take in a loss, or so high it leaves out fights you won. The same goes
  for Avoid.

## [0.59.0] - 2026-11-03

### Added
- **Dashboard → Arena now opens with an "Arena settings" card** holding
  every Arena switch: the seven Arena page features (Reminder Panel, Fight
  Advisor, Needed for Mastery, Game % Safety Gate, Game % on Badges,
  Bank-or-Fight Hint, Opponent Memory) and the Arena Page Reminder
  notification. They stay in Settings too. Both show the same stored values
  and update each other live, so a toggle on one page no longer saves an
  out-of-date copy over a change made on the other.

### Fixed
- **Safety Gate suggestions only suggest percentages you've actually
  fought at.** With no fights quoted at 85–89%, it suggested "Beatable from
  85%" from the same 79 fights that back 90%, labelling an untested range
  Beatable. It now suggests the lowest % you've actually won at (90%), and
  Avoid just above the highest % it covers. When no fights fall in between,
  the card says so ("No fights quoted between 85% and 89% yet") instead of
  guessing.

## [0.58.0] - 2026-11-03

### Added
- **HTTP Archive export reminder.** The archive holds only ~1.4–2 days
  (it's capped at ~100 MB), and two gaps in the long-run history came from
  exports made too late.
  - It watches how much of that cap is taken by rows not exported yet,
    rather than counting time since the last export.
  - A notification fires once at half full ("soon"), once at 80% ("now",
    with the hours left at your current pace), and once if rows were already
    lost unexported. Clicking it opens Dashboard → HTTP Archive.
  - A banner shows the same on the popup, Dashboard → Overview and the HTTP
    Archive section.
  - Downloading either export starts it afresh. On by default in Settings →
    Notifications ("HTTP Archive Export Reminder").

### Changed
- **The HTTP Archive now drops the automations' re-reads of the Smuggling,
  Crimes and Careers pages that differ only in numbers.** These pages were
  ~60% of the history: huge pages re-read every few seconds, mostly changing
  only timers, counters and cash.
  - A background read is skipped when it matches the newest stored copy of
    that page once numbers are ignored, and that copy is under 1 minute old
    (Smuggling) or 1 hour old (Crimes, Careers).
  - Any change beyond numbers is always kept. So is every page you load
    yourself, and every action (yours or an automation's) with its result.
  - The Crimes page's embedded crime-button script is decoded before
    comparing: it re-encodes entirely when one number inside it changes.
  - The archive's ~100 MB now covers more time.
- `scripts/merge-archives.py --thin-near-repeats` applies the same rule to
  the history on disk, and checks that every dropped copy has a stored
  numbers-only twin. Applied on 2026-11-03: 2.85 GB to 2.14 GB, with crime
  names, the district timeline and the hourly Smuggling state (destination,
  launch blockers, pet statuses) verified identical. `/merge-archives` now
  always passes it.

## [0.57.1] - 2026-11-03

### Fixed
- **Arena Opponent Memory's record line no longer mixes seasons.** It read
  e.g. "2–4 vs them" across all seasons, though earlier seasons were fought
  with different stats on both sides. It now reads "0–3 this season (2–4
  all-time)", or "Not fought this season (… all-time)", and labels a last
  fight from an earlier season.
  - Seasons come from the game's own season list on the Arena page ("Season
    27 · Oct 21 – Oct 27"), read whenever the page is open and from imported
    exports.
  - Not from your HP, which only changes when your stats do.
  - Not from a fixed 7-day step either: the game's schedule isn't regular
    (there's no Season 20). Until the page is seen after a new season, it
    steps forward a week at a time.
  - Dashboard → Arena's opponent list uses the same wording.

### Docs
- `CLAUDE.md`: a "Before calling anything done" checklist, and a new
  `pre-ship-check` skill that the release process now runs before every
  version bump.

## [0.57.0] - 2026-11-03

### Added
- Four Arena settings (Settings → In-Game Page Features, **all off by
  default**; with all four off the Fight Advisor is unchanged). They follow
  a review of the fights since the game's Oct 30 patch, re-checked by two
  independent analyses: the game's own % CHANCE has become the most reliable
  predictor, and the advisor's three "Beatable" losses (all NehNehPok) came
  from armour and damage the card doesn't show.
  - **Arena Game % Safety Gate:** a regular opponent is Beatable only when
    the game's % reaches your cut-off (otherwise Coin-flip), and Avoid
    below a second cut-off. The badge shows the game's % whenever the gate
    changes a verdict.
  - **Arena Game % on Badges:** "game N%" on every advisor badge.
  - **Arena Bank-or-Fight Hint:** while a pot is building, a "Bank first"
    line names any opponent whose win chance is below
    pot ÷ (pot + bounty).
  - **Arena Opponent Memory:** your record against each opponent you've
    fought and how the last fight ended, e.g. "2–4 vs them · they finished
    on 148 HP". Rematches are scored with the opponent's real armour from
    that fight instead of card DEF; NehNehPok goes from Beatable 1.38 to
    Coin-flip 0.99.
- Dashboard → Arena:
  - The Safety Gate's cut-offs (default 90% / 60%) and a "count fights since"
    date.
  - Suggestions from your own fights, applied only with a click, and a
    warning on any loss above the Beatable cut-off.
  - The opponents you've lost to most.
  - **Import fight history** from your HTTP-archive exports, raw or merged,
    overlapping or not; nothing counts twice. The extension's own request
    archive only holds about 2 days, so these Arena records have their own
    storage.
  - Every fight is now recorded with the game's % seen before it.

### Changed
- The popup's feature list is now one **Open Dashboard** button plus a
  compact status line per automation. Each line opens that automation on the
  Dashboard.

### Docs
- `docs/automation-queue.md`: moved out of `docs/proposals/` now that it has
  shipped.
- `docs/arena-combat-mechanics.md`: the 2026-11-03 findings and corrections.
  - Every hit is cut ~5%.
  - The roll order and first-strike rules are re-confirmed.
  - A whole-fight simulation reproduces the game's %.
  - `armory_mult` doesn't add damage.
- `docs/proposals/arena-advisor-post-patch-review.md` and
  `docs/agent-briefs/`: the post-patch review, two independent reviews
  (review 1 reconstructed after it was overwritten), and how all three
  compare.

## [0.56.0] - 2026-11-03

### Changed
- The Dashboard is now the extension's main page: a full page in its own
  tab, with a menu down the side.
  - Sections: Overview (live stats, "a feature has stopped working" alerts,
    Reload game tabs), Automations (the queue view, with Street Intel Auto,
    Pet Couriers, Career Auto, Crimes Auto and Real Estate Auto-Collect
    under it), Fight Club, HTTP Archive and Settings.
  - The feature and settings screens are the popup's own, unchanged in names,
    wording and behaviour, with more room and 20% larger text.
  - Each section has its own address (e.g. `#/settings`), so a reload keeps
    your place. Opening the Dashboard again switches to the open tab, at the
    section asked for.
  - Renamed from "Automation Dashboard" to "Dashboard": it's meant to hold
    more than automations.
- The popup is now a launcher, because it closed on a stray click while
  settings were being edited.
  - It keeps live stats, health alerts and each feature's status.
  - Every row opens that section of the Dashboard. Nothing is edited in the
    popup any more.
- The "Up next" chip's button opens the Dashboard's Automations section.

### Removed
- Firefox's sidebar for the extension (it showed the popup and shrank the
  game page), along with the `sidePanel` permission.

## [0.55.0] - 2026-11-03

### Added
- Automation Queue (Settings → Background Automations, **off by default**):
  background automations take turns instead of acting at the same moment,
  which a single player in one tab can't do. Each runs its whole cycle,
  then a different one waits a random 3–8 s, as if switching pages.
  - Order: strict arrival order, no priorities.
  - Garage, Inventory and achievement-claim jobs keep their turn between
    steps, and other automations wait until 15 s after the last one.
  - A scheduled stock price check skips while the queue is busy. Run Now /
    Check Now / Sync Now buttons wait their turn.
  - Safety limits: a run holding the queue over 15 min is treated as
    finished, and one that has waited 15 min goes ahead.
  - Off = every automation runs exactly as before. The switch takes effect
    on the next check, with no reload.
  - Measured first across every archive: after attributing bank calls to
    the feature that sent them, about 25 automation runs a day overlapped
    (Pet Courier + Street Intel the most).
- Automation Dashboard: a full page in its own tab, opened from the popup's
  Home or the chip.
  - Shows the queue switch; what's running, waiting and coming up (each
    automation's next check, with a countdown); today's queue stats; and the
    last 60 turns.
  - Opening it again switches to the open tab, without needing a new
    browser permission.
- Automation Up Next Chip (page setting, off by default): a small button at
  the top-right of every game page showing when the next automation check
  is due (gold while one is running). Tap it for the full list, the queue
  switch and a link to the dashboard.
- Settings: changing an in-game page setting now shows a "Page settings
  changed" banner with a **Reload now** button, since those settings take
  effect on reload.

### Removed
- Fury Catcher (the Halloween boss auto-catcher), with its popup screen,
  game-page panel, page setting and notification setting. Its saved
  settings and timer are cleared on the next start.

### Docs
- `docs/proposals/`: new home for designs and investigations awaiting a
  decision.
  - `automation-clash-queue.md`: the overlap measurements and the queue's
    design.
  - `page-features-live-toggle.md`: turning page settings on and off
    without a reload. Shelved in favour of the reload banner.
  - `arena-advisor-post-patch-review.md`: Arena advisor vs the game's own %
    after the Oct 30 patch; on hold for more fights.

## [0.54.0] - 2026-11-01

### Added
- Forge Advisor (page setting, on by default): a line under each item on
  the Forge page with what the card leaves out — the cash to actually land
  its next rank once failed attempts are counted (a failure takes the cash
  and keeps the item; the line shows the average tries), the cash per stat
  point that rank adds, and the expected total to reach +8 and +10. The
  next rank's cost, chance and stat gains come from the card, every rank's
  odds from the page's own Tempering Odds table. Costs for +7 and up are
  the game wiki's (10/15/20/30× the rank-1 cost) and marked as such — no
  capture has priced those ranks yet, and the wiki's +9/+10 odds (15%, 10%)
  are wrong against the game's page (12%, 5%). +9 → +10 alone averages
  ~600× the rank-1 cost, about twice everything from +0 to +9.

### Fixed
- Street Intel panel: the redesign had renamed settings that already
  existed. Back to their original names, the same as the popup: Odds source
  (Revealed only (safe, default) / Computed (includes hidden approaches),
  with the popup's explanation), Smart complication choices, Minimum
  scouted success %, Run Now, Minimum card value ($), Extreme minimum ($).

### Docs
- `docs/forge-mechanics.md`: full odds from the game's page, the wiki's
  costs for +7–+10, expected cost to +10, and the Forge Advisor.
- `docs/street-intel-estimate-calculation.md`: what a card's conditions are
  worth (~$30k/day in the October replay) and the complication-risk hint
  ("Higher" cards get ~50% more complications but cost about the same —
  $0.5M apart over ~2½ months), so neither is acted on.

## [0.53.0] - 2026-11-01

### Added
- Street Intel: a card's exact odds before scouting. The game's wiki lists
  all 240 tip-offs, and its base success equalled the scouted value on
  every one of 9,341 scouted cards; each card's conditions are on the board
  as a sentence ("Extra guards spotted nearby."), and each of the 39
  sentences always means the same modifiers. With your own bonuses (kept
  from every scout and attempt), the odds work out before scouting — 99.0%
  exact against 23,374 past scouts.
- Street Intel Scouting is now one choice — Top 2 by payout, Smart (both
  unchanged), and two new options: **Smart, exact odds** (ranks cards by
  their real odds and doesn't scout one predicted under your minimum
  success %) and **Go blind (test)** (attempts without scouting when a
  card's odds clear your minimum, exactly as the game's Go Blind button
  does; falls back to Smart, exact odds when nothing can be worked out).
  Go blind is a test of whether blind attempts land as often as scouted
  ones — every attempt's predicted odds and result are recorded, and the
  comparison shows once there are blind attempts. October replay: Top 2
  $41.17M/day, Smart $41.21M, Smart exact odds $41.32M, Go blind $42.55M
  if blind rolls the same. Your saved setting carries over.
- Page setting "Street Intel Exact Odds Before Scouting" (off by default):
  the approach dialog shows every approach's exact odds before you scout,
  including "Unknown modifier in play" cards.
- Arena Mastery: the Arena panel has tabs — Advisor (as before) and
  Mastery. Mastery reads your progress from the game's Ticket Exchange
  (open it once) and keeps up with every boss win: bonus earned per family,
  each tier's count, the bosses still needed with draw % and tickets, and
  the closest bonuses first.
- Page setting "Arena Needed for Mastery" (on by default): the Fight
  Advisor's Boss line says when the page's boss is one you still need,
  e.g. "Needed for Mastery: the last Common left for +1% DEF, permanent."

### Changed
- Street Intel panel redesigned into Overview (Auto-Attempt and its live
  status, today's numbers, last attempt, Run now), Settings (every setting
  with a plain explanation, controls aligned; adds minimum success % and
  odds source) and Analytics.

### Docs
- `docs/street-intel-estimate-calculation.md` §6 corrections from the wiki
  (20-level risk cycle confirmed, base success falls with card level, the
  wiki's "Nerve" cost is Stamina, reward = wiki range × your bonus, XP by
  outcome) and §6a (odds before scouting); `docs/street-intel-plan.md`
  explains each scouting decision and the panel redesign;
  `docs/arena-combat-mechanics.md` covers Arena Mastery.
- The `/use-wiki` skill and `verification/wiki/wiki.py` read the game's
  public wiki (and in-game-only pages from the archive);
  `build_intel_tables.py`, `build_arena_roster.py` and
  `simulate_scout_modes.py` rebuild the bundled tables and replay the
  scouting options.

## [0.52.3] - 2026-10-31

### Fixed
- Arena Fight Advisor: your own damage and armour went stale after they
  jumped mid-season without your max HP changing (Oct 30, ~11:00 UTC: base
  damage ~892 → ~1,020, armour ~1,386 → ~1,505; also once on Oct 7). The
  advisor kept averaging up to 250 older fights, so it underrated you —
  two Iron River bosses this week scored 0.45 and 0.36 (Avoid) and were
  both won; with your real numbers they score 1.22 and 0.77. It now keeps
  only your last 5 fights when their median moves more than 8% (damage) or
  4% (armour) off the earlier ones. Replayed over all 1,089 archived fights
  it fires on those two jumps only, and no verdict got worse. A stored
  profile corrects itself on your next fight.

### Docs
- `docs/game-changes/`: a record of game changes. First entry: the Oct 30
  Arena patch (the card's % CHANCE is now the game's own 24-fight
  simulation; the in-fight jump above; the bounty ladder as the reason
  season scores are down). `upcoming.md` lists announced changes (Racing
  V3, the Importer, Instinct in combat, prepared consumables, crimes
  Insight, Chemical Lab, Blood Cage) and what to check in the extension
  when each lands.

## [0.52.2] - 2026-10-31

### Fixed
- Street Intel Analytics: the suggested minimum card value could drop for
  no reason as the day went on ($800k became $550k on Oct 31). It averages
  the last 7 days that have data, which can reach further back than a week
  when days are missing, but only loaded the last 9 days of board cards
  counted from the current moment, so its oldest day was only partly
  counted and the board looked short of big cards. It now loads every card
  kept (14 days) and only uses days whose cards are all there.

## [0.52.1] - 2026-10-31

### Fixed
- Street Intel Analytics stuck on "Loading analytics…" in both the popup
  and the in-page panel. On first start the tab waited for the whole
  one-time history load, including a replay of the extension's own archive
  since the last export, and that replay only saved its progress at the
  end. If Firefox suspended the background partway through, it started
  over on every wake and the tab never loaded. The tab now only waits for
  the seed (your history since Oct 1), the archive replay fills in after
  it and resumes where it stopped, and both screens give up after 15
  seconds with a message and retry on their own instead of spinning.

### Changed
- Minimum card value and extreme card minimum are entered as full dollar
  amounts, formatted with commas as you type (1,000,000), instead of in
  $k. In the in-page panel the fields keep their size and no longer pick up
  the game's own input styling.

## [0.52.0] - 2026-10-31

### Added
- Street Intel Analytics: an Analytics tab in the in-page Street Intel panel
  (now split into Auto and Analytics tabs) and an Analytics section in the
  popup's Street Intel tab. Shows:
  - A suggested minimum card value with an Apply button: the highest value
    whose cards, over the last 7 days, still add up to the Stamina you
    actually spend (with 10% slack). $800k on Oct 24–30.
  - A suggested extreme card minimum with Apply, judged on cash alone: what
    each amount would have changed per day in cash and failures had those
    extreme cards' Stamina gone to other cards of similar value. Only
    suggested if it adds at least 1% of daily cash; currently Off.
  - Today vs your 7-day average: cash, estimated drop value, attempts, fail
    rate, Stamina, cash per Stamina.
  - Board vs your Stamina: how much Stamina's worth of cards at or above
    your minimum appeared today against what you spent.
  - Your results by card risk and value over the last 30 days (fail %,
    cash per Stamina), greying what your minimum skips.
  - Drops by day with estimated sale value and the best item.
  Counts manual and automated attempts alike, starts with your history
  since Oct 1 (built from your archive exports, plus whatever the
  extension's own archive holds since), and records from the HTTP Archive's
  capture, so it pauses if archive capture is off. Drops are valued at your
  last sell quote for the item, else a typical price for its quality.
- Street Intel Auto: optional "Extreme cards need more" rule (off by
  default) with its own minimum (default $1M), in the popup and the in-page
  panel.

### Changed
- Street Intel Auto: "Big cards only" is replaced by an always-on minimum
  card value, settable in the in-page panel as well as the popup. 0 means no
  minimum; it still takes any card once Stamina is 90% full. Existing
  settings carry over: Big cards only on keeps its floor, off becomes no
  minimum. New installs start at $750k. Cash per Stamina climbs steeply with
  card size (Aug 10–Oct 30: ~$10–17k under $250k, ~$45k at $500k–1M,
  ~$113k at $2M+), so a minimum saves Stamina for the cards that pay.

## [0.51.1] - 2026-10-28

### Fixed
- Career Auto: level-locked jobs could still be picked during the
  after-shift break. While the break counts down, the game replaces every
  job card's button with the same timer, locked ones included, so their
  "Lv N Required" lock wasn't there to see (a level-190 job was picked at
  level 130 this way). A job whose card level is above yours now counts as
  locked too: the "Auto-run this job" button doesn't appear on it, it's left
  out of the job list in the popup and panel, and the runner stops with
  "<job> needs level N" instead of sending a shift.

## [0.51.0] - 2026-10-28

### Added
- Run Now: Career Auto and Street Intel Auto-Attempt get a Run Now button in
  both the popup and their in-page panel. It runs one check right away, even
  with the feature switched off (nothing is scheduled after it). Crimes,
  Fury Catcher and Real Estate's existing Check Now buttons now work while
  switched off too.
- Street Intel: a "Big cards only" switch (off by default) with an
  adjustable floor, $900k by default, compared with the middle of a card's
  pay range. Cheaper cards aren't scouted or attempted, so Stamina builds up
  for big ones, which paid over twice as much cash per Stamina (Oct 10–28).
  Once Stamina is 90% full it takes any card, so regen is never wasted.
- Street Intel: a line under Next Check saying why it's waiting: "In
  jail/hospital until …", "On cooldown until …", "Waiting for 12 Stamina",
  "Nothing on the board clears 50% yet", or "Saving Stamina for cards paying
  $900k+".
- Street Intel complication hint (FF PICK/AVOID) and smart complication
  choices now learn from complications you resolve by hand, not just
  automated ones.
- Career Auto Panel: a job search box, like the popup's.

### Fixed
- Street Intel: Next Check no longer sits on "due now" while jailed,
  hospitalized, short on Stamina or after a manual attempt. It now counts
  down to the check that's actually scheduled.
- Street Intel complication records no longer freeze at their seeded values
  (e.g. a 3/3 that never moved): the table is rebuilt from every archive up
  to Oct 28 (711 complications) and new results are added on top of it.
- Career Auto: the "Auto-run this job" button no longer appears on
  level-locked job cards, and the runner stops with a clear message instead
  of sending a shift for a job you're too low-level for ("Level too low.").
- Arena Fight Advisor: adjusted for the new season's fixed bounty ladder
  (25/30/35/40 by level, boss 45). Refresh advice no longer compares new
  lineups against last season's bigger ones (which would have said
  "Refresh" on almost every page), and its starting estimates now use the
  new values.

### Changed
- Crimes, Fury Catcher, Real Estate, Street Intel and the Pet Courier watch
  re-check every minute or two while you're jailed, hospitalized or
  travelling, instead of waiting for the original release time, so bailing
  out or a discharge is picked up right away.

## [0.50.0] - 2026-10-23

### Added
- Career Auto Panel: a floating panel on the Careers page with everything the
  popup's Career Auto tab has (Auto-Run switch, job picker, shift mode, next
  shift and today's shifts and earnings), so it doesn't need the popup open.
  Each job card also gets an "Auto-run this job" button that asks for
  confirmation before switching jobs, and marks the job currently selected.
  Can be turned off under Settings → page features.
- Career Auto: a line under Next Shift saying why it's waiting: "Job on
  cooldown until …", "In jail/hospital until …", "Travelling until …", or
  "Waiting for 27E (have 12E, enough by ~…)".

### Fixed
- Career Auto: Next Shift no longer sits on "due now" after a manual shift,
  or while jailed, hospitalized or short on energy. It now counts down to the
  check that's actually scheduled, and after a manual shift to the end of the
  job's cooldown.

### Changed
- Career Auto: a shift turned away because you're jailed or hospitalized now
  re-checks every 2 minutes instead of waiting for the full release time, so
  bailing out or a discharge is picked up right away.

## [0.49.0] - 2026-10-23

### Added
- Career Auto: a Shift mode setting with three choices, each explained in the
  popup.
  - **Normal** (the default): normal shifts only. A job's rank goes by how
    many shifts it has worked, and an Overtime shift still counts as one
    shift for twice the energy, so normal shifts unlock Rank Rewards twice as
    fast for the same energy.
  - **Hybrid**: the previous behavior. Overtime when there's enough energy,
    otherwise a normal shift. Energy reaches the normal cost long before the
    Overtime one, so this runs mostly normal shifts.
  - **Overtime only**: waits for the Overtime energy and never spends it on a
    normal shift (3× cash and XP for 2× energy). A rank-1 job can't do
    Overtime, so it runs normal shifts until it reaches rank 2.

### Changed
- Career Auto now starts in Normal mode, including for existing setups. Pick
  Hybrid to get the old behavior back.

## [0.48.0] - 2026-10-23

### Added
- Inventory Auto-Sell: after each Bulk Sell round (up to 15 items), the cash
  on hand is deposited into the bank straight away, the same way Street
  Racing and Real Estate Auto bank their payouts, so a sale's cash isn't left
  exposed to muggings. The summary shows how much was banked. If the deposit
  fails, the sale stands but the batch stops and says the cash is still on
  hand.

## [0.47.0] - 2026-10-20

### Added
- Popup: a "Reload game tabs" row reloads every open game tab, one at a time
  half a second apart, so several tabs can be refreshed in one tap.
- Popup: after an update, a banner lists the game tabs still running the
  previous version, with a button to reload just those. Tabs are never
  reloaded on their own, so an update can't cut off something in progress.

### Changed
- Arena fight advisor: each verdict band's win chance now follows your own
  results instead of a fixed table. It starts from the band's archive record
  (re-measured 2026-10-20 on 818 fights, counted as at most 20 fights) and
  every fight judged live moves it. Likely bosses now start at ~90% (was a
  fixed 87%), and the weaker regular coin-flip that leans win at ~64% (was
  73%). The fight breakdown shows the archive record behind each % and how
  many of your own fights have moved it.

## [0.46.1] - 2026-10-20

### Fixed
- Pet Courier: couriers and what each one carries are now read live from the
  game's own "Send Every Courier" block on every run. The saved roster only
  refreshed when no deliveries were out, so it missed capacity gains from
  Menagerie upgrades (2 of 13 couriers stayed home on 2026-10-20) and didn't
  see newly unlocked pets until much later. A pet it hadn't met yet showing
  up among the active deliveries no longer stops the run either.
- Pet Courier: when the game sends only some of the couriers because the cash
  ran out ("Ran out of cash for more cargo"), the run now withdraws what the
  rest need and sends them, instead of pausing auto-watch.
- Pet Courier: other features' "bank the cash on hand" step (Street Racing,
  Street Intel, Real Estate Auto-Collect) now waits while a courier run is
  spending the cash it collected or withdrew. On 2026-10-19 a Street Racing
  deposit banked the cargo money 70 ms before a send, so only 5 of 13
  couriers went and auto-watch paused.
- Inventory: variable items (the "VR" tag) are left out of Quick Sell and
  Auto-Sell, since the game won't sell them. Fetch prices no longer stops on
  one, and each panel notes how many were left out.

## [0.46.0] - 2026-10-17

### Added
- Pet Courier: the in-page panel and the popup now show a run while it's in
  progress: when it started, what it's doing ("collecting Red-Tailed Hawk's
  cargo", "sending 12 couriers to Industrial District") and how long it has
  been waiting on the game. Before, a run gave no sign of itself until it
  finished. A Run or Offload All tap made while another run is going now
  says so, instead of seeming to do nothing.
- Pet Courier: when auto-watch pauses itself, the reason now shows in the
  in-page panel and the popup until Background watch is turned back on, not
  only in a desktop notification.

### Fixed
- Pet Courier: a lost reply from the game no longer freezes the couriers.
  On 2026-10-17 a cargo collect went through in the game but its reply never
  arrived, and every run after it (including Run, Offload All and toggling
  the watch) was skipped for 16 minutes. Background game requests now give
  up after 30 seconds, for every feature. A courier run that times out ends,
  and the next check carries on from what the game shows; after 3 timeouts
  in a row, auto-watch pauses with a message saying it's likely a connection
  problem. If a timed-out request was a collect, the cash on hand is banked,
  since the game may have paid out.
- Pet Courier: all idle pets go out in one send, as the game's own Send
  button does. The game used to keep only the first 10 pets of a send; a
  12-pet send now goes through in full. If the game ever sends fewer than
  asked, the run stops and says so.
- Pet Courier: nothing is sent in the last 15 seconds of an hour, when the
  open route is about to change. A send that crossed into the next hour was
  refused ("That destination is not open this hour") and paused auto-watch;
  that refusal just after the hour now simply waits for the new hour's check.
- Inventory: Auto-Sell works on Legendary items again. The game now attaches
  a "high rarity" warning to Legendary items in its bulk-sell quote (alone,
  or joined with a Crime Req warning), and Auto-Sell stopped on it as an
  unknown warning. It now accepts that warning on the item just picked; any
  other unknown warning still stops the batch.

## [0.45.3] - 2026-10-16

### Fixed
- Pet Courier: when two routes are open in the same hour, couriers now go
  to the faster one instead of whichever the game pre-selects. A courier
  pays the same per unit at every destination and is free again as soon as
  it lands, so a shorter trip is simply more deliveries. Since the move to
  Diamond District the game had been pre-selecting the slower route in most
  two-route hours, e.g. The Strip (21 min) over The Underground (8 min). If
  a route's trip time can't be read, the game's own choice is used as
  before.

## [0.45.2] - 2026-10-16

### Fixed
- Inventory: the Quick-Sell bar and Auto-Sell & Crime Locks panel are back.
  The game rebuilt its Inventory page on 2026-10-15 and neither had shown
  since. Both now sit under the new toolbar (search, sort, rarity), read the
  new item tiles, and take each item's upgrade level from the tile now that
  the game no longer puts "+5" in the name, so the "Highest upgrade" filter
  and Crime Locks' best-copy pick work as before. Nothing about what's sent
  to the game changed.

## [0.45.1] - 2026-10-16

### Fixed
- **Arena: bosses whose hits sit right at your armour were rated far too
  safe.** Ethan Walsh (Iron River, STR 2,853) showed "Coin-flip ~87%" and
  said it was worth risking a pot of up to ~964. Your armour (~1,379) was
  only just above his estimated damage (~1,386 from STR), and real boss
  damage lands up to ~12% off that estimate. At +10% his score falls from
  1.11 to 0.46. Since 15 Oct, minimum damage has been capped at 75, which
  is correct for every hit logged, but it turned such a boss from Avoid
  into a coin-flip. A boss whose hits would get through at 15% more damage
  is now scored as if they do, and its badge says "may hit through". Ethan
  now shows Avoid ~40%, with a pot limit of ~96. Across every archived
  fight this only changes two Iron River bosses, both already Avoid. The
  boss STR limit in the hover card and the plan follows the same line
  (~2,465 instead of ~2,976 at your armour).

### Changed
- A coin-flip that is won 80%+ of the time is now labelled **Likely**
  (bosses scoring 0.8–1.3, won ~87%), so it no longer reads as 50/50.
  Regular coin-flips, at 73% at most, keep "Coin-flip".
- New `docs/testing-in-firefox.md`: trying an unreleased build in Firefox
  as a temporary add-on, on your real data, and why a Chrome copy with its
  own old data shows different verdicts.

## [0.45.0] - 2026-10-15

### Added
- **Real Estate Auto-Collect**, a safety net for days you miss (off by
  default). Once a set number of hours (default 12h, 2–48h) pass without a
  collection by anyone, it does the same Collect All the game sends and
  banks the cash. Every collection you make restarts its countdown, so on a
  normal day it never steps in. It tracks what it collected and banked
  (today, all-time, last 30 runs), waits out jail or hospital, and pauses
  itself with a notification on anything unexpected. Over September and
  October it would have cut overflow losses from $3.61M to $0.40M. Controls
  live on the Real Estate panel's new Auto-Collect tab (with an
  on/off/stopped dot on the tab) as well as in the popup, and they say
  whether your setting collects before your first important vault fills.
  While it's on and getting through, the vault-full reminder stays quiet.
- **Vault fill badge** under the game's Collect All button: "Collect All
  within 7h 15m (by 7:09 AM)", which property's vault fills first and what
  it then loses per hour, or "Collect All now" in red with the hourly loss
  once vaults are full. Tap the ⓘ to see how it's worked out. Properties
  earning under 2% of your income (the Dive Bar) don't count.

### Changed
- The Real Estate panel is split into **Advisor** and **Auto-Collect** tabs.

## [0.44.0] - 2026-10-15

### Added
- **Real Estate advisor: what each property actually nets per day.** The
  new default, "My collections", replays your last week of collections
  against each property's vault: net per day on every card and row, what
  overflowed, and Vault advice sized for the longest gap you stay within on
  3 days in 4 (~15h for this account). Collection history starts from the
  extension's own request archive (14 days), then the vault reminder records
  each new collection. Measured on 8–14 Oct: $17.74M/day net, $194k/day
  lost (1.1%), where the old fixed 24h cadence claimed 16%.
- **Plans for properties you don't own yet**, locked districts included
  (dimmed, "unlocks at level N"): buy, max Revenue, the Vault level that
  holds your gap, what it then earns with your income bonus, and the
  payback in days, plus a per-district total in the panel (Diamond District:
  ~$1.41B, ~$17.2M/day, ~82 days). Upgrade prices come from a rule every
  upgrade so far followed exactly (first Revenue step = price ÷ 48.125,
  first Vault step = price ÷ 77).

### Changed
- The 12h / 24h / 48h chips are now a labelled "What if every …" option,
  with a note saying which basis is shown. Loss lines say what they're out
  of ("of $3,017,688 possible (40%)"). With no collections recorded yet, a
  property shows what it makes at most and how often it needs collecting,
  not a loss from a guessed cadence.

### Fixed
- **Real Estate upgrade prices were read as "maxed" since 2026-09-28**, when
  the game added a fourth argument to its Upgrade buttons. Every "Upgrade
  Vault → L? for $X" and "Max Revenue/Vault" line was missing, cards said
  "Revenue and Vault both maxed (L11)", and an unmaxed vault could read
  "Vault is already maxed".

## [0.43.0] - 2026-10-15

### Added
- **Real Estate vault reminder.** One notification per collection once the
  property vaults already full earn at least a tenth of your hourly income
  (with the current portfolio, ~15h after collecting, when the Underground
  Fight Club fills), naming what's full, how much per hour is going to
  waste, and the next to fill. Timed from the Properties panels and
  collections the page already loads; one read of the same panel right
  before notifying confirms it, so a collection on another device moves it
  instead of raising a false alert. Silenced (read included) with the new
  "Real Estate Vaults Full" notification setting. It never collects.
- **Arena Refresh numbers.** The Refresh line now shows what one re-roll
  averages against this lineup, and what re-rolling until something beats
  it costs (about how many re-rolls) and gains. A paid Refresh gets only
  the numbers, no verdict: whether the points are worth the MG is yours.

### Changed
- **Arena minimum damage uses a rolled ceiling (45–75 per hit)**, not a
  fixed cap at 75. Same maximum, but at the 850-HP loadout a minimum hit
  averages ~55, not ~64. Beatable lines stay at 1.2 (regular) and 1.3
  (boss): replayed with only earlier fights, regular Beatable won 315/315
  and boss Beatable 59/60. Win chances refitted on 685 fights.
- **Attack order sorts by win chance** (score only breaks ties), so it is
  really riskiest first.
- **Coin-flip lean comes from the measured win chance**: 60%+ "leans win",
  40% or less "leans loss", in between "even". Regular 1.0–1.2 quoted under
  50% (won 16/29) now shows "even"; boss coin-flips lean win (39/45).
- **The Refresh benchmark is measured per loadout**: the average of the
  fresh lineups seen with the current gear (at least 8, last 60), instead
  of a fixed 87. With the 850-HP loadout a re-roll averages ~153, so the
  old benchmark said "keep" to almost every lineup.

### Fixed
- The "breaks armour" label only shows when real damage beats the minimum
  damage, matching the damage figure next to it.
- Boss notes no longer say every 1.3+ boss has been won, and the verdict
  legend shows the boss Coin-flip range up to 1.3.

## [0.42.0] - 2026-10-14

### Changed
- **Inventory Auto-Sell sells through the game's new Bulk Sell** instead of
  quoting and selling each item on its own. Items go in rounds of up to 15:
  picked one at a time with the whole list re-quoted after each pick (as the
  game's own Bulk Sell does), then sold in one request for exactly the final
  quoted total. A 15-item batch is now about 17 requests instead of 30.
  - The price cap is still checked per item: each pick's rise in the quote
    is that item's price, and an item over the cap is unpicked again.
  - The game only warns about Crime Req items in a bulk sale and sells them
    anyway, so a warning for anything other than a spare copy the plan chose
    to sell stops the batch before selling.
  - Stopping mid-round sells nothing from that round.

## [0.41.1] - 2026-10-12

### Fixed
- **Number fields in the popup** (Street Intel's minimum scouted success %,
  Fury Catcher's energy floor and Energy Drinks per day) threw away a pasted
  or typed number and went back to the old value. The popups redraw every
  second for their countdowns, and each redraw reset the field before the
  edit was saved (only on Enter or leaving the field). The field now keeps
  what's being typed until it's saved; the arrows work as before.

### Removed
- **Test Stand Your Ground** (Street Intel), added in 0.41.0. It answered 12
  complications with Stand Your Ground and won 9 (75%), about as often as
  the existing choices but no better, and every scenario already has a
  choice winning ~80% or more, so it isn't added as a fourth choice. Result
  recorded in docs/street-intel-complication-tracking.md.

## [0.41.0] - 2026-10-11

### Added
- **Test Stand Your Ground** (Street Intel, popup and in-page panel, off by
  default): the game has offered a fourth complication choice, Stand Your
  Ground (Defence), since 2026-08-16, but the auto-runner only ever used
  Fight, Run and Talk, so there's no record of how often it wins. When on,
  complications on cards paying up to a set cap (default $200k) are answered
  with Stand Your Ground instead. It stops by itself in a scenario after 0 wins
  in 2 tries, and everywhere if it wins fewer than 3 of its first 6. Its
  record (wins, tries, cash lost) shows next to the toggle and is kept apart
  from the other choices' stats. Temporary, to be removed once there's
  enough data; see docs/street-intel-stand-ground-test.md.

## [0.40.3] - 2026-10-11

### Fixed
- **Smart complication choices** kept picking Fight in three scenarios
  where it never wins: "Your getaway driver never showed up.", "An off-duty
  cop recognized your face." and "Police spotted you leaving the scene."
  Their built-in history counted 4 Fight wins from 2026-08-10/11, before the
  game changed how complications are rolled, so Fight looked weak rather than
  blocked. Since then it is 0 for 11 there, and those picks lost $2.1M on
  2026-10-07..10. The 7 complications from before the change are no longer
  counted, so the runner and the on-page hint now avoid Fight in those
  scenarios.

## [0.40.2] - 2026-10-11

### Fixed
- **Fetch prices** got stuck: it priced the gear, then stopped at the first
  consumable (Blini with Honey) on every press, so the button seemed to do
  nothing. Since the Item Market rebuild, consumables carry the same $ button
  as gear (it opens the market's sell sheet, for listing or selling to a buy
  order), but they can't be quick-sold. Quick Sell, Fetch prices and
  Auto-Sell now only treat equipment (weapon, armor, helmet, gloves, belt,
  necklace, special) as quick-sellable, so consumables are no longer tagged,
  counted as unpriced, fetched, or offered for auto-sale.

## [0.40.1] - 2026-10-11

### Fixed
- **Fetch prices** was far slower than tapping $ by hand (about 20 minutes
  for 90 items). Re-paced against 28 of the player's own $ taps (sheets
  1.4–4.7s apart, median 1.9s): items now go 0.5–2.2s apart, breaks between
  runs of 10 are 3–8s instead of 30–75s, and the quote is sent the moment the
  sell sheet comes back (~160ms, as the game's own sheet does) instead of
  after a fixed 0.6s pause. 90 items now take about 3½ minutes.

## [0.40.0] - 2026-10-11

### Added
- **Fetch prices** on the Inventory Quick-Sell bar: taps $ for you on every
  item that has no exact quick-sell price yet, sending the same two requests
  a real tap does (the new sell sheet, then the quote). Nothing is sold.
  One copy per item name, best rarity first, in runs of up to 10 with a few
  seconds between items and a 30–75s break between runs (a new rarity also
  starts a new run). Shows progress and a time estimate, can be stopped, and
  picks up where it left off. Stops on leaving the inventory page or on any
  response it doesn't recognise, and never runs alongside an Auto-Sell batch.

### Fixed
- **Inventory Quick-Sell total and Auto-Sell** broke when the game rebuilt
  the Item Market on 2026-10-11: the $ button now opens the market's sell
  sheet (`IMV2.sellSheet`) instead of `disposeItemV2(…,'quicksell')`, so
  no card was recognised as sellable (no price tags, empty totals, nothing
  to auto-sell). Both spellings are recognised now.
- Quick-sell prices came from the old Item Market sell grid, which no longer
  exists. They're now captured from the sell sheet (`item.base`) and its
  quote whenever you tap $; prices collected before the change still apply.
- The achievement chip now recognises the new Item Market page.

### Removed
- **Item Market Price Advisor** (weekly-sales badges, suggested price,
  sort/hide-consumables toolbar): the page it attached to is gone, and the
  new market shows cheapest listing, median, 7-day average and volume, price
  limits and top buy order itself.

## [0.39.0] - 2026-10-11

### Added
- **Fury Catcher** (Halloween boss, off by default): chases every Fury the
  moment your cooldown on it ends (5 Energy a try, ~39% caught) and banks
  what it catches — firing at the boss stays manual. Waits out the boss's
  ~1h respawn when it's down, and keeps going while you travel.
  - **Energy floor** (default 25): Energy it never spends, kept for your
    other uses.
  - **Energy Drinks per day** (default 7, editable, 0 = never): when Energy
    runs short and a Fury is ready, it drinks one (+10) the same way you do
    by hand. Resets at 23:00 UTC. Once the cap is used or you're out, it
    carries on with natural Energy.
  - Waits out hospital/jail; pauses with a notification on any response it
    doesn't recognise, and switches itself off when the event ends.
  - Controls and stats (banked Fury, boss wave/respawn, catches and drinks
    today and all-time, next check) in a new popup tab and in a floating
    panel on the Halloween event page.
- Halloween event doc: boss and Fury mechanics from the captured traffic.

## [0.38.0] - 2026-10-09

### Added
- HTTP Archive: **Download New Since Last Export** — exports only what was
  captured after your previous full or "new" export, so files no longer
  repeat each other. If rows were dropped before you exported them, the
  file's header says so (`gapBefore`). A full download also moves this
  bookmark forward.
- `scripts/merge-archives.py`: folds any number of exports into one
  de-duplicated file per month, checks every row made it before replacing
  anything, and lists time spans no export covered. Re-runnable — new
  exports extend the monthly files. Turned 66 exports (5.84 GB) into 3
  files (1.51 GB).

### Changed
- HTTP Archive: a background read that's byte-identical to the last stored
  response for that page is no longer stored. The automations' repeated
  panel reads had shrunk the 100 MB archive to ~1.5 days; this cuts ~36% of
  raw bytes (~2.3 days). Your own page traffic and every action are always
  kept.

## [0.37.1] - 2026-10-09

### Fixed
- Pet Courier / Courier Watch: the game's 2026-10-09 smuggling update
  moved each active delivery's pet name off the tile's bold line (which now
  shows the cargo, e.g. "Black-Market Steroids ×36"). The extension read
  cargo labels as pet names, so every pet looked idle and each launch sent
  all of them — stopping runs with "Peregrine Falcon is already out on a
  delivery." Pet names are now read from the new spot. Replayed against
  every archived launch since the change: each would have sent only the
  pets actually home.

### Changed
- Pet Courier: a run now stops before launching if the active deliveries
  name a courier your pet roster doesn't know, so a future layout change
  pauses the feature instead of sending busy pets.

## [0.37.0] - 2026-10-05

### Added
- Arena Fight Advisor: each badge now shows how often fights like it have
  actually been won (e.g. "~76%"), from 387 real fights, and the details
  popup adds what a win puts in the page pot.
- Arena Fight Advisor: a **Pot** line in the plan — the pot you have now
  (read from the game's own Page Pot box) and what you can expect to bank
  from the fights left. Each opponent's bounty shows in the attack order.
- Arena Fight Advisor: the boss call now depends on the pot you'd be
  risking. A strong-chance boss is always worth fighting; a weak one (e.g.
  an Iron River boss rated Avoid) only while your pot is small (~80 or
  less) — otherwise bank and skip it.

### Changed
- Arena Fight Advisor: the Refresh tip now weighs bounty. It compares this
  lineup's expected pot with what an average re-roll banks (~87): "worth
  it" below that, "keep this lineup" above it — e.g. when the 105/140
  opponent is Beatable. The old tip fired whenever 2+ opponents were
  Avoid, ignoring bounty. Backtested on 48 real refreshes: re-rolls it
  would recommend raised the expected pot by 46 on average.
- Arena Fight Advisor: a coin-flip now leans win when the card's % CHANCE
  is 50 or more (37 of 50 won, vs 14 of 48 under 50). Previously any
  Passive opponent leaned win, but Passive ones under 50% won only 10 of
  24.
- Arena Fight Advisor: a boss now needs a score of 1.3 to be Beatable (was
  1.2). Every boss at 1.3+ has been won (24/24); all four non–Iron River
  boss losses scored 1.13–1.22, and the boss notes no longer claim those
  families always win.

## [0.36.0] - 2026-10-05

### Added
- Street Intel Auto: **Smart scouting** switch (popup Street Intel Auto tab
  and the in-page overlay; off by default). Before scouting, works out the
  best odds each card could possibly show (from its risk tier and your own
  modifiers) and only scouts cards that could still beat the best one
  already found — in your last cycle, 1 scout instead of 12, same pick.
  In a replay of 2026-09-14..10-04 it cut scouting from ~200 to ~64
  Stamina a day and raised net profit about 14%.
- Street Intel Auto: **Smart complication choices** switch (same places;
  off by default). Most complication scenarios have one choice that has
  never won (0/91 across 480 real complications, e.g. talk on "You hear
  footsteps behind the door." 0/12) — those picks caused 86% of all cash
  lost to complications. With this on, the runner keeps its usual pick
  unless it's one of those, then uses the best remaining choice for that
  scenario. The popup shows "(avoided X)" when it does.
- Street Intel Complication Hint (Settings → page features, on by
  default): when a complication comes up during manual play, marks the
  never-winning choice "FF AVOID" and the best one "FF PICK" right on the
  game's buttons, with each choice's real win record, plus a one-line
  summary. Not yet checked against a live complication dialog.
- Street Intel Auto popup: a live per-strategy comparison — attempts, net
  profit, net per Stamina, share of Stamina spent scouting, and
  complication win rate for each scouting/complication combination used.

### Changed
- Street Intel Auto no longer scouts every affordable card each cycle (that
  spent ~30% of all Stamina on scouting). With Smart scouting off it now
  scouts only the 2 highest-paying cards, then picks the best of those as
  before — applies automatically, no setting to change. Replay: $20.6M/day
  vs $18.2M for scouting everything (top 3: $20.1M).

## [0.35.1] - 2026-10-03

### Fixed
- Inventory quick-sell tags showed some prices 10× or 100× too low: the
  short form dropped trailing zeros from whole numbers, so a $990,000 item
  was tagged "$99K" and a $100,000 one "$1K". Affected any price whose
  short form was 100–999 ending in 0 (e.g. $100K–$990K, $100M–$990M). The
  bar's totals, the tags' hover text and the Auto-Sell panel always showed
  the full, correct amount, and Auto-Sell's price cap checks the game's own
  quote, so nothing was ever sold on the wrong figure.

## [0.35.0] - 2026-10-03

### Added
- Inventory Auto-Sell & Crime Locks: a panel under the Inventory search box
  (and the Quick Sell bar, when that's on) with two confirm-first tools.
  - **Crime locks.** Every Crime Req item you own with no locked copy is
    tagged "Crime item · none locked" on its cards and listed in the panel.
    "Lock one of each" locks the highest-upgrade copy of each, so the copy
    your crimes need can't be sold by accident.
  - **Auto-sell.** Pick one or more rarities (required), and optionally
    slots, a highest upgrade level, a price cap and never-sell item names.
    A live preview lists every item that would go and what it should fetch.
    On Confirm, each item is sold in turn the way the game's own $ button
    does it (a quote, then the sale), with gaps between calls based on your
    own past manual sales. A progress bar and Stop button show while it
    runs, and a summary appears at the end. Criteria are remembered.
  - Crime Req items always keep one copy: a locked copy if you have one,
    otherwise the best unlocked copy is held back and only the extras sell.
  - Every quote is checked before the sale. The batch stops on a name that
    doesn't match the card, a crime tie on an item not marked Crime Req,
    any rejection or unrecognized response, or leaving the inventory page.
    An item quoted over your price cap is kept, and its quote is saved so
    the next preview already knows. Only one batch runs at a time, across
    tabs too. The inventory reloads when a batch finishes.
  - Toggle under Settings → page features ("Inventory Auto-Sell & Crime
    Locks"). Nothing is sold or locked until you press Confirm.

## [0.34.0] - 2026-09-29

### Changed
- Inventory quick-sell total: tapping $ on one item now prices every copy
  of it (same name) with that exact quote, instead of only the item you
  tapped. The copies switch from the "≈" 20% estimate (or the 2–10% range
  for Crime Req items) to the exact amount and count as exact in the total.
  An item's own quote still takes priority. Upgrade level doesn't change
  the price: copies at different levels (e.g. +0 and +5) carry the same
  shop price in the archives, and every copy quoted got the same amount.
  Quotes tapped on 0.33.0 only priced that one item; tap $ on any copy
  again to price the rest.

## [0.33.0] - 2026-09-29

### Added
- Inventory quick-sell total: a bar under the Inventory search box adds up
  what every item currently shown would quick-sell for, following the tab,
  filter chips, rarity and search you've picked, and each card gets its own
  price tag. The game only prices an item when you tap its $ button, so
  prices are estimated at 20% of the item's shop price (this matched 42 of
  the 44 captured quotes for normal items; upgrade level doesn't change it),
  using shop prices read from the Item Market's "List an Item for Sale"
  grid. Open the Item Market once to fill them in. Any item you've tapped $
  on uses the game's exact quote instead. No extra requests are sent. Crime
  Req items are totalled on their own line as a 2–10% of shop price range,
  since the game cuts their price and your crimes may need them. Locked
  items and consumables aren't counted. Can be turned off in Settings
  ("Inventory Quick-Sell Total").

### Fixed
- Arena page reminder: since 0.32.0 no reminder was ever shown, and the
  reminder stopped checking after every "page ready" or "page unfinished"
  check until you next opened the Arena page. It asked Firefox to keep the
  notification on screen (`requireInteraction`), an option Firefox doesn't
  support, so Firefox rejected every reminder. It's a normal notification
  again (still repeating every 15 minutes until the page is banked), and a
  failed check now always schedules the next one.

### Changed
- Crimes Auto: paying bail no longer withdraws from the bank and retries
  when you're short on cash, because the game already takes bail from your
  bank automatically. The "bail spent"
  figure only counts cash on hand, so it can read lower than what bail
  actually cost.

## [0.32.0] - 2026-09-24

### Added
- Arena Fight Advisor: every opponent and the boss on the Arena page gets a
  Beatable / Coin-flip / Avoid strip, numbered in attack order (riskiest
  first). It works from the stats already on the card, because the game's
  own "% CHANCE" is just the opponent's Combat Power on a curve and can't
  tell a STR build from a DEX or AGI one. Checked against 184 archived
  fights: Beatable won 85 of 85, Avoid won 2 of 40. A line above the cards
  gives the order, says whether to fight the boss or bank and skip it
  (Iron River bosses are built on STR and caused every boss loss), and
  points out the free Refresh when 2 or more opponents are Avoid. Your own
  numbers come from the season lock-in, then from your fights; one fight on
  desktop is enough.
- Hovering a strip shows the verdict and its main reason. Clicking opens a
  breakdown: HP, damage per hit and hits to finish for both sides, their STR
  against your limit, notes (Passive, armour, boss pot risk), and the
  game's quoted %.
- A live win/loss record for each verdict, all-time and for this season,
  shown in the breakdown. Losing a fight marked Beatable (or beating one
  marked Avoid) adds a Heads-up line above the cards for 24 hours.

### Changed
- The Arena page reminder now also reminds you about a page you opened but
  haven't banked (fights left, boss unlocked, or pot unbanked), every 15
  minutes until it's banked. Before, it went quiet as soon as a page was
  opened. Each reminder replaces the last one, and clicking it brings the
  game tab forward. In Firefox, set the macOS notification style to
  Persistent to keep it on screen.
- The Arena panel now shows the reminder toggle and state, your season
  numbers, and the STR limits they give.
- Street Racing automation sends higher accuracy (mean 96.5, range 92–99;
  hard races mean 97, previously 93 and 85–97), to compete on the Street
  Kings leaderboard's average-speed tiebreak. Other players' averages show
  the game accepts accuracy above 97.

### Removed
- Arena Auto-Attack, with its popup page, in-page toggle, boss threshold
  and "Arena Auto Stopped" notification. It won 16 of 38 fights and never
  fought a boss, because every boss is quoted under its 50% threshold. Its
  old settings are cleared on update.
- The Arena Boss Odds badge, replaced by the Fight Advisor.

### Fixed
- The Arena reminder no longer goes silent after the daily reset. The
  game's "Open The Gates" screen for a new day's first page was being read
  as "today's pages are done".

## [0.31.2] - 2026-09-23

### Fixed
- Pet Courier no longer loops when the daily smuggling profit cap is
  reached. Before, landed cargo that couldn't be collected re-armed the
  return check every 2 seconds, and each failed `v2_offload_all` ended with
  a deposit of all cash on hand. For 3.5 hours on 2026-09-22 (2,897 rejected
  offloads), every manual bank withdrawal was deposited straight back within
  seconds. Collecting now stops when the panel shows the game's own
  "Cap reached" label, or on the server's "Daily profit cap reached"
  rejection if the label can't be read. The cargo is collected by the hourly
  check just after the reset (23:00 UTC). The $1,000 cap buffer now applies
  only to buying new cargo.
- Pet Courier now deposits only when the run itself put cash on hand:
  cargo was collected, or cash was withdrawn to fund cargo (the leftover is
  banked back whether or not the launch worked). Failed, empty or capped
  runs leave the player's own cash alone.

### Changed
- A safeguard against stuck automation loops. If the same request gets the
  same rejection 6 times within 10 minutes, the feature that sent it pauses
  until the player resumes it, and other features keep running. Pet Courier
  turns off auto-watch with a notification. Arena, Street Intel, Career,
  Crimes Auto and the stock market poller pause. That includes their
  best-effort end-of-run deposits, which used to only log the error. The
  limit comes from four weeks of archived traffic: normal play never went
  above 4, and replaying the rule fired only on the two real loops (the cap
  loop above, and "Bank is full!" 46 times in a row on 2026-09-03). Counts
  are kept per feature for shared bank requests and survive the background
  script being suspended. These pauses aren't reported as the game changing
  its response format.

## [0.31.1] - 2026-09-22

### Fixed
- Crimes Auto's bail and bribe handling now withdraws from the bank when
  cash on hand falls short, instead of pausing the automation outright.
  Previously a heat-capped bribe or a bail while short on cash would
  immediately disable Auto-Run with a "could not bribe"/"could not bail"
  notification even though the account had enough total funds (cash +
  bank) to cover it. Both actions now parse the exact amount needed from
  the game's own rejection message, withdraw just the shortfall, and retry
  once before falling back to pausing.

## [0.31.0] - 2026-09-21

### Added
- Street Racing's in-page panel now badges any race whose current win odds
  are below 100% ("⚠ 70% odds") — confirmed real via archive analysis that
  this tracks weather (rainy/snowy conditions can drop a race from a
  guaranteed win to as low as 59%) and can flip more than once a day as
  weather changes, not a fixed per-race difficulty.
- "Race All Unlocked" and a single race's own "Run All" now skip
  weather-affected races by default, with a per-run checkbox in the confirm
  dialog (unchecked every time, never persisted) to include them anyway —
  naming exactly which races and current odds would be added. The batch
  summary lists anything skipped this way by name so it's never silent.

### Changed
- Street Racing's `STREET_RACING_ACCURACY_MEAN` moves from 91 to 93,
  matching a recent 8-race manual session's own mean at the account owner's
  direction — see `verification/street-racing/README.md`'s 2026-09-21 entry
  for how this compares to the broader multi-week trend it's set above.

## [0.30.0] - 2026-09-20

### Added
- Street Racing automation now models a separate, tighter, higher accuracy
  distribution for "hard" races — ones where the race catalog's own
  `odds_pct` is below 100%. On those races `accuracy` isn't just a cash-bonus
  multiplier, it can be the literal difference between winning and losing
  (confirmed real: `win_chance` derives from `base_chance` plus up to
  `(accuracy-50)*0.1` points from `accuracy`), so a real player naturally
  focusing harder when the win isn't already guaranteed is modeled instead of
  sampling from the same general-purpose distribution used for guaranteed
  wins.

### Changed
- Street Racing's general `accuracy` distribution (`STREET_RACING_ACCURACY_MEAN`
  and `_MAX`) has been re-tuned against a much larger verified sample of real
  manual play — 149 real `attempt_race` calls across six weeks, not the
  23-sample fit (and later a single anecdotal data point) it was previously
  based on. `MEAN` moves from 92 to 91 and `MAX` from 98 to 97, both now
  matching the account's actual observed plateau and all-time high rather
  than overshooting them. See `verification/street-racing/` for the
  re-runnable check behind this.

## [0.29.1] - 2026-09-20

### Fixed
- Street Intel Auto-Attempt no longer stops itself over an ordinary,
  expected rejection. Confirmed real (seen more than once): the gap
  between scouting a candidate and actually attempting it is occasionally
  enough for that opportunity's own window to close, which the game
  reports as a plain `"This opportunity has expired."` rejection — not a
  broken response, but the automation's `attempt` handler treated any
  non-`ok:true` result as fully unrecognized and paused over it. The same
  applied to a stale-cooldown rejection ("Cooldown active...") that a
  prior incident had already documented but never actually special-cased.
  Both are now treated as an ordinary miss — logged, and retried on the
  normal 60-second cadence — while any genuinely unrecognized response
  still pauses exactly as before.

## [0.29.0] - 2026-09-19

### Added
- Pet Courier's status display now shows which destination is open this
  hour independently of whether any pets are idle. Previously that
  information only ever came from the "Send Every Courier" block, which
  goes silent about the destination entirely once no pets are idle — so a
  busy fleet always read as "no idle pets" with no way to tell whether a
  route was open at all. It's now read separately off the "Where You Can
  Send" ribbon (present on every check, regardless of idle-pet count) and
  shown as its own "Route" line, next to a separate "Dispatch" line for
  whether `v2_launch` can actually fire right now — two different
  questions that used to be shown as one.

### Changed
- Renamed the internal `'skipped-no-idle-pets'` status to `'no-idle-pets'`.
  The old name was a leftover from the pre-rewrite design that genuinely
  skipped checking when it had no idle pet to draft with; the current
  design always checks the live panel every cycle, so nothing is ever
  actually skipped anymore.

## [0.28.2] - 2026-09-19

### Fixed
- Pet Courier's background destination watch no longer freezes on a stale
  "locked" or "unknown" reading. The panel's own "why can't I send" message
  has an icon between its opening tag and the actual text
  (`<i class="fa-solid fa-circle-info"></i>` before the message), which the
  parser never accounted for — every real reading silently fell through to
  an unrecognized state that the watch deliberately never overwrites its
  last known verdict for, so it could get stuck reporting a destination as
  locked long after it had actually opened. Confirmed by running the parser
  directly against real captured panel responses: every "off" reading came
  back misclassified before this fix, correctly resolved after it.
- A landed pet with nothing else in flight could sit uncollected
  indefinitely (or for however long it took some *other*, unrelated pet to
  separately land) — the return-check alarm was scheduled purely off the
  next inbound pet's own arrival time, with no path to check again sooner
  just because cargo was already waiting. Confirmed real: one pet sat ready
  to collect for 3.5 minutes before an unrelated pet's landing happened to
  trigger the check that finally swept it up. Auto-offload now forces a
  near-immediate recheck whenever something is sitting ready to collect.
- Fixed a race where the hourly destination check and the pet-return check
  could both decide to act within the same moment, running two courier
  batches concurrently. Confirmed real: two identical dispatch requests for
  the same pet 203ms apart (one succeeded, the other rejected as "already
  out on a delivery"), and the losing run's own end-of-batch cash sweep
  racing the winner's the same way ("Invalid amount" from depositing cash
  that had just been swept by the other run). The unrecognized rejection
  from the losing run also incorrectly triggered the feature's own
  auto-disable safety net, turning off watch/dispatch/offload over what was
  really just a race, not a broken feature. Only one courier batch can now
  run at a time; a second trigger arriving mid-cycle is skipped outright
  instead of racing the first.
- The in-page courier panel's toggle switches could keep showing ON after
  the background silently turned everything off (e.g. from the
  auto-disable above, or a change made from the extension popup) — they
  were only ever set once when the panel opened and after the player's own
  clicks, with nothing watching for an external change. They now stay in
  sync with the popup's own toggles and with anything the background
  changes on its own.

## [0.28.1] - 2026-09-19

### Fixed
- Pet Courier's bulk dispatch (`v2_launch`) now sends idle couriers in
  batches of at most 10. Confirmed real (from the account's own request
  archive, both the account owner's own manual game-UI testing and this
  extension's automated dispatch): the game silently caps a single
  `v2_launch` call at 10 couriers — an 11th pet id in the same request is
  dropped with no error and no signal beyond the response's `sent` count not
  matching how many were submitted, regardless of how much cash is
  available. More than 10 idle pets now dispatch as multiple `v2_launch`
  calls in the same run, each re-checking the live panel immediately before
  it fires (so a mid-run destination rotation can't slip through), with the
  run summary reporting the combined total across every batch.

## [0.28.0] - 2026-09-19

### Added
- Pet Courier dispatch and offload now use the game's own new bulk actions
  (`v2_launch` for sending idle couriers, `v2_offload_all` for collecting
  arrived deliveries) instead of one request per pet or per shipment — a
  batch of idle couriers now dispatches in a single call instead of a
  per-pet draft→buy→load→depart sequence, and 2+ landed deliveries collect
  in one call instead of one at a time. The old per-shipment offload flow is
  kept only for the one case the bulk button doesn't cover: exactly one
  arrived delivery.
- The background destination-rotation watch no longer drafts and cancels a
  real shipment just to see whether a destination is open. It reads the same
  live "Send Every Courier" availability signal the bulk-send button itself
  is gated on, directly off the panel — no side effects, and a check now
  costs nothing extra since it reuses a fetch the watch was already making.

### Fixed
- The old destination-probe method (draft a shipment, read it, cancel it)
  was a real source of false "locked" verdicts: a stuck draft it created
  itself could get mistaken for a genuinely locked destination and cache
  that wrong answer for the rest of the hour. Reading the panel's own live
  availability signal instead removes this failure mode entirely.
- Auto-dispatch now re-reads live panel state immediately before sending,
  instead of acting on a snapshot that could have gone stale during an
  intervening funds check or bank withdrawal — closes a window where a
  destination rotating locked mid-run could otherwise reach the network as
  a request the real game UI would never offer.
- Restored recovery from a rare but confirmed real race where a second,
  concurrent browser session sweeps cash to the bank between this account's
  own withdrawal and its dispatch call — retries once with a fresh top-up
  instead of failing the whole run.
- Career Auto no longer silently vetoes Overtime for the rest of a job's
  automated run once it reaches Rank 2. Overtime eligibility was captured
  once at job-selection time and never rechecked, so any job picked before
  hitting Rank 2 could never use Overtime afterward even with energy well
  over its cost — confirmed real: 80+ automated shifts, zero ever ran
  Overtime, while manual play used it freely. Overtime eligibility is now
  read live every cycle.

## [0.27.0] - 2026-09-18

### Added
- Career Auto's job picker now groups all 100 jobs by the game's own family
  tabs (Iron River Syndicate, Society for Balance & Prosperity, Kito-gumi,
  Viola, Volkskaya) and adds a search box to filter by name — previously a
  single flat list with no way to narrow it down.

### Fixed
- Career Auto no longer fires a shift while the account-wide "on break"
  cooldown is still active. The live cross-check meant to catch exactly
  this (added to stop shifts firing off stale tracked state) had a regex
  that never actually matched the real cooldown button — a clock icon sits
  between the button tag and the countdown span that the pattern didn't
  account for — so it silently returned "no cooldown" 100% of the time
  since the day it shipped. Confirmed against a real archive: 0/103 matches
  before the fix, 103/103 after. This is what let toggling Auto-Run on, or
  switching jobs, fire an immediate attempt mid-cooldown instead of waiting
  for it to clear.

## [0.26.2] - 2026-09-18

### Fixed
- Arena Auto-Attack (and its passive "page ready" reminder) no longer treats
  today's 6-page allotment being fully used as "a page is ready." Previously,
  once the game's own daily cap was hit, a missing "next page" countdown was
  read the same as "timer expired, ready to open" — which, on the automation
  side, called `open_next_page` in a state the real game UI provides no
  button for at all (confirmed from a real `{ok:false,"error":"No more pages
  today."}` rejection), then treated that rejection as an unrecognized
  response and hard-stopped Auto-Attack, requiring a manual re-enable the
  next day. The passive reminder had the same bug, firing a false "page
  ready" notification. Now detected directly from the game's own "final
  summons of the day" banner, so nothing is sent at all once it shows.

### Added
- The Arena overlay now has its own "Notify: page ready" toggle, synced live
  with the same setting under Settings → Notifications — no need to leave
  the Arena page to change it.

## [0.26.1] - 2026-09-18

### Fixed
- Street Racing automation now forwards `can_race`'s `run_token` on the
  following `attempt_race` call. Without it, the server silently discarded
  the submitted mini-game accuracy and fell back to a neutral value on every
  automated race — invisible on the 100%-base-chance races run so far, but a
  real loss of win-chance bonus on any race with a real base chance under
  100% (e.g. the family-challenge races).

## [0.26.0] - 2026-09-17

### Added
- Arena Auto-Attack: fully automates the Arena page loop — fights every
  regular opponent (riskiest first, so a late loss can't wipe out a pot
  built from earlier wins), attacks the boss only when its own real,
  server-computed win% clears a player-set threshold (default 50%, editable),
  banks the page, and schedules the next check for exactly when the
  following page unlocks. A passive "page ready" notification keeps working
  even with automation switched off, so it's useful on its own. Ships with
  both an in-page status overlay (toggle, threshold, last page, right on the
  Arena page) and a full settings page in the popup, kept in sync. Off by
  default, like every automated feature in this extension.
- Arena Boss Odds: badges the boss's card with its real win % whenever you
  open a page yourself — the game already computes this number, it just
  never shows it in the UI. On by default under Settings → Page Features.
- Achievement Tracker: a small chip on 28 pages so far showing only the
  achievement lines relevant to that page — current tier, progress to the
  next one, and a Claim button the moment a line is ready.
- Garage & Dealership Bulk Tools: a floating panel for buying vehicles in
  bulk (with total cost shown up front), stripping parts from multiple
  vehicles at once, deleting multiple stripped bodies, and auto-fitting
  spare parts into empty vehicles — all confirmed with exact cost before
  running, with live progress while running. Vehicles marked "Do Not Touch"
  (and the active vehicle, protected by the game itself) are skipped.

### Fixed
- Garage bulk delete row now shows the actual number of parts fitted on a
  protected or active vehicle instead of always labeling it "fully
  stripped."
- Arena Auto-Attack: a `chrome.alarms` quirk (an alarm occasionally firing
  twice after the service worker's been dormant) could cause two overlapping
  automation cycles to attack the same opponent twice; a concurrency guard
  now makes a second overlapping trigger a no-op.
- Arena Auto-Attack: a page whose last fight was a genuine loss (which
  zeroes the pot) no longer gets treated as a systemic failure that disables
  the whole feature — "nothing to bank" is now recognized as the expected
  outcome it is.
- Arena Auto-Attack: a page fully fought (including the boss) but never
  banked could previously get skipped past into opening the next page,
  abandoning a real unbanked pot; the runner now also checks the page's own
  pot-banner state before ever opening the next page.
- Arena Auto-Attack now logs each attack and the boss fight as it happens,
  instead of only writing a result once a full page cycle finishes
  successfully — a partial or interrupted cycle now shows what it actually
  did rather than looking like nothing happened.

## [0.25.0] - 2026-09-15

### Added
- Item Market: a Price Advisor on the "List an Item for Sale" form. Every
  item in the sell grid is badged with how many units sold market-wide in
  the last 7 days, so which of your items would actually move is visible at
  a glance instead of needing to click through one at a time. Selecting an
  item shows a suggested per-unit price with a one-click "Use This" button —
  undercutting the cheapest currently-listed price by a few percent when one
  exists, capped near the 7-day average so a stale or inflated lone listing
  can't drag the suggestion up with it, or matching the 7-day average when
  nothing's currently listed. Says plainly when there isn't enough market
  data for a confident number rather than guessing.
- A "Sort: Best Sellers/wk" toggle reorders the sell grid by that same
  weekly-sales figure, and a "Hide Consumables" toggle filters them out
  without needing to leave the "All" tab — both on the game's own live
  cards, not a separate view, and both persisted across visits.
- On by default under Settings → Page Features ("Item Market Price
  Advisor"), like the other in-page panels.

## [0.24.0] - 2026-09-15

### Added
- Fight Club: a "Recon" button on every target card in the list fetches the
  game's own pre-attack scouting read for that one player — win-odds
  percentage, threat level (Easy Pickings/Favorable/Even Match/Dangerous),
  and a gold-steal estimate — and badges the card with it. Deliberately one
  request per click rather than a batch scan of the whole visible list: a
  burst of 20-40 sequential scouting calls at a uniform pace is a request
  pattern no manual browsing session produces and would stand out in the
  game's own server logs, where a single click per target a player is
  actually considering does not.
- That same data now also surfaces automatically wherever the game's own
  client already fetches it — most usefully on the pre-fight "Target Recon"
  confirmation screen, where the game shows every other scouting field for
  free but hides the win-odds behind a "Want to know your odds? Buy Intel"
  prompt. Confirmed unrelated to the paid Intel feature: Intel's own response
  is a different, qualitative payload (threat bracket, stat comparisons,
  gear tier, family) with no odds number of its own — the free number was
  never actually behind that paywall.
- Shown in a small floating panel (collapsed to a badge, same shape as the
  Street Racing panel) on both the target list and the pre-fight
  confirmation screen. On by default under Settings → Page Features
  ("Fight Club Recon"), like the other in-page panels.

## [0.23.0] - 2026-09-14

### Added
- Street Racing: a floating in-page overlay on the Racing page listing every
  race with a Run button, so you can clear the day's attempts without
  playing the timing mini-game. The submitted accuracy and the wait before
  each result are both sampled from this account's own real historical
  spread — never maxed out or instant — with a live progress bar (and
  countdown) showing the actual wait, correctly resynced if you navigate
  away mid-race and come back.
- "Race All Unlocked" and a per-race "Run All" button burn through every
  remaining attempt (not just one per race) with a confirmation step, live
  per-attempt progress, a "stop after this race" control, and a finishing
  summary — refreshing from the server first so it never re-runs an attempt
  already spent today, and stopping the whole batch (not just skipping) on
  a systemic rejection like being jailed or hospitalized.
- Family Challenges are now correctly locked to whichever family you picked
  for the week, matching the game's own "Not Your Family" rule — previously
  every family race looked equally runnable to this feature regardless of
  your weekly pick. A status line shows who you're riding for and this
  week's Favor progress.
- Cash is swept into the bank after every race attempt, same as Street
  Intel and Pet Couriers, so a win doesn't sit exposed to a mugging.
- On by default under Settings → Page Features, like the other in-page
  panels.

## [0.22.0] - 2026-09-12

### Added
- Street Intel: a floating in-page status panel, same shape as the Pet
  Courier panel — collapsed, it shows today's earnings at a glance;
  expanded, it adds the Auto-Attempt toggle, today's attempts/earnings, the
  last result, and a live countdown to the next check. Stays in sync with
  the popup's own Street Intel Auto view via `chrome.storage`, so a change
  from either surface (or the background auto-runner itself) shows up on
  both immediately. Toggle it off under Settings → Page Features if you
  don't want it (on by default, matching the other in-page panels).

## [0.21.1] - 2026-09-12

### Fixed
- Pet Couriers auto-watch: an interruption (jailed/hospitalized) that landed
  right as the machine went to sleep for an extended period could leave its
  rescheduled alarm sitting overdue indefinitely — `chrome.alarms` persist
  across sleep, but redelivery of one that's already due isn't guaranteed
  promptly on wake. A shipment left stranded mid-load from the original
  interruption blocks every other pet from drafting anything, so the whole
  feature stayed fully stuck until the player happened to reopen the panel by
  hand. `init()` (which already runs on every service-worker wake) now
  detects an overdue alarm and force re-arms it a few seconds out, making
  wake itself the trigger to catch up. Also aligned two of the dest-poll
  cycle's transient-fetch-failure retries from up to an hour to 60 seconds,
  matching the return-alarm's own retry — the slow path made this exact
  wake-up window worse if the first post-wake check hit a transient failure.

## [0.21.0] - 2026-09-09

### Added
- A persistent sidebar UI alongside the existing popup, sharing the same
  Preact app and views (`src/sidebar/`). The popup stays the default
  toolbar-click target on both browsers; the sidebar is opened separately —
  via Chrome's side panel picker (`side_panel.default_path`) or Firefox's
  View → Sidebars menu (`sidebar_action`) — so the panel can stay open
  across page navigation instead of closing on every click-away.

## [0.20.1] - 2026-09-09

### Fixed
- Pet Couriers: a pet equipped as your Fight Club combat pet has no "Send"
  button on its Smuggling roster card, which the roster parsers read as "not
  a pet at all" rather than "not draftable right now" — so its cached
  roster entry never got refreshed while equipped, kept looking idle
  forever, and the automation (both the manual Run button and the
  background auto-dispatch/hourly probe) repeatedly tried and failed to
  draft it every cycle. Both parsers now fall back to the card's pin button
  for the pet's id when the draft button is missing, and record the game's
  own reason text (`PetRosterEntry.draftBlockedReason`) instead of dropping
  the card. The automation excludes any pet with that reason set from its
  idle pool up front and reports it as a clean skip instead of a wasted,
  failing draft request.
- Pet Couriers: turning off "Background Watch" on the in-page Smuggling
  panel greyed out the Auto-Dispatch/Auto-Offload toggles but left them
  showing their previous checked state indefinitely, instead of visibly
  flipping off. The panel wrote only `watchEnabled` and then immediately
  read storage back to pick up the background script's separate corrective
  write (which forces both off) — a cross-context race it reliably lost,
  since the background script hadn't even received the change event yet.
  It now computes and writes the fully-correct state itself in one call, so
  the toggles flip off in sync with the grey-out instead of needing a
  since-removed race with the background write to ever catch up.

## [0.20.0] - 2026-09-08

### Added
- Menagerie Assistant: a floating overlay on the Menagerie's Care tab listing
  every pet's banked "Stat Points Ready" against what its *next* Smuggling
  capacity/speed milestone actually costs — the two numbers previously only
  existed on two different pages, so checking meant switching tabs once per
  pet. Flags any pet whose banked points already cover the next milestone,
  and shows Feed/Train cooldown status per pet without needing to open each
  one individually. Reads the Smuggling page's own roster/milestone data
  (persisted opportunistically, same as the pet-courier automation already
  did for capacity/travel) rather than fetching anything itself, so the
  milestone numbers are "as of last seen," not always live — each row shows
  how long ago its data was captured. Read-only: it never allocates points
  on the player's behalf. New "Menagerie Assistant" toggle under Settings,
  on by default alongside the extension's other page overlays.
- `PetRosterEntry` (and both parsers that build it) now also capture each
  pet's training-milestone progress: current tier, points still needed for
  the next one, and the capacity/travel-time it unlocks — the data the new
  Menagerie Assistant is built on.
- `docs/pet-training.md`: documents the pet capacity/training mechanic in
  full, reverse-engineered from real archive captures — Feed/Train only earn
  a spendable Pet Points balance; nothing changes until those points are
  manually allocated into STR/DEF/AGI/DEX on the Care tab, and not every
  milestone raises capacity (some tiers only cut travel time).

## [0.19.0] - 2026-09-07

### Removed
- Removed the "Trade Assistant" feature entirely — the pre-v2 hand-carry
  trading assistant (buy/sell tracking, the Overview/Market/Calculator/
  Analytics/Risk DB tabs, customs-raid risk tracking, and the background
  market-price poller). It had been dead since the game's 2026-08-11 v2
  upgrade replaced hand-carry trading with the pet-courier system: border
  seizure no longer happens on pet shipments, and the price-tracking poller
  was silently hitting a dead endpoint on every cycle. Removed along with it:
  the "Customs Raid" and "Sell Opportunity" notification toggles, and their
  underlying storage/database tables.

### Changed
- Renamed the `tradeAssistant` code module (background, content, and its
  smuggling-panel/regex adapters) to `smuggling`, now that it's solely the
  Pet Courier system's home rather than a mix of the old and new trading
  models.
- The "You have arrived" travel notification is unchanged and still fires for
  any in-game travel — only the old trade-cost accounting bundled into it,
  which had no reader left, was removed.

## [0.18.0] - 2026-09-07

### Added
- Pet Couriers: added a "Background Watch" master switch for the auto-watch
  system's background detection (the hourly destination-rotation probe and
  the pet-return tracking alarm), separate from Auto-Dispatch and
  Auto-Offload. Previously this detection ran unconditionally with no way to
  turn it off; it's now off by default like every other auto feature, and
  turning it off forces Auto-Dispatch/Auto-Offload off too, since neither has
  any trigger to act without it. Both the in-page panel and the popup show
  the new toggle and gray out the two action toggles while watch is off.

### Fixed
- Pet Couriers: the popup home screen's status line for the courier system
  no longer reports "Off" while background watch is actually running with
  both action toggles off — it now shows "Watching" for that state, reserving
  "Off" for when the master watch switch itself is off.

## [0.17.0] - 2026-09-07

### Added
- Street Intel: opportunity cards now show estimated odds for approaches you
  haven't scouted, computed from the scout's revealed seed and shared
  modifiers via a formula verified against real game data. This includes Go
  Blind dialogs, which never reveal any real numbers at all — those get
  their own "FF Best Guess" badge and fall back to risk-tier band averages
  when there's no scouted number anywhere on the card to derive from.
- Street Intel: added a three-way badge system that separates "highest real
  number on the card" from "what you should actually pick". A hidden
  approach estimating higher than the real winner is tagged "FF Best Guess"
  instead of leaving the real winner's "FF Best Odds" badge unchallenged; a
  real winner confirmed as the single best approach on the card by the
  formula's own reckoning gets an upgraded "FF Confirmed" badge.
- Street Intel Auto: added an `oddsMode` setting. 'revealed' (default,
  matches prior behavior) ranks only approaches the scout gave real numbers
  for; 'computed' also scores every hidden approach on the card via the same
  formula and lets a hidden approach win the ranking and be attempted
  directly. Existing installs keep the 'revealed' default on upgrade.
- Street Intel Auto: reworked the complication-choice fallback to use real
  historical win rates per choice instead of comparing against a same-card
  "second approach", adapting to a 2026-09-06 game change where scouting now
  reveals only one (rarely two) approach's odds per call instead of all of
  them at once.

### Fixed
- Street Intel: fixed a stale-seed race where a card's annotated odds could
  keep showing an earlier scout's numbers after a fresh scout replaced them.
- Street Intel: fixed the "Best Odds"/"Best Guess" badges disappearing under
  normal use — a synchronous class removal in the page-refresh path raced a
  slower async re-add and usually won, so the badge either never reappeared
  or vanished again on the next page-timer-driven refresh.
- Street Intel: fixed odds annotation being skipped entirely on Go Blind
  dialogs, which don't render the CSS hook the annotator was matching
  against.

## [0.16.1] - 2026-09-06

### Added
- Crimes Auto: the popup tab now shows a live "Next Check" countdown (clock
  time plus a ticking countdown), the same way Career Auto and Street Intel
  Auto already show their own next scheduled run. Previously there was no
  visibility into when the runner would try again — whether it was waiting
  on Nerve to regenerate, a jail/hospital release, or the plain fallback
  poll — this reads the real scheduled alarm directly, since there's no
  single tracked "next eligible" value the way Career Auto's cooldown has.

## [0.16.0] - 2026-09-06

### Added
- Crimes Auto: new automation for Crime Alley. Reads the live crime panel
  and always targets whichever crime in your current district isn't
  Mastered yet, one at a time, in the order the page lists them, so a
  district's crimes get worked through the same way a player grinding by
  hand would rather than round-robining across all of them at once. Pre-checks
  Nerve against the account's own `stats.php` regen timer before ever
  attempting a crime, so it waits for the exact moment enough Nerve should
  be available instead of blind-polling and letting the game reject the
  attempt. Pays bail immediately if a bust lands you in jail, and pays the
  heat-cap bribe immediately if "the streets are too hot to work" — both are
  cheap next to what a crime pays. Automatically disables itself and
  notifies once every crime in the current district reaches Mastered, so
  you know to go challenge the boss. Includes a "Check Now" button in the
  popup to force an immediate recheck (e.g. after manually using a Nerve
  consumable, which the scheduled wait has no way to notice on its own).

### Fixed
- Pet Couriers: fixed a false "locked" destination reading. The hourly
  auto-watch probe drafts a shipment just to read the destination list, but
  if a stuck `'drafting'` shipment (left over from an interrupted cycle, or
  another concurrent one) was already blocking new drafts, the probe's own
  draft call got rejected with "You already have a delivery being loaded."
  — and that rejection was being cached as a confident "locked" verdict for
  the rest of the rotation hour, even though the destination itself was
  never actually seen. The probe now cleans up any stuck draft first (the
  same cleanup a manual Run already does), and treats a draft failure or an
  unreadable panel as inconclusive rather than caching it as "locked".

## [0.15.4] - 2026-09-01

### Fixed
- Street Intel Auto: stopped a spurious "Not enough stamina!" pause that
  could hit even when the chosen opportunity looked affordable. A cycle that
  scouts more than one candidate spends real stamina on each scout call, but
  the affordability check for an earlier candidate was only measured against
  the stamina spent *up to that point* — so a later candidate's scout cost in
  the same cycle wasn't accounted for by the time the top pick's attempt
  actually fired. The check now runs once, after all of that cycle's
  scouting is done, against the true remaining stamina, and falls through to
  the next-best-EV candidate if the top pick no longer fits.

## [0.15.3] - 2026-08-30

### Fixed
- Pet Couriers: turning auto-offload on now immediately checks for a pet
  that already landed while it was off. The return alarm that drives
  offloading only stays armed while a pet is still in flight — it gets
  cleared once nothing is `'moving'` — so a pet that landed before the
  toggle was flipped on had nothing left to notice it, and previously only
  appeared to get picked up by an unrelated pet's own dispatch/return cycle.
- Pet Couriers: turning auto-dispatch back on now forces a fresh destination
  probe instead of re-serving a cached verdict from earlier in the same
  rotation hour. A `'locked'` verdict from an earlier check was being reused
  as-is on every subsequent toggle, so re-enabling dispatch after a
  suspected-wrong "locked" reading did nothing — the toggle now doubles as a
  manual recheck, since the panel had no dedicated affordance for that.

## [0.15.2] - 2026-08-29

### Fixed
- Pet Couriers: an auto-dispatched run now shows the same live step-by-step
  breakdown a manual Run does. The panel's progress listener only rendered
  when a manual button click had set `activeAction`, so an auto-triggered
  run's own progress messages were silently discarded even though the
  background was already sending them. Both paths now share one
  message-driven mechanism.
- Pet Couriers: the "sent" notification now fires after the "En route" list
  is actually updated, not before — previously the notification could arrive
  several seconds ahead of the panel having anything new to show. The
  panel's own auto-refresh on completion also gets one follow-up refresh a
  couple seconds later, since the `finished` signal itself still arrives
  slightly ahead of that data (confirmed via a background-flow simulation,
  not just read from the code).

## [0.15.1] - 2026-08-29

### Fixed
- Pet Couriers: a genuine unrecognized-response error now disables both
  auto-offload and auto-dispatch, not just dispatch — both alarms already
  get cleared on this path, so leaving one toggle showing "on" misrepresented
  it as still active.
- Pet Couriers: the in-page panel's toggles now refresh the status display
  immediately on change, and toggling auto-dispatch on schedules a follow-up
  refresh a few seconds later to catch the background's own immediate check
  — previously the display could sit showing pre-toggle data for up to ~30s
  (whatever was left of the panel's unrelated periodic refresh) with no
  indication anything had happened.
- Pet Couriers: swapped the toggle order (Auto-Dispatch before Auto-Offload)
  in both the in-page panel and the popup page, matching the logical flow of
  sending pets before collecting their cargo.

## [0.15.0] - 2026-08-29

### Added
- Pet Couriers: a popup page (Home → Pet Couriers) showing the same live
  watch status the in-page panel does — destination state, next check, pets
  en route, last run — plus both auto toggles, reachable without being on
  the smuggling page. Opening it clears the icon badge, and the Home
  screen's own Pet Couriers row now shows the same count the badge does
  rather than leaving it a mystery until you dig in.

### Fixed
- Pet Couriers: auto-offload and auto-dispatch are now independent toggles —
  offload had no toggle at all (always ran unconditionally), inconsistent
  with this system's own convention that any automated action can be turned
  off on its own. Both default off. The panel's checkbox is also now the
  same toggle-switch styling used everywhere else in the app.
- `npm run preflight` now hard-fails if `package.json` and `manifest.json`
  disagree on version, and reminds (non-blocking) of the versioning
  convention: minor bump for a new feature, patch bump for a fix.

## [0.14.0] - 2026-08-29

### Added
- Pet Couriers: an auto-watch that detects when a smuggling destination opens
  (aligned to the confirmed hourly rotation, and re-checked the moment a pet
  lands if no destination had been confirmed yet this hour) and, when
  auto-dispatch is enabled from the in-page panel, sends idle pets out
  automatically. Includes a live status readout (destination state, next
  check, pets en route) and notifications for a freshly-opened destination or
  a completed auto-dispatch — kept to once per opened window rather than once
  per pet, so a returning pet redispatched into an already-known-open
  destination doesn't re-notify.

### Fixed
- `SystemicActionError`: a rejection caused by being jailed/hospitalized/
  travelling right now (confirmed real: "You can't do that while
  hospitalized!") was misclassified the same as a genuinely unrecognized
  response shape, disabling Career Auto / Street Intel automation over a
  transient, recoverable condition instead of just rescheduling around it.
- Every `chrome.notifications.create` call used a bare relative `iconUrl`,
  which Chrome can't resolve on its own — notification icons were silently
  failing to load across every feature that fires one, not just Pet Couriers.
- Pet Couriers auto-watch: the pet-return alarm didn't survive an extension
  reload while pets were still in flight, silently stranding them (never
  offloaded or redispatched) until unrelated activity happened to trigger a
  new check.

## [0.13.8] - 2026-08-28

### Added
- Stock Market Tracker: pause itself (and notify, repeating on every
  scheduled tick until resumed) after a poll response it doesn't recognize
  at all — distinct from an ordinary rejection (hospitalized, jailed, etc.),
  which still just retries on schedule with its real message shown.
- `npm run preflight` reminds (non-blocking) when CHANGELOG.md has no entry
  for the version about to be released.

### Fixed
- Stock Market Tracker: surface the game's actual rejection message (e.g.
  "You can't do that while hospitalized!") instead of a generic "poll
  returned an unexpected shape" for an ordinary, well-formed rejection.

## [0.13.7] - 2026-08-28

No functional changes (version bump only).

## [0.13.6] - 2026-08-28

### Added
- Stock Market Tracker: passively records price and rumor history in the
  background (with a one-time 30-day backfill) since the game itself only
  retains a fraction of what's needed to ever evaluate a trading strategy.

## [0.13.5] - 2026-08-28

### Added
- Real Estate Advisor: flags any property losing income to a vault too small
  for its revenue, with the exact upgrade level (and cost) to fix it.

## [0.13.4] - 2026-08-27

### Fixed
- Handle undefined cashToday with fallback to 0
- Correct overtime availability check using live panel data

## [0.13.3] - 2026-08-27

No functional changes (version bump only).

## [0.13.2] - 2026-08-27

### Added
- Add cashToday tracking to Career Auto and Street Intel

### Fixed
- Guard against duplicate concurrent runs from chrome.alarms double-firing
- Fix stale cooldown by fetching live panel state

## [0.13.1] - 2026-08-26

No functional changes (version bump only).

## [0.13.0] - 2026-08-26

### Added
- Add auto-attempt runner for Street Intel
- Add paused message and scouted candidate logging
- Add complication choice win/loss tracking
- Split complication tracking into direct and fallback buckets
- Implement EV-based candidate selection with concurrency guard

### Changed
- Replace ff-fc-captured with ff-auto-row class for repeatable text rows

### Fixed
- Clone response before returning to fix background request logging race
- Check cash balance before attempting deposit

## [0.12.1] - 2026-08-26

### Changed
- Remove courier tab from trade assistant
- Route courier progress updates to in-page panel via tab ID
- Extract SystemicActionError, postAction, and sleep to shared gameAction module

### Fixed
- Check destination availability before spending on pet cargo
- Fix buyContraband regex to handle additional args
- Handle cooldown state in career parser and add shifts today counter

## [0.12.0] - 2026-08-19

### Changed
- Remove debug console.log from smuggling panel parser

## [0.11.1] - 2026-08-19

No functional changes (version bump only).

## [0.11.0] - 2026-08-19

### Added
- Add pet courier automation for Smuggling V2
- Add shape-changed error kind to distinguish game format changes from auth errors
- Display known pets in courier panel
- Add in-page floating courier panel
- Broadcast live courier run progress and fix stash capacity handling
- Drain existing stash before buying and support mixed shipments
- Add offload-only courier action and cash deposit protection
- Add shared dollar range parser utility

### Fixed
- Adapt travel adapter to new /actions/travel_proto.php endpoint
- Detect stale session or CSRF errors to prevent repeated failures
- Remove broken smuggling panel parser and simplify URL matching
- Handle stuck shipments that block courier batch execution
- Parse cargo counts correctly and handle overflow state

## [0.10.4] - 2026-08-11

### Added
- Detect endpoint rewrites, and surface adapter breakage directly

### Fixed
- Require 400 observations before trusting "always present"

## [0.10.3] - 2026-08-10

No functional changes (version bump only).

## [0.10.2] - 2026-08-10

### Added
- Thin capture by policy, and budget the archive in bytes

### Changed
- Tag released versions, and tag automatically on release

## [0.10.1] - 2026-08-10

No functional changes (version bump only).

## [0.10.0] - 2026-08-10

### Fixed
- Detect structural change by vocabulary, not shape count

## [0.9.3] - 2026-08-10

### Added
- Calculate optimal cargo quantity based on risk vs margin
- Add local HTTP archive with endpoint shape index

### Changed
- Promote HTTP Archive to a top-level feature view

## [0.9.2] - 2026-08-07

### Fixed
- Correct profit calculation to include trip costs and handle multi-leg trades

## [0.9.1] - 2026-08-02

No functional changes (version bump only).

## [0.9.0] - 2026-08-02

### Fixed
- Correct title extraction from opportunity cards

## [0.8.0] - 2026-07-31

### Added
- Add Street Intel feature with opportunity notifications
- Add user-configurable toggles for Fight Club toolbar and Street Intel highlights

## [0.7.5] - 2026-07-30

### Added
- Add ROI percentage to sell opportunity notifications
- Add strength, defence, agility and dexterity stats to live display
- Add Fight Club stats tracking and popup view
- Persist sort/filter preferences in chrome.storage

## [0.7.4] - 2026-07-25

### Added
- Trigger immediate market poll on travel arrival

## [0.7.3] - 2026-07-25

### Fixed
- Prevent duplicate data from race conditions and duplicate message deliveries

## [0.7.2] - 2026-07-25

### Fixed
- Prevent duplicate open trades from phantom buy captures

## [0.7.1] - 2026-07-25

### Added
- Notify sell opportunity every cycle profitable

## [0.7.0] - 2026-07-25

### Added
- Add cross-client cargo reconciliation for mobile app trades

## [0.6.0] - 2026-07-25

### Added
- Add sell opportunity alerts and notification preferences

## [0.5.1] - 2026-07-23

### Fixed
- Correct network hook installation guard condition

## [0.5.0] - 2026-07-23

### Added
- Add SVG icon components and replace text icons

## [0.4.0] - 2026-07-23

### Added
- Add background market polling and risk database UI
- Track multiple bribes per trade and add data reset UI
- Add settings view with data export and reset functionality

## [0.3.4] - 2026-07-23

### Changed
- Upgrade console logging levels

## [0.3.3] - 2026-07-23

### Changed
- Align smuggling panel adapter with envelope pattern

## [0.3.2] - 2026-07-23

### Fixed
- Resolve relative URLs before path matching

## [0.3.1] - 2026-07-23

No functional changes (version bump only).

## [0.2.0] - 2026-07-23

### Added
- Add dashboard UI with trade history and loss tracking
- Add analytics tab with charts and risk observation tracking

## [0.1.0] - 2026-07-22

### Added
- Initial commit for The Fifth Family browser extension
- Add Firefox extension support with release workflow
