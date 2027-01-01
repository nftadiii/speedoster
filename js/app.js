<<<<<<< HEAD
=======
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

>>>>>>> origin/main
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
<<<<<<< HEAD
=======

>>>>>>> origin/main
const $ = (sel) => document.querySelector(sel);

const homeView = $("#home");
const resultsView = $("#results");
const aboutView = $("#about");
const settingsView = $("#settings");
<<<<<<< HEAD
const comingSoonView = $("#coming-soon");
=======
>>>>>>> origin/main

const statTimeEl = $("#stat-time");
const statWpmEl = $("#stat-wpm");
const statAccuracyEl = $("#stat-accuracy");

const restartBtn = $("#restart-btn");
const tryAgainBtn = $("#try-again-btn");
const resultsRestartBtn = $("#results-restart-btn");

const themeToggleBtn = $("#theme-toggle");
<<<<<<< HEAD
=======
const themeIconEl = themeToggleBtn?.querySelector(".navbar__theme-icon");
>>>>>>> origin/main

const durationBtns = Array.from(document.querySelectorAll(".duration-btn"));
const navLinks = Array.from(document.querySelectorAll(".navbar__link"));

<<<<<<< HEAD
const difficultySelect = $("#difficulty-select");
const modeSelect = $("#mode-select");

const controlsToggle = $("#controls-toggle");
const controlsPanel = $("#controls-panel");

const settingsDurationEl = $("#setting-duration");
const settingsThemeEl = $("#setting-theme");
const settingsDifficultyEl = $("#setting-difficulty");
const settingsModeEl = $("#setting-mode");
const settingsBestEl = $("#setting-best");
const clearStorageBtn = $("#clear-storage-btn");

/* Hamburger menu refs — match the HTML ids */
const menuToggle = $("#menuToggle");
const navLinksEl = $("#navLinks");

/* ---------- state ---------- */
let currentDuration = getDuration();
let currentDifficulty = "easy";
let currentMode = "words";
=======
const settingsDurationEl = $("#setting-duration");
const settingsThemeEl = $("#setting-theme");
const settingsBestEl = $("#setting-best");
const clearStorageBtn = $("#clear-storage-btn");

/* ---------- state ---------- */

let currentDuration = getDuration(); // seconds
>>>>>>> origin/main
let timer = null;
let engine = null;
let resultsPanel = null;

<<<<<<< HEAD
/* ---------- hamburger menu ---------- */
function setNavMenuOpen(open) {
    if (!menuToggle || !navLinksEl) return;
    menuToggle.classList.toggle("is-open", open);
    navLinksEl.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
}

/* ---------- theme ---------- */
=======
/* ---------- theme ---------- */

>>>>>>> origin/main
function applyTheme(theme) {
    const valid = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", valid);
    if (themeToggleBtn) {
        themeToggleBtn.setAttribute("aria-pressed", String(valid === "light"));
    }
<<<<<<< HEAD
=======
    if (themeIconEl) {
        themeIconEl.textContent = valid === "light" ? "☀️" : "🌙";
    }
>>>>>>> origin/main
    if (settingsThemeEl) settingsThemeEl.value = valid;
}

function toggleTheme() {
    const next = getTheme() === "dark" ? "light" : "dark";
    saveTheme(next);
    applyTheme(next);
}

/* ---------- duration ---------- */
<<<<<<< HEAD
=======

>>>>>>> origin/main
function applyDuration(seconds) {
    currentDuration = seconds;
    durationBtns.forEach((btn) => {
        const isActive = Number(btn.dataset.duration) === seconds;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-pressed", String(isActive));
    });
    if (settingsDurationEl) settingsDurationEl.value = String(seconds);
<<<<<<< HEAD
    if (statTimeEl) statTimeEl.textContent = String(seconds);
}

/* ---------- difficulty & mode ---------- */
const VALID_DIFFICULTIES = ["easy", "medium", "hard"];
const VALID_MODES = ["words", "words+signs", "words+signs+numbers", "words+numbers"];

function applyDifficulty(difficulty) {
    const valid = VALID_DIFFICULTIES.includes(difficulty) ? difficulty : "easy";
    currentDifficulty = valid;
    if (difficultySelect) difficultySelect.value = valid;
    if (settingsDifficultyEl) settingsDifficultyEl.value = valid;
}

function applyMode(mode) {
    const valid = VALID_MODES.includes(mode) ? mode : "words";
    currentMode = valid;
    if (modeSelect) modeSelect.value = valid;
    if (settingsModeEl) settingsModeEl.value = valid;
}

