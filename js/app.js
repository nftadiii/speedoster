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
const comingSoonView = $("#coming-soon");

const statTimeEl = $("#stat-time");
const statWpmEl = $("#stat-wpm");
const statAccuracyEl = $("#stat-accuracy");

const restartBtn = $("#restart-btn");
const tryAgainBtn = $("#try-again-btn");
const resultsRestartBtn = $("#results-restart-btn");

const themeToggleBtn = $("#theme-toggle");

const durationBtns = Array.from(document.querySelectorAll(".duration-btn"));
const navLinks = Array.from(document.querySelectorAll(".navbar__link"));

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
let timer = null;
let engine = null;
let resultsPanel = null;

/* ---------- hamburger menu ---------- */
function setNavMenuOpen(open) {
    if (!menuToggle || !navLinksEl) return;
    menuToggle.classList.toggle("is-open", open);
    navLinksEl.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
}

/* ---------- theme ---------- */
function applyTheme(theme) {
    const valid = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", valid);
    if (themeToggleBtn) {
        themeToggleBtn.setAttribute("aria-pressed", String(valid === "light"));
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

    const wpm = Math.round(calcWpm(stats.correct, elapsedSec));
    const acc = Math.round(calcAccuracy(stats.correct, stats.totalTyped));

    if (statWpmEl) statWpmEl.textContent = String(wpm);
    if (statAccuracyEl) statAccuracyEl.textContent = `${acc}%`;
}

/* ---------- controls panel ---------- */
function setControlsPanelOpen(open) {
    if (!controlsPanel || !controlsToggle) return;
    controlsPanel.classList.toggle("is-open", open);
    controlsToggle.setAttribute("aria-expanded", String(open));
}

/* ---------- view router ---------- */
const VIEWS = {
    home: homeView,
    results: resultsView,
    about: aboutView,
    settings: settingsView,
    "coming-soon": comingSoonView,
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

    engine?.setGenerationOptions(currentDifficulty, currentMode);
    engine?.unlock();
    engine?.loadPassage();

    if (statTimeEl) statTimeEl.textContent = String(currentDuration);
    if (statWpmEl) statWpmEl.textContent = "0";
    if (statAccuracyEl) statAccuracyEl.textContent = "100%";

    showView("home");
    engine?.focus();
}

function finishTest() {
    if (!timer || !engine) return;
    if (timer.isFinished === false && timer.isRunning === false) return;

    const elapsedSec = timer.isFinished ? timer.getElapsed() : timer.stop();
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
    const stats = engine.getStats();
    const result = buildResult(stats, elapsedSec);

    engine.lock();
    resultsPanel.render(result);
    showView("results");
}

/* ---------- engine callbacks ---------- */
function handleFirstKey() {
    if (timer && !timer.isRunning) timer.start(currentDuration);
}

function handleComplete() {
    if (timer && timer.isRunning) timer.stop();
    finishTest();
}

function handleStats(stats) {
    if (timer && timer.isRunning) {
        updateLiveStats(stats, timer.getElapsed());
    } else if (!timer || (!timer.isRunning && !timer.isFinished)) {
        if (statWpmEl) statWpmEl.textContent = "0";
        if (statAccuracyEl) statAccuracyEl.textContent = "100%";
    }
}

/* ---------- settings view ---------- */
function refreshSettingsView() {
    if (settingsDurationEl) settingsDurationEl.value = String(currentDuration);
    if (settingsThemeEl) settingsThemeEl.value = getTheme();
    if (settingsDifficultyEl) settingsDifficultyEl.value = currentDifficulty;
    if (settingsModeEl) settingsModeEl.value = currentMode;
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
    tryAgainBtn?.addEventListener("click", resetTest);
    resultsRestartBtn?.addEventListener("click", resetTest);

    // Theme toggle
    themeToggleBtn?.addEventListener("click", toggleTheme);

    // Nav links — navigate AND close menu
    navLinks.forEach((link) => {
        link.addEventListener("click", (event) => {
            event.preventDefault();
            const target = link.dataset.nav;
            if (target && VIEWS[target]) {
                if (target === "home") resetTest();
                else showView(target);
                setNavMenuOpen(false);
            }
        });
    });

    // Esc to restart
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !homeView.hidden) resetTest();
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

    clearStorageBtn?.addEventListener("click", () => {
        clearAll();
        applyTheme("dark");
        applyDuration(60);
        applyDifficulty("easy");
        applyMode("words");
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
    applyTheme(getTheme());
    applyDuration(currentDuration);
    applyDifficulty(currentDifficulty);
    applyMode(currentMode);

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

    bindEvents();
    engine.setGenerationOptions(currentDifficulty, currentMode);
    engine.loadPassage();

    setControlsPanelOpen(true);

    showView("home");
}

init();