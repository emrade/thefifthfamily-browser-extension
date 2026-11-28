# Buy Targets: keep a buy order on top until you have enough

Status: built 2026-11-28 (decisions below are the player's, from the planning
conversation the same day).

## What it does

For each consumable the player wants, they set **how many** and a **max price
each**. In the background, every 5 minutes, the extension:

1. keeps one game buy order for that item at the top of the order book, never
   above the max;
2. counts what arrives (order fills, and listing buys if that switch is on);
3. stops when the quantity is reached.

The master switch and the listing-buyer switch are **off by default**.

## Why buy orders, not listings

From the archive (exports 2026-11-04 → 11-28, 25 item-page snapshots, 9
consumables):

- Most cheap trades in an item's "Recent sales" are sellers filling buy orders.
  Proof: the player's own order (VIP Booster, 2026-11-07) was filled by another
  player ("FatRoX filled your buy order", 2 × $8M while listings were $10M+), and
  order IDs lose exactly the quantity sold at their price between snapshots
  (Recovery Shake #12315 45 → 44 with one sale at 401,102; #12752 1 → gone with
  one sale at 401,103).
- The game's own market script (`/assets/js/item_market_v2.js`, read 2026-11-28)
  says filling an order pays the seller **with no tax**, while a listing sale pays
  after 5% tax. Selling from the inventory offers only **the top order**
  (`top_order`); on the item page a seller can pick any order. So being on top is
  what gets fills.
- Genuinely cheap listings do appear, rarely (2 Adrenaline Shots at 3.5M on
  11-26 while the top order was 5.0M).

## Game rules this relies on (all checked)

| Rule | Source |
|---|---|
| Place: `POST /actions/item_market.php action=buy_order_create&item_id&quantity&price_per_unit` → "Buy order placed. $X escrowed from your bank." | player's real request 2026-11-28 00:19 UTC, and the game script |
| Cancel: `action=buy_order_cancel&order_id` → "Buy order cancelled. $X refunded to your bank." Full refund, no fee. | player's real request 2026-11-28 00:20 UTC |
| The place reply has no order ID; `GET item_market_v2.php?view=mine` lists your orders (`id, qty_total, qty, price, escrow, src, exp, item`) | archive |
| Orders last 7 days (exp − placed = 604,800 s) | archive + game script text |
| Price can't go under half the 7-day average (`item.median`) | game script text |
| Refunds over the bank cap land in **cash** | game script text |
| No "edit price" action exists: the game script only has create, cancel, fill | game script |
| Buying a listing: `action=buy&listing_id&qty` from **cash on hand**; buyer pays the listed price only (the 5% is the seller's) | archive (cash 1,000,000 → 0 on 11-27; "Sold!" notices show the seller's tax) |
| Item page: `GET item_market_v2.php?view=item&id=N` → `item` (`median`, `bid`, `low`), `listings`, `orders` (highest first, `mine` flag), `cash`, `bank` | archive |

The wiki has no item-market section (searched every section 2026-11-28).

## The price rule (player's decision)

`next` = the highest order that isn't ours (0 if none); `floor` = ceil(median / 2).

- **Outbid or tied** (`ours ≤ next`): move to `max(next + 1, floor)` if that is
  within the max.
- **On top**: drop to `max(next + 1, floor)` only when that is **at least 5%**
  cheaper than the current price (5% is per item, adjustable). Small gaps aren't
  worth a cancel and re-place.
- **Priced out** (`max(next + 1, floor) > max`): an existing order is left as it
  is and the target shows "priced out"; with no order yet, one is placed at the
  max.
- Quantity always follows what is still wanted: if listing buys or a change to the
  target leave the order too big or too small, it is re-placed for the right
  amount.

Re-pricing is cancel, then place, then read My Market for the new order ID.

## Listing buyer (own switch, off by default)

When on, listings at or below the max are bought (cheapest first, never more than
still wanted). For each: withdraw exactly the cost, buy, and if the buy fails put
the money back. Runs inside the shared cash hold (`holdCashOnHand`), which is now
one-holder-at-a-time, so Pet Courier (which withdraws only its shortfall and
spends whatever cash is on hand) can't spend this money, and no feature's
"deposit ALL" sweeps it mid-buy.

Every listing at or below the max is recorded whether the switch is on or not
(first seen, last seen, price, quantity), so the dashboard shows how often cheap
listings appear and how long they last.

## Safety

- One check at a time (`cycleInFlight`), one turn in the automation queue.
- Anything unexpected pauses the whole feature, records the reason in the stop
  log and notifies: an unrecognised page or reply, a rejection it doesn't know,
  our order disappearing without being filled or expiring (cancelled in the game
  by hand), "Not enough cash" twice on the same listing.
- "Not enough cash" straight after its own withdrawal gets one top-up and one
  retry (reads cash on hand, withdraws only the shortfall), the same recovery
  Pet Courier's cargo launch and Crimes Auto's bribe use: another browser
  session can bank the cash in between, which the shared hold can't prevent
  (Pet Courier, 2026-08-29). A second refusal stops the feature, like Crimes
  Auto, and the money goes back to the bank.
- Not enough in the bank for an order is an ordinary wait, not a pause.
- A cancel whose reply doesn't say the money went to the bank (bank cap) is
  followed by a deposit once the new order has taken its money back out.
- Travelling, in jail or in hospital: each check reads the live status first
  and sends the market nothing; it looks again when that ends (or within one
  interval). Not a stop: targets set while away are handled on the first check
  after. If the market refuses anyway ("You can't use the market while
  travelling!", real 2026-11-29, which `postAction`'s shared "can't do that
  while" check doesn't match), that's a wait too. No answer: try again next
  interval. The Dashboard and the card say why it's waiting.

## What happens to orders

- **Target removed**: its order is cancelled (also when the master switch is off).
- **Target paused** or **master switch off**: orders stay in the game as they
  are; nothing manages them. The UI says so.
- **Target reached**: any order left is cancelled.

## Where it shows

- Item page (consumables): a card under the Buy / Sell buttons to set the
  quantity and max, with the top order, 7-day price, cheapest listing and the
  target's progress.
- My Market tab: a "Buy targets" list.
- Dashboard → Automations → Buy Targets: switches, targets, spend and units over a
  chosen period, money held in orders, average price paid against the 7-day
  price, cheap listings seen, and the full log.

## Not settled yet

- Who wins a tie at the same price (treated as outbid).
- Whether market actions are refused while jailed or in hospital (travelling is:
  "You can't use the market while travelling!"). Both are skipped anyway.
