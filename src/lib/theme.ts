import { LANGUAGE_CODES, LANGUAGE_KEY } from "./languages";

export type ThemePreference = "system" | "light" | "dark";

// Prefixed because every project on a github.io user site shares one origin
export const THEME_KEY = "image-converter-theme";

/**
 * Runs before first paint, so a dark page never flashes light and a translated
 * one never flashes English. It sets the attributes that globals.css keys on.
 */
export const BOOT_SCRIPT = `try {
  var root = document.documentElement;
  var read = function (key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  };

  var theme = read("${THEME_KEY}");
  var dark = theme === "dark" ||
    (theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.dataset.theme = dark ? "dark" : "light";

  var codes = ${JSON.stringify(LANGUAGE_CODES)};
  // A language page's address wins, then ?lang=, a saved choice, the browser
  var path = /\\/([a-z]{2})\\/(?:index\\.html)?$/.exec(location.pathname);
  var tags = [path && path[1], new URLSearchParams(location.search).get("lang"),
    read("${LANGUAGE_KEY}")].concat(navigator.languages);
  var language = "en";
  for (var i = 0; i < tags.length; i++) {
    var code = tags[i] && tags[i].toLowerCase().split("-")[0];
    if (codes.indexOf(code) !== -1) { language = code; break; }
  }

  // The exported HTML is light, and in the language of its own page; hide it
  // until the app has caught up
  if (dark || language !== root.lang.split("-")[0]) {
    root.dataset.pending = "";
    // Never leave the page hidden if the app fails to start
    setTimeout(function () { delete root.dataset.pending; }, 3000);
  }
} catch (e) {}`;
