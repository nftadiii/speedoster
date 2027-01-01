/**
 * storage.js — Safe LocalStorage wrapper for Speedoster.
 *
 * Stores only three keys:
 *   speedoster:bestWpm   → number (personal best WPM, 0 = none)
 *   speedoster:duration  → number (preferred duration in seconds)
 *   speedoster:theme     → "dark" | "light"
 *
 * All reads are wrapped in try/catch so private-mode browsers,
 * disabled storage, or corrupted JSON never crash the app.
 */

const KEYS = {
    BEST_WPM: "speedoster:bestWpm",
    DURATION: "speedoster:duration",
    THEME: "speedoster:theme",
};

const DEFAULTS = {
    bestWpm: 0,
    duration: 60,
    theme: "dark",
};

const VALID_DURATIONS = [15, 30, 60, 120];
const VALID_THEMES = ["dark", "light"];

/* ---------- low-level safe helpers ---------- */

function safeGet(key) {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
}

function safeSet(key, value) {
    try {
        window.localStorage.setItem(key, value);
        return true;
    } catch {
        // Quota exceeded, private mode, or storage disabled — fail silently.
        return false;
    }
}

function safeRemove(key) {
    try {
        window.localStorage.removeItem(key);
    } catch {
        // ignore
    }
}

/* ---------- typed accessors ---------- */

/**
 * Returns the saved personal best WPM, or 0 if none/invalid.
 * @returns {number}
 */
export function getBestWpm() {
    const raw = safeGet(KEYS.BEST_WPM);
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) return DEFAULTS.bestWpm;
    return Math.round(num);
}

/**
 * Saves a new personal best WPM. Only overwrites if the new value
 * is strictly higher than the stored one.
 * @param {number} wpm
 * @returns {boolean} true if a new best was stored
 */
export function saveBestWpm(wpm) {
    const num = Number(wpm);
    if (!Number.isFinite(num) || num < 0) return false;

    const current = getBestWpm();
    const rounded = Math.round(num);
    if (rounded <= current) return false;

    return safeSet(KEYS.BEST_WPM, String(rounded));
}

/**
 * Returns the preferred test duration in seconds.
 * Falls back to 60 if the stored value is not in the allowed set.
 * @returns {number}
 */
export function getDuration() {
    const raw = Number(safeGet(KEYS.DURATION));
    return VALID_DURATIONS.includes(raw) ? raw : DEFAULTS.duration;
}

/**
 * Saves the preferred duration. Rejects invalid values.
 * @param {number} seconds
 * @returns {boolean}
 */
export function saveDuration(seconds) {
    const num = Number(seconds);
    if (!VALID_DURATIONS.includes(num)) return false;
    return safeSet(KEYS.DURATION, String(num));
}

/**
 * Returns the saved theme ("dark" | "light").
 * @returns {"dark"|"light"}
 */
export function getTheme() {
    const raw = safeGet(KEYS.THEME);
    return VALID_THEMES.includes(raw) ? raw : DEFAULTS.theme;
}

/**
 * Saves the theme preference.
 * @param {"dark"|"light"} theme
 * @returns {boolean}
 */
export function saveTheme(theme) {
    if (!VALID_THEMES.includes(theme)) return false;
    return safeSet(KEYS.THEME, theme);
}

/**
 * Clears all Speedoster keys from LocalStorage.
 * Does not touch unrelated keys on the same origin.
 */
export function clearAll() {
    safeRemove(KEYS.BEST_WPM);
    safeRemove(KEYS.DURATION);
    safeRemove(KEYS.THEME);
}

/**
 * Exposes the key names for debugging / tests.
 */
export const STORAGE_KEYS = KEYS;