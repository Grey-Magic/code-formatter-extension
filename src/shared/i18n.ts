/**
 * Thin i18n helper around `chrome.i18n.getMessage`.
 *
 * Chrome falls back to `default_locale` (en) for keys missing in the active
 * locale, but `getMessage` returns "" for unknown keys — so we add a hard
 * `fallback` (English source string). Safe in non-extension/test contexts.
 */
export function t(key: string, fallback: string): string {
  try {
    if (typeof chrome !== "undefined" && chrome.i18n?.getMessage) {
      const message = chrome.i18n.getMessage(key);
      if (message) return message;
    }
  } catch {
    // fall through to fallback
  }
  return fallback;
}