/* ---------- live stats display ---------- */
function updateLiveStats(stats, elapsedSec) {
    if (elapsedSec < 2) {
        if (statWpmEl) statWpmEl.textContent = "0";
        if (statAccuracyEl) {
            const acc = Math.round(calcAccuracy(stats.correct, stats.totalTyped));
            statAccuracyEl.textContent = `${acc}%`;
        }
        return;
    }

=======
    // Show full duration in the time stat immediately
    if (statTimeEl) statTimeEl.textContent = String(seconds);
}

/* ---------- live stats display ---------- */

function updateLiveStats(stats, elapsedSec) {
>>>>>>> origin/main
    const wpm = Math.round(calcWpm(stats.correct, elapsedSec));
    const acc = Math.round(calcAccuracy(stats.correct, stats.totalTyped));

    if (statWpmEl) statWpmEl.textContent = String(wpm);
    if (statAccuracyEl) statAccuracyEl.textContent = `${acc}%`;
}

<<<<<<< HEAD
/* ---------- controls panel ---------- */
function setControlsPanelOpen(open) {
    if (!controlsPanel || !controlsToggle) return;
    controlsPanel.classList.toggle("is-open", open);
    controlsToggle.setAttribute("aria-expanded", String(open));
}

/* ---------- view router ---------- */
=======
/* ---------- view router ---------- */

>>>>>>> origin/main
const VIEWS = {
    home: homeView,
    results: resultsView,
    about: aboutView,
    settings: settingsView,
<<<<<<< HEAD
    "coming-soon": comingSoonView,
=======
>>>>>>> origin/main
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
<<<<<<< HEAD
=======
        // Focus typing input so the user can start immediately
>>>>>>> origin/main
        engine?.focus();
    }
    if (name === "settings") {
        refreshSettingsView();
    }
}

/* ---------- test lifecycle ---------- */
<<<<<<< HEAD
=======

>>>>>>> origin/main
function resetTest() {
    timer?.reset();
    resultsPanel?.clear();

<<<<<<< HEAD
    engine?.setGenerationOptions(currentDifficulty, currentMode);
=======
    // Reload a fresh random passage and reset stats display
>>>>>>> origin/main
    engine?.unlock();
    engine?.loadPassage();

    if (statTimeEl) statTimeEl.textContent = String(currentDuration);
    if (statWpmEl) statWpmEl.textContent = "0";
    if (statAccuracyEl) statAccuracyEl.textContent = "100%";

    showView("home");
    engine?.focus();
}

function finishTest() {
<<<<<<< HEAD
    if (!timer || !engine) return;
    if (timer.isFinished === false && timer.isRunning === false) return;

    const elapsedSec = timer.isFinished ? timer.getElapsed() : timer.stop();
=======
    // Guard: only finish once
    if (!timer || !engine) return;
    if (timer.isFinished === false && timer.isRunning === false) {
        // already handled
        return;
    }

    const elapsedSec = timer.isFinished
        ? timer.getElapsed()
        : timer.stop();

>>>>>>> origin/main
    const stats = engine.getStats();
    const result = buildResult(stats, elapsedSec);

    engine.lock();
<<<<<<< HEAD
=======

>>>>>>> origin/main
    resultsPanel.render(result);
    showView("results");
}

/* ---------- timer callbacks ---------- */
<<<<<<< HEAD
function handleTick(remainingSec, elapsedSec) {
    if (statTimeEl) statTimeEl.textContent = String(Math.ceil(remainingSec));
=======

function handleTick(remainingSec, elapsedSec) {
    if (statTimeEl) statTimeEl.textContent = String(Math.ceil(remainingSec));

>>>>>>> origin/main
    const stats = engine.getStats();
    updateLiveStats(stats, elapsedSec);
}

function handleFinish(elapsedSec) {
<<<<<<< HEAD
=======
    // Called by Timer when countdown hits zero
>>>>>>> origin/main
    const stats = engine.getStats();
    const result = buildResult(stats, elapsedSec);

    engine.lock();
    resultsPanel.render(result);
    showView("results");
}

/* ---------- engine callbacks ---------- */
<<<<<<< HEAD
function handleFirstKey() {
    if (timer && !timer.isRunning) timer.start(currentDuration);
}

function handleComplete() {
    if (timer && timer.isRunning) timer.stop();
=======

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
>>>>>>> origin/main
    finishTest();
}

function handleStats(stats) {
<<<<<<< HEAD
    if (timer && timer.isRunning) {
        updateLiveStats(stats, timer.getElapsed());
    } else if (!timer || (!timer.isRunning && !timer.isFinished)) {
=======
    // Update live display only while running; otherwise show initial state
    if (timer && timer.isRunning) {
        updateLiveStats(stats, timer.getElapsed());
    } else if (!timer || (!timer.isRunning && !timer.isFinished)) {
        // Before the first keystroke — show clean initial values
>>>>>>> origin/main
        if (statWpmEl) statWpmEl.textContent = "0";
        if (statAccuracyEl) statAccuracyEl.textContent = "100%";
    }
}

/* ---------- settings view ---------- */
<<<<<<< HEAD
function refreshSettingsView() {
    if (settingsDurationEl) settingsDurationEl.value = String(currentDuration);
    if (settingsThemeEl) settingsThemeEl.value = getTheme();
    if (settingsDifficultyEl) settingsDifficultyEl.value = currentDifficulty;
    if (settingsModeEl) settingsModeEl.value = currentMode;
=======

function refreshSettingsView() {
    if (settingsDurationEl) settingsDurationEl.value = String(currentDuration);
    if (settingsThemeEl) settingsThemeEl.value = getTheme();
>>>>>>> origin/main
    if (settingsBestEl) {
        const best = getBestWpm();
        settingsBestEl.textContent = best > 0 ? `${best} WPM` : "—";
    }
}

/* ---------- event bindings ---------- */
<<<<<<< HEAD
=======

>>>>>>> origin/main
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

<<<<<<< HEAD
    // Hamburger menu toggle — bound ONCE, not inside the duration loop
    menuToggle?.addEventListener("click", () => {
        const isOpen = navLinksEl?.classList.contains("is-open");
        setNavMenuOpen(!isOpen);
    });

    // Close menu when clicking outside
    document.addEventListener("click", (event) => {
        if (!navLinksEl || !menuToggle) return;
        if (!navLinksEl.classList.contains("is-open")) return;
        if (navLinksEl.contains(event.target)) return;
        if (menuToggle.contains(event.target)) return;
        setNavMenuOpen(false);
    });

    // Difficulty & mode selects
    difficultySelect?.addEventListener("change", () => {
        applyDifficulty(difficultySelect.value);
        resetTest();
    });

    modeSelect?.addEventListener("change", () => {
        applyMode(modeSelect.value);
        resetTest();
    });

    // Controls panel toggle
    controlsToggle?.addEventListener("click", () => {
        const isOpen = controlsPanel?.classList.contains("is-open");
        setControlsPanelOpen(!isOpen);
    });

    // Restart buttons
    restartBtn?.addEventListener("click", resetTest);
=======
    // Restart button (home view)
    restartBtn?.addEventListener("click", resetTest);

    // Results view buttons
>>>>>>> origin/main
    tryAgainBtn?.addEventListener("click", resetTest);
    resultsRestartBtn?.addEventListener("click", resetTest);

    // Theme toggle
    themeToggleBtn?.addEventListener("click", toggleTheme);

<<<<<<< HEAD
    // Nav links — navigate AND close menu
=======
    // Navigation links (hash-based, but we also intercept clicks)
>>>>>>> origin/main
    navLinks.forEach((link) => {
        link.addEventListener("click", (event) => {
            event.preventDefault();
            const target = link.dataset.nav;
            if (target && VIEWS[target]) {
<<<<<<< HEAD
                if (target === "home") resetTest();
                else showView(target);
                setNavMenuOpen(false);
=======
                if (target === "home") {
                    resetTest();
                } else {
                    showView(target);
                }
>>>>>>> origin/main
            }
        });
    });

<<<<<<< HEAD
    // Esc to restart
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !homeView.hidden) resetTest();
=======
    // Esc to restart while on home view
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !homeView.hidden) {
            resetTest();
        }
>>>>>>> origin/main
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

<<<<<<< HEAD
    settingsDifficultyEl?.addEventListener("change", () => {
        applyDifficulty(settingsDifficultyEl.value);
        resetTest();
        showView("settings");
    });

    settingsModeEl?.addEventListener("change", () => {
        applyMode(settingsModeEl.value);
        resetTest();
        showView("settings");
    });

=======
>>>>>>> origin/main
    clearStorageBtn?.addEventListener("click", () => {
        clearAll();
        applyTheme("dark");
        applyDuration(60);
<<<<<<< HEAD
        applyDifficulty("easy");
        applyMode("words");
=======
>>>>>>> origin/main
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
<<<<<<< HEAD
function init() {
    applyTheme(getTheme());
    applyDuration(currentDuration);
    applyDifficulty(currentDifficulty);
    applyMode(currentMode);

=======

function init() {
    // 1. Apply saved preferences before anything renders
    applyTheme(getTheme());
    applyDuration(currentDuration);

    // 2. Instantiate modules
>>>>>>> origin/main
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

<<<<<<< HEAD
    bindEvents();
    engine.setGenerationOptions(currentDifficulty, currentMode);
    engine.loadPassage();

    setControlsPanelOpen(true);

    showView("home");
}

=======
    // 3. Bind events and render first passage
    bindEvents();
    engine.loadPassage();

    // 4. Show home view
    showView("home");
}

// Run once DOM is ready (module scripts are deferred, so DOM is parsed)
>>>>>>> origin/main
init();