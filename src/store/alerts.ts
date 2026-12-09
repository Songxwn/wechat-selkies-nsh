// The alerts the app is holding the user's attention for: one per connection
// that failed, until the user dismisses them. They make the tray icon blink and
// light the badge while they are unread; the blinking stops when the console is
// opened from the tray or the alerts are dismissed, not merely because the
// window happens to have the focus (a tray menu hands it back, which used to
// stop the blinking the moment it started).

import { signal } from "nsh";

export interface Alert {
  /** Stable identity: a connection's alert replaces its earlier one. */
  key: string;
  title: string;
  body: string;
}

const alerts = signal<Alert[]>([]);
const attention = signal(true);
const blocked = signal(false);

/** The unread alerts, oldest first (tracked where it is read). */
export const pendingAlerts = () => alerts();

/** How many alerts are unread. */
export const alertCount = () => alerts().length;

/** Whether the tray icon should blink: alerts the user has not looked at yet. */
export const alertsBlinking = () => attention() && alerts().length > 0;

/** Their keys, for closing the system notifications shown for them. */
export const alertKeys = () => alerts().map((alert) => alert.key);

/** Whether the system refused to show notifications (the console says so). */
export const notificationsBlocked = () => blocked();

/** Records that the system took no notification, or takes them again. */
export function setNotificationsBlocked(value: boolean): void {
  if (blocked() !== value) blocked.set(value);
}

/** Adds an alert, unless one with the same key is already unread. */
export function addAlert(alert: Alert): boolean {
  if (alerts().some((item) => item.key === alert.key)) return false;
  alerts.set([...alerts(), alert]);
  attention.set(true);
  return true;
}

/** Makes the tray icon blink again for alerts that are still unread. */
export function blinkAlerts(): void {
  if (alerts().length > 0) attention.set(true);
}

/** Removes one alert; false when it was not there. */
export function removeAlert(key: string): boolean {
  const list = alerts();
  const next = list.filter((item) => item.key !== key);
  if (next.length === list.length) return false;
  alerts.set(next);
  return true;
}

/** The console came forward: stop blinking, but keep the alerts to be read. */
export function calmAlerts(): void {
  if (attention()) attention.set(false);
}

/** Forgets every alert (the tray icon stops blinking and its menu drops them). */
export function clearAlerts(): void {
  if (alerts().length > 0) alerts.set([]);
}