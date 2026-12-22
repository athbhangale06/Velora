export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "velora_theme_v1";

export function parseThemeMode(raw: unknown): ThemeMode {
  if (raw === "light" || raw === "dark" || raw === "system") return raw;
  return "system";
}

export function resolveTheme(
  mode: ThemeMode,
  prefersDark: boolean
): ResolvedTheme {
  if (mode === "light" || mode === "dark") return mode;
  return prefersDark ? "dark" : "light";
}

/**
 * Minimal synchronous script injected into <head> to apply data-theme before
 * first paint and eliminate light/dark flash or hydration mismatch.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k='${THEME_STORAGE_KEY}';var m=localStorage.getItem(k);var mode=(m==='light'||m==='dark'||m==='system')?m:'system';var dark=window.matchMedia('(prefers-color-scheme: dark)').matches;var t=mode==='system'?(dark?'dark':'light'):mode;document.documentElement.dataset.theme=t;}catch(e){}})();`;
