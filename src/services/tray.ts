// The tray icon: it shows the app while its window is hidden, its tooltip and
// menu report the state, and it blinks (alternating with the filled icon)
// while an alert is unread. Looking at the console calms the blinking; the
// alerts stay listed there until they are dismissed.

import { cleanup, effect, Notifications } from "nsh";
import { type MenuItem, currentWindow, Tray, Window } from "nsh/desktop";
import trayIcon from "../../assets/tray.svg";
import trayAlertIcon from "../../assets/tray-alert.svg";
import { alertCount, alertsBlinking, calmAlerts } from "../store/alerts";
import { allConnections } from "../store/connections";
import { refreshAll } from "../store/refresh";
import { dismissAlerts, testNotification } from "./notifications";

/** Brings the console forward; the alerts stay until they are dismissed. */
export function showConsole(): void {
  const win = Window.get("main");
  if (win) {
    win.show();
    win.focus();
  }
  calmAlerts();
}

/**
 * Installs the tray icon for the app's lifetime. Called once from the app
 * component: the effect belongs to it, so the icon goes with the app.
 */
export function installTray(): void {
  // A press on the close button hides the window instead of ending the app,
  // so the pages keep running (and can still be watched from the tray).
  // `currentWindow()` is the window this component renders in: it exists even
  // on the first render, where `Window.get("main")` may not yet.
  const win = currentWindow();
  if (win) {
    win.set({ closeOnPress: false });
    win.on("closePress", () => win.hide());
    // No `focusChange` listener: a tray menu hands the focus back to the
    // window, which used to calm the blinking the moment it started. The
    // blinking stops when the console is opened from the tray instead.
  }

  const offPress = Notifications.on("press", () => showConsole());
  cleanup(() => offPress());

  effect(() => {
    const count = alertCount();
    const blinking = alertsBlinking();
    const total = allConnections().length;
    const tooltip =
      total === 0
        ? "WeChat Selkies"
        : `WeChat Selkies · ${total} 个连接${count === 0 ? "" : ` · ${count} 条提醒`}`;

    const menu: MenuItem[] = [
      { label: "显示控制台", onSelect: showConsole },
      { label: "全部刷新", onSelect: refreshAll },
      { label: "测试通知", onSelect: testNotification },
    ];
    if (count > 0) menu.push({ label: `清除 ${count} 条提醒`, onSelect: dismissAlerts });
    menu.push({ type: "separator" });
    menu.push({ role: "quit" });

    Tray.set({
      icon: count > 0 ? trayAlertIcon : trayIcon,
      tooltip,
      menu,
      onClick: showConsole,
    });
    if (!blinking) return;

    // Unread alerts: swap the icons so the icon blinks until it is looked at.
    let filled = false;
    const timer = setInterval(() => {
      filled = !filled;
      Tray.set({
        icon: filled ? trayAlertIcon : trayIcon,
        tooltip,
        menu,
        onClick: showConsole,
      });
    }, 700);
    return () => clearInterval(timer);
  });

  cleanup(() => Tray.set(null));
}