/**
 * app.js — Entry point and wiring layer for Speedoster.
 *
 * Responsibilities:
 *  - Instantiate Timer, TypingEngine, ResultsPanel
 *  - Restore saved theme + duration on load
 *  - Wire duration buttons, restart, theme toggle, nav router
 *  - Bridge TypingEngine stats + Timer ticks → live display
 *  - On finish: compute results, show results view, lock input
 *  - Handle Esc-to-restart, Try Again, Settings controls
 */

import {
    getBestWpm,
    getDuration,
    getTheme,
    saveDuration,
    saveTheme,
    clearAll,
} from "./storage.js";
import { TypingEngine } from "./typing.js";
import { Timer } from "./timer.js";
import { buildResult, ResultsPanel, calcWpm, calcAccuracy } from "./results.js";

/* ---------- DOM references ---------- */

const $ = (sel) => document.querySelector(sel);

const homeView = $("#home");
const resultsView = $("#results");
const aboutView = $("#about");
const settingsView = $("#settings");

const statTimeEl = $("#stat-time");
const statWpmEl = $("#stat-wpm");
const statAccuracyEl = $("#stat-accuracy");

const restartBtn = $("#restart-btn");
const tryAgainBtn = $("#try-again-btn");
const resultsRestartBtn = $("#results-restart-btn");

const themeToggleBtn = $("#theme-toggle");
const themeIconEl = themeToggleBtn?.querySelector(".navbar__theme-icon");

const durationBtns = Array.from(document.querySelectorAll(".duration-btn"));
const navLinks = Array.from(document.querySelectorAll(".navbar__link"));

const settingsDurationEl = $("#setting-duration");
const settingsThemeEl = $("#setting-theme");
const settingsBestEl = $("#setting-best");
const clearStorageBtn = $("#clear-storage-btn");

/* ---------- state ---------- */

let currentDuration = getDuration(); // seconds
let timer = null;
let engine = null;
let resultsPanel = null;

/* ---------- theme ---------- */

function applyTheme(theme) {
    const valid = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", valid);
    if (themeToggleBtn) {
        themeToggleBtn.setAttribute("aria-pressed", String(valid === "light"));
    }
    if (themeIconEl) {
        themeIconEl.textContent = valid === "light" ? "☀️" : "🌙";
    }
    if (settingsThemeEl) settingsThemeEl.value = valid;
}

function toggleTheme() {
    const next = getTheme() === "dark" ? "light" : "dark";
    saveTheme(next);
    applyTheme(next);
}

/* ---------- duration ---------- */

function applyDuration(seconds) {
    currentDuration = seconds;
    durationBtns.forEach((btn) => {
        const isActive = Number(btn.dataset.duration) === seconds;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
    });
    if (settingsDurationEl) settingsDurationEl.value = String(seconds);
    // Show full duration in the time stat immediately
    if (statTimeEl) statTimeEl.textContent = String(seconds);
}

/* ---------- live stats display ---------- */

function updateLiveStats(stats, elapsedSec) {
    const wpm = Math.round(calcWpm(stats.correct, elapsedSec));
    const acc = Math.round(calcAccuracy(stats.correct, stats.totalTyped));

    if (statWpmEl) statWpmEl.textContent = String(wpm);
    if (statAccuracyEl) statAccuracyEl.textContent = `${acc}%`;
}

/* ---------- view router ---------- */

const VIEWS = {
    home: homeView,
    results: resultsView,
    about: aboutView,
    settings: settingsView,
};

function showView(name) {
    Object.values(VIEWS).forEach((view) => {
        if (!view) return;
        const active = view === VIEWS[name];
        view.hidden = !active;
        view.classList.toggle("view--active", active);
    });

    navLinks.forEach((link) => {
        link.classList.toggle("is-active", link.dataset.nav === name);
    });

    if (name === "home") {
        // Focus typing input so the user can start immediately
        engine?.focus();
    }
    if (name === "settings") {
        refreshSettingsView();
    }
}

/* ---------- test lifecycle ---------- */

function resetTest() {
    timer?.reset();
    resultsPanel?.clear();

    // Reload a fresh random passage and reset stats display
    engine?.unlock();
    engine?.loadPassage();

    if (statTimeEl) statTimeEl.textContent = String(currentDuration);
    if (statWpmEl) statWpmEl.textContent = "0";
    if (statAccuracyEl) statAccuracyEl.textContent = "100%";

    showView("home");
    engine?.focus();
}

function finishTest() {
    // Guard: only finish once
    if (!timer || !engine) return;
    if (timer.isFinished === false && timer.isRunning === false) {
        // already handled
        return;
    }

    const elapsedSec = timer.isFinished
        ? timer.getElapsed()
        : timer.stop();

    const stats = engine.getStats();
    const result = buildResult(stats, elapsedSec);

    engine.lock();

    resultsPanel.render(result);
    showView("results");
}

