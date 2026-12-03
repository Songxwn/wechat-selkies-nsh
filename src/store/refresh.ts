// The console's "刷新全部" counter, shared so the tray menu can trigger it too:
// every preview tile reloads when it changes.

import { signal } from "nsh";

const token = signal(0);

/** The counter the preview tiles watch (tracked where it is read). */
export const refreshToken = () => token();

/** Reloads every previewing tile. */
export function refreshAll(): void {
  token.set(token() + 1);
}