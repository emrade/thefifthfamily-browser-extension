/**
 * Single registry of every notification type the extension can fire. Adding a new
 * notification anywhere in the codebase should only ever mean adding one entry here
 * and calling `notify(id, ...)` (see notify.ts) — the Settings toggle list and the
 * default-preferences object both derive from this array, so neither needs touching
 * by hand for a new notification to show up as a togglable setting.
 */
export const NOTIFICATION_DEFINITIONS = [
  {
    id: 'travelArrival',
    label: 'Travel Arrival',
    description: 'Notify when you land after traveling.',
  },
  {
    id: 'streetIntelOpportunity',
    label: 'Street Intel Opportunity',
    description: 'Notify when your cooldown clears and a medium-risk-or-better job is available.',
  },
  {
    id: 'careerAutoStopped',
    label: 'Career Auto Stopped',
    description: 'Notify when the career auto-runner stops itself, e.g. after getting fired.',
  },
  {
    id: 'careerGoalReached',
    label: 'Career Goal Reached',
    description: 'Notify when Career Auto earns a perk you set as a goal in the Career Auto Advisor tab, or when a goal has to wait for a higher level.',
  },
  {
    id: 'careerGoalsFinished',
    label: 'Career Goals All Done',
    description: 'Notify when the last Career Auto goal (Advisor tab) is done, then every 4 hours while Career Auto keeps running the last job, until you add a goal, pick a job or press Keep running.',
  },
  {
    id: 'streetIntelAutoStopped',
    label: 'Street Intel Auto Stopped',
    description: 'Notify when the Street Intel auto-runner stops itself after an unrecognized response.',
  },
  {
    id: 'stockMarketTrackerPaused',
    label: 'Stock Market Tracker Paused',
    description: 'Notify when the Stock Market Tracker stops itself after a response it doesn’t recognize, so it never keeps hitting the same unexplained behavior unattended.',
  },
  {
    id: 'courierDestinationOpen',
    label: 'Courier Destination Open',
    description: 'Notify when a smuggling destination opens up and auto-dispatch is off, so you know pets are ready to send.',
  },
  {
    id: 'courierAutoDispatched',
    label: 'Courier Auto-Dispatched',
    description: 'Notify when pet couriers were automatically sent out because a destination opened up.',
  },
  {
    id: 'courierAutoStopped',
    label: 'Courier Auto-Watch Stopped',
    description: 'Notify when the pet courier auto-watch stops itself after an unrecognized response.',
  },
  {
    id: 'goldRunStopped',
    label: 'Gold Run Paused or Finished',
    description: 'Notify when a Gold Run reaches the gold cap, or pauses because it needs you: top up Stamina, heal, travel, or check something unexpected.',
  },
  {
    id: 'crimesAutoDistrictMastered',
    label: 'Crimes Auto District Mastered',
    description: "Notify when every crime in the district you're in is Mastered (once per stay). Auto-Run keeps waiting and carries on when unfinished crimes show up.",
  },
  {
    id: 'crimesAutoStopped',
    label: 'Crimes Auto Stopped',
    description: 'Notify when the crimes auto-runner stops itself after an unrecognized response.',
  },
  {
    id: 'arenaPageUnlocked',
    label: 'Arena Page Reminder',
    description:
      'Notify when a new Arena page is ready to open, or when an opened page still has fights left, an unlocked boss, or an unbanked pot. Repeats every 15 minutes until the page is banked.',
  },
  {
    id: 'realEstateVaultFull',
    label: 'Real Estate Vaults Full',
    description:
      'Notify when property vaults earning at least a tenth of your hourly income are full and the rest is going to waste. Once per collection; checks the live vaults first, so a collection on another device cancels it.',
  },
  {
    id: 'buyTargetsStopped',
    label: 'Buy Targets Stopped',
    description: 'Notify when Buy Targets switches itself off after something unexpected (an unrecognised reply, or an order changed outside it).',
  },
  {
    id: 'buyTargetReached',
    label: 'Buy Target Reached',
    description: 'Notify when a buy target has everything you wanted, with what it cost in total.',
  },
  {
    id: 'buyTargetPricedOut',
    label: 'Buy Target Priced Out',
    description: 'Notify when the top buy order for a target goes above your max (once, until it’s back on top).',
  },
  {
    id: 'archiveExportReminder',
    label: 'HTTP Archive Export Reminder',
    description:
      'Notify when the requests you haven’t exported yet are filling the archive (it only holds about 2 days before the oldest are trimmed): once at half full, once when it’s urgent, and if rows were already lost. Click it to open the HTTP Archive and export.',
  },
  {
    id: 'realEstateAutoStopped',
    label: 'Real Estate Auto-Collect Stopped',
    description: 'Notify when Real Estate Auto-Collect stops itself after an unrecognized response, so you know to collect by hand.',
  },
] as const;

export type NotificationId = (typeof NOTIFICATION_DEFINITIONS)[number]['id'];

export type NotificationPreferences = Record<NotificationId, boolean>;

// Every notification is enabled by default (player request) — opt-out, not opt-in.
export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = Object.fromEntries(
  NOTIFICATION_DEFINITIONS.map((def) => [def.id, true]),
) as NotificationPreferences;