/* ---------- timer callbacks ---------- */

function handleTick(remainingSec, elapsedSec) {
    if (statTimeEl) statTimeEl.textContent = String(Math.ceil(remainingSec));

    const stats = engine.getStats();
    updateLiveStats(stats, elapsedSec);
}

function handleFinish(elapsedSec) {
    // Called by Timer when countdown hits zero
    const stats = engine.getStats();
    const result = buildResult(stats, elapsedSec);

    engine.lock();
    resultsPanel.render(result);
    showView("results");
}

/* ---------- engine callbacks ---------- */

function handleFirstKey() {
    // Start the timer on the first keystroke
    if (timer && !timer.isRunning) {
        timer.start(currentDuration);
    }
}

function handleComplete() {
    // User typed the whole passage before time ran out
    if (timer && timer.isRunning) {
        timer.stop();
    }
    finishTest();
}

function handleStats(stats) {
    // Update live display only while running; otherwise show initial state
    if (timer && timer.isRunning) {
        updateLiveStats(stats, timer.getElapsed());
    } else if (!timer || (!timer.isRunning && !timer.isFinished)) {
        // Before the first keystroke — show clean initial values
        if (statWpmEl) statWpmEl.textContent = "0";
        if (statAccuracyEl) statAccuracyEl.textContent = "100%";
    }
}

/* ---------- settings view ---------- */

function refreshSettingsView() {
    if (settingsDurationEl) settingsDurationEl.value = String(currentDuration);
    if (settingsThemeEl) settingsThemeEl.value = getTheme();
    if (settingsBestEl) {
        const best = getBestWpm();
        settingsBestEl.textContent = best > 0 ? `${best} WPM` : "—";
    }
}

/* ---------- event bindings ---------- */

function bindEvents() {
    // Duration buttons
    durationBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const seconds = Number(btn.dataset.duration);
            if (!Number.isFinite(seconds)) return;
            saveDuration(seconds);
            applyDuration(seconds);
            resetTest();
        });
    });

    // Restart button (home view)
    restartBtn?.addEventListener("click", resetTest);

    // Results view buttons
    tryAgainBtn?.addEventListener("click", resetTest);
    resultsRestartBtn?.addEventListener("click", resetTest);

    // Theme toggle
    themeToggleBtn?.addEventListener("click", toggleTheme);

    // Navigation links (hash-based, but we also intercept clicks)
    navLinks.forEach((link) => {
        link.addEventListener("click", (event) => {
            event.preventDefault();
            const target = link.dataset.nav;
            if (target && VIEWS[target]) {
                if (target === "home") {
                    resetTest();
                } else {
                    showView(target);
                }
            }
        });
    });

    // Esc to restart while on home view
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !homeView.hidden) {
            resetTest();
        }
    });

    // Clicking the passage focuses the hidden input
    $("#passage")?.addEventListener("click", () => engine?.focus());

    // Settings selects
    settingsDurationEl?.addEventListener("change", () => {
        const seconds = Number(settingsDurationEl.value);
        saveDuration(seconds);
        applyDuration(seconds);
        resetTest();
        showView("settings");
    });

    settingsThemeEl?.addEventListener("change", () => {
        const theme = settingsThemeEl.value === "light" ? "light" : "dark";
        saveTheme(theme);
        applyTheme(theme);
    });

    clearStorageBtn?.addEventListener("click", () => {
        clearAll();
        applyTheme("dark");
        applyDuration(60);
        refreshSettingsView();
        resetTest();
        showView("settings");
    });

    // Keep stats accurate when tab regains focus after being hidden
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && timer?.isRunning) {
            handleTick(timer.getRemaining(), timer.getElapsed());
        }
    });
}

/* ---------- initialization ---------- */

function init() {
    // 1. Apply saved preferences before anything renders
    applyTheme(getTheme());
    applyDuration(currentDuration);

    // 2. Instantiate modules
    timer = new Timer({
        onTick: handleTick,
        onFinish: handleFinish,
    });

    engine = new TypingEngine({
        passageEl: $("#passage"),
        inputEl: $("#typing-input"),
        onStats: handleStats,
        onFirstKey: handleFirstKey,
        onComplete: handleComplete,
    });

    resultsPanel = new ResultsPanel({ resultsEl: resultsView });

    // 3. Bind events and render first passage
    bindEvents();
    engine.loadPassage();

    // 4. Show home view
    showView("home");
}

// Run once DOM is ready (module scripts are deferred, so DOM is parsed)
init();