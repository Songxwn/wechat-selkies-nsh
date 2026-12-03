// The alerts the app is holding the user's attention for: one per connection
// that failed, until the user dismisses them. They make the tray icon blink and
// light the badge while they are unread; looking at the console calms the
// blinking but keeps the alerts, so the console can say what failed.

import { signal } from "nsh";

export interface Alert {
  /** Stable identity: a connection's alert replaces its earlier one. */
  key: string;
  title: string;
  body: string;
}

const alerts = signal<Alert[]>([]);
const attention = signal(true);

/** The unread alerts, oldest first (tracked where it is read). */
export const pendingAlerts = () => alerts();

/** How many alerts are unread. */
export const alertCount = () => alerts().length;

/** Whether the tray icon should blink: alerts the user has not looked at yet. */
export const alertsBlinking = () => attention() && alerts().length > 0;

/** Their keys, for closing the system notifications shown for them. */
export const alertKeys = () => alerts().map((alert) => alert.key);

/** Adds an alert, unless one with the same key is already unread. */
export function addAlert(alert: Alert): boolean {
  if (alerts().some((item) => item.key === alert.key)) return false;
  alerts.set([...alerts(), alert]);
  attention.set(true);
  return true;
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