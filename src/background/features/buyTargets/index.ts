import { ALARM_NAMES, STORAGE_KEYS } from '@/shared/constants';
import { LOG_PREFIX } from '@/shared/log';
import { storage } from '@/shared/storage';
import { onConfigChanged } from './runner';

export { handleAlarm, runCheck } from './runner';

/** Any change to the targets or switches (item-page card, Dashboard, or the
 *  runner pausing itself) gets a check a few seconds later. With the switch
 *  off that check only cancels the orders of removed targets. */
function watchConfigChanges(): void {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !(STORAGE_KEYS.BUY_TARGETS_CONFIG in changes)) return;
    onConfigChanged();
  });
}

/** Alarms don't survive a background restart: re-arm one if the feature is
 *  on and none is set. */
async function ensureScheduled(): Promise<void> {
  const config = await storage.getBuyTargetsConfig();
  if (!config.enabled) return;
  if (await chrome.alarms.get(ALARM_NAMES.BUY_TARGETS)) return;
  onConfigChanged();
}

export function init(): void {
  watchConfigChanges();
  ensureScheduled().catch((err) => console.error(LOG_PREFIX, 'buyTargets ensureScheduled failed', err));
}
