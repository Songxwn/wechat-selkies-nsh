// System notifications for the events the app can actually see. The WeChat
// window inside the web view is a remote desktop stream, so message arrival is
// not observable; what is observable is a page that failed to load (server
// down, certificate blocked, wrong password), and that is what is reported.
// Each alert also raises the tray icon's count, which is what makes it blink.

import { Notifications } from "nsh";
import {
  addAlert,
  alertCount,
  alertKeys,
  clearAlerts,
  removeAlert,
} from "../store/alerts";
import { isCertificateError } from "./tls";

/** Alerts are keyed per connection, so a retry replaces its own alert. */
const connectionKey = (id: string) => `connection:${id}`;

/** A short sentence for a web view error message. */
function reason(message: string): string {
  if (isCertificateError(message)) {
    return "证书不受信任，页面被拦截。回到控制台可改用 HTTP、在浏览器打开或导入受信任证书。";
  }
  if (/refused|unreachable|timeout|timed out|failed to connect|err_connection|err_name|network/i.test(message)) {
    return "无法连接服务器，请检查地址、端口和网络。";
  }
  const text = message.trim();
  return text === "" ? "页面无法加载。" : text.slice(0, 160);
}

/** The badge on the app's icon (the taskbar button on Windows). */
function setBadge(count: number): void {
  try {
    Notifications.setBadge(count);
  } catch (error) {
    console.warn("badge unavailable", error);
  }
}

/** Closes a shown notification, when the system has it. */
function closeNotification(key: string): void {
  try {
    Notifications.close(key);
  } catch {
    // Not every platform keeps notifications around to close.
  }
}

/** Asks for the permission once; the system answers with what it holds. */
let asked: Promise<boolean> | null = null;
function allowed(): Promise<boolean> {
  if (asked === null) {
    asked = Notifications.requestPermission()
      .then((result) => result === "granted")
      .catch(() => false);
  }
  return asked;
}

/** Shows a system notification and remembers it as an unread alert. */
function raise(key: string, title: string, body: string, silent: boolean): void {
  if (!addAlert({ key, title, body })) return; // this one is already unread
  setBadge(alertCount());
  void allowed().then((granted) => {
    if (!granted) return;
    return Notifications.show({ id: key, title, body, silent });
  }).catch((error) => console.warn("notification unavailable", error));
}

/** Reports a connection whose page failed to load. */
export function notifyConnectionFailure(
  connection: { id: string; name: string; url: string },
  message: string,
): void {
  const title = `连接失败：${connection.name}`;
  const body = `${reason(message)}（${connection.url}）`;
  raise(connectionKey(connection.id), title, body, false);
}

/** Forgets a connection's alert once its page loads again. */
export function clearConnectionFailure(connectionId: string): void {
  const key = connectionKey(connectionId);
  if (!removeAlert(key)) return;
  closeNotification(key);
  setBadge(alertCount());
}

/** Drops every alert: what a look at the window or a click on the tray does. */
export function dismissAlerts(): void {
  for (const key of alertKeys()) closeNotification(key);
  clearAlerts();
  setBadge(0);
}

/** A notification the user asks for, to see the tray icon blink. */
export function testNotification(): void {
  raise(
    "test",
    "WeChat Selkies",
    "通知正常：有新情况时这里会提示，托盘图标会闪烁。",
    false,
  );
}