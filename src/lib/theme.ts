export type ThemePreference = "system" | "light" | "dark";

// Prefixed because every project on a github.io user site shares one origin
export const THEME_KEY = "image-converter-theme";

/**
 * Runs before first paint, so a dark page never flashes light. It sets the
 * attribute that globals.css keys on.
 */
export const THEME_SCRIPT = `try {
  var saved = localStorage.getItem("${THEME_KEY}");
  var dark = saved === "dark" ||
    (saved !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
} catch (e) {}`;
