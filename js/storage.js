/**
 * storage.js — Safe LocalStorage wrapper for Speedoster.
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

export function getBestWpm() {
    const raw = safeGet(KEYS.BEST_WPM);
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) return DEFAULTS.bestWpm;
    return Math.round(num);
}

export function saveBestWpm(wpm) {
    const num = Number(wpm);
    if (!Number.isFinite(num) || num < 0) return false;

    const current = getBestWpm();
    const rounded = Math.round(num);
    if (rounded <= current) return false;

    return safeSet(KEYS.BEST_WPM, String(rounded));
}

export function getDuration() {
    const raw = Number(safeGet(KEYS.DURATION));
    return VALID_DURATIONS.includes(raw) ? raw : DEFAULTS.duration;
}

export function saveDuration(seconds) {
    const num = Number(seconds);
    if (!VALID_DURATIONS.includes(num)) return false;
    return safeSet(KEYS.DURATION, String(num));
}

export function getTheme() {
    const raw = safeGet(KEYS.THEME);
    return VALID_THEMES.includes(raw) ? raw : DEFAULTS.theme;
}

export function saveTheme(theme) {
    if (!VALID_THEMES.includes(theme)) return false;
    return safeSet(KEYS.THEME, theme);
}

export function clearAll() {
    safeRemove(KEYS.BEST_WPM);
    safeRemove(KEYS.DURATION);
    safeRemove(KEYS.THEME);
}

export const STORAGE_KEYS = KEYS;