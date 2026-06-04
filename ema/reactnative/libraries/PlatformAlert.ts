/**
 * PlatformAlert / showAlert
 *
 * Cross-platform alert helper that prefers `window.alert` on web and falls
 * back to React Native's `Alert.alert` when available. When neither is
 * available it logs the message to the console.
 *
 * Usage:
 * - Call `showAlert(title, message?)` from UI code to present user-visible
 *   messages without needing to import platform-specific APIs.
 *
 * Intent:
 * - Simplify cross-platform notifications in small apps and demos where a
 *   heavy-weight notification system is unnecessary.
 *
 * Considerations:
 * - `window.alert` is synchronous; prefer platform-appropriate UI for
 *   production apps. This helper attempts to `require('react-native')`
 *   lazily to remain compatible with web bundlers.
 *
 * @packageDocumentation
 */
/**
 * showAlert
 *
 * Cross-platform helper that displays a simple alert. Prefers `window.alert`
 * on web, falls back to React Native's `Alert.alert`, and as a last resort
 * logs to the console.
 *
 * @param title - short title for the alert
 * @param message - optional detailed message body
 */
export function showAlert(title: string, message?: string) {
  // Prefer window.alert on web for simple compatibility
  if (typeof window !== 'undefined' && (window as any).alert) {
    try {
      (window as any).alert(message ? `${title}\n\n${message}` : title);
      return;
    } catch (_e) { /* fall through to react-native Alert */ }
  }

  try {
    // Use react-native's Alert when available
    // require() so this module can be used on web without importing react-native directly
    const rn = require('react-native');
    if (rn && rn.Alert && typeof rn.Alert.alert === 'function') {
      rn.Alert.alert(title, message);
      return;
    }
  } catch (_e) { /* ignore */ }

  // Last resort: log to console
  console.error(title, message);
}

export default showAlert;
