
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

import {
    buildResult,
    ResultsPanel,
    calcWpm,
    calcAccuracy
} from "./results.js";

const $ = (sel) => document.querySelector(sel);

/* ---------- DOM elements ---------- */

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

const durationBtns = Array.from(
    document.querySelectorAll(".duration-btn")
);

const navLinks = Array.from(
    document.querySelectorAll(".navbar__link")
);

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

const menuToggle = $("#menuToggle");
const navLinksEl = $("#navLinks");

/* ---------- state ---------- */

let currentDuration = getDuration();
let currentDifficulty = "easy";
let currentMode = "words";

let timer = null;
let engine = null;
let resultsPanel = null;

let testFinished = false;

/* ---------- hamburger menu ---------- */

function setNavMenuOpen(open) {
    if (!menuToggle || !navLinksEl) return;

    menuToggle.classList.toggle("is-open", open);
    navLinksEl.classList.toggle("is-open", open);

    menuToggle.setAttribute(
        "aria-expanded",
        String(open)
    );
}

/* ---------- theme ---------- */

function applyTheme(theme) {
    const valid = theme === "light" ? "light" : "dark";

    document.documentElement.setAttribute(
        "data-theme",
        valid
    );

    if (themeToggleBtn) {
        themeToggleBtn.setAttribute(
            "aria-pressed",
            String(valid === "light")
        );
    }

    if (settingsThemeEl) {
        settingsThemeEl.value = valid;
    }
}

function toggleTheme() {
    const next = getTheme() === "dark"
        ? "light"
        : "dark";

    saveTheme(next);
    applyTheme(next);
}

/* ---------- duration ---------- */

function applyDuration(seconds) {
    currentDuration = seconds;

    durationBtns.forEach((btn) => {
        const active =
            Number(btn.dataset.duration) === seconds;

        btn.classList.toggle("is-active", active);

        btn.setAttribute(
            "aria-pressed",
            String(active)
        );
    });

    if (settingsDurationEl) {
        settingsDurationEl.value = String(seconds);
    }

    if (statTimeEl) {
        statTimeEl.textContent = String(seconds);
    }
}

/* ---------- difficulty and mode ---------- */

const VALID_DIFFICULTIES = [
    "easy",
    "medium",
    "hard"
];

const VALID_MODES = [
    "words",
    "words+signs",
    "words+signs+numbers",
    "words+numbers"
];

function applyDifficulty(difficulty) {
    currentDifficulty = VALID_DIFFICULTIES.includes(difficulty)
        ? difficulty
        : "easy";

    if (difficultySelect) {
        difficultySelect.value = currentDifficulty;
    }

    if (settingsDifficultyEl) {
        settingsDifficultyEl.value = currentDifficulty;
    }
}

function applyMode(mode) {
    currentMode = VALID_MODES.includes(mode)
        ? mode
        : "words";

    if (modeSelect) {
        modeSelect.value = currentMode;
    }

    if (settingsModeEl) {
        settingsModeEl.value = currentMode;
    }
}

/* ---------- live statistics ---------- */

function updateLiveStats(stats, elapsedSec) {
    if (!stats) return;

    const accuracy = calcAccuracy(
        stats.correct,
        stats.totalTyped
    );

    if (statAccuracyEl) {
        statAccuracyEl.textContent =
            `${Math.round(accuracy)}%`;
    }

    // Display WPM as soon as typing starts.
    const wpm = elapsedSec > 0
        ? Math.round(calcWpm(stats.correct, elapsedSec))
        : 0;

    if (statWpmEl) {
        statWpmEl.textContent = String(wpm);
    }
}

/* ---------- controls panel ---------- */

function setControlsPanelOpen(open) {
    if (!controlsPanel || !controlsToggle) return;

    controlsPanel.classList.toggle(
        "is-open",
        open
    );

    controlsToggle.setAttribute(
        "aria-expanded",
        String(open)
    );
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
    Object.entries(VIEWS).forEach(([key, view]) => {
        if (!view) return;

        const active = key === name;

        view.hidden = !active;
        view.classList.toggle(
            "view--active",
            active
        );
    });

    navLinks.forEach((link) => {
        link.classList.toggle(
            "is-active",
            link.dataset.nav === name
        );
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
    testFinished = false;

    timer?.reset();
    resultsPanel?.clear();

    engine?.setGenerationOptions(
        currentDifficulty,
        currentMode
    );

    engine?.unlock();
    engine?.loadPassage();

    if (statTimeEl) {
        statTimeEl.textContent = String(currentDuration);
    }

    if (statWpmEl) {
        statWpmEl.textContent = "0";
    }

    if (statAccuracyEl) {
        statAccuracyEl.textContent = "100%";
    }

    showView("home");
    engine?.focus();
}

function finishTest() {
    if (
        testFinished ||
        !timer ||
        !engine ||
        !homeView ||
        homeView.hidden
    ) {
        return;
    }

    testFinished = true;

    // Capture elapsed time before resetting the timer.
    const elapsedSec = timer.isFinished
        ? timer.getElapsed()
        : timer.stop();

    const stats = engine.getStats();

    const result = buildResult(
        stats,
        elapsedSec
    );

    engine.lock();

    resultsPanel.render(result);

    showView("results");

    // Do not reset the timer here.
    // resetTest() will reset it when the next test starts.
}

/* ---------- timer callbacks ---------- */

function handleTick(remainingSec, elapsedSec) {
    if (testFinished) return;

    if (statTimeEl) {
        statTimeEl.textContent =
            String(Math.ceil(remainingSec));
    }

    const stats = engine?.getStats();

    if (stats) {
        updateLiveStats(stats, elapsedSec);
    }
}

function handleFinish() {
    finishTest();
}

/* ---------- engine callbacks ---------- */

function handleFirstKey() {
    if (
        timer &&
        !timer.isRunning &&
        !testFinished
    ) {
        timer.start(currentDuration);
    }
}

function handleComplete() {
    finishTest();
}

function handleStats(stats) {
    if (testFinished) return;

    if (timer?.isRunning) {
        updateLiveStats(
            stats,
            timer.getElapsed()
        );
    }
}

/* ---------- settings view ---------- */

function refreshSettingsView() {
    if (settingsDurationEl) {
        settingsDurationEl.value =
            String(currentDuration);
    }

    if (settingsThemeEl) {
        settingsThemeEl.value = getTheme();
    }

    if (settingsDifficultyEl) {
        settingsDifficultyEl.value =
            currentDifficulty;
    }

    if (settingsModeEl) {
        settingsModeEl.value = currentMode;
    }

    if (settingsBestEl) {
        const best = getBestWpm();

        settingsBestEl.textContent =
            best > 0 ? `${best} WPM` : "—";
    }
}

/* ---------- event bindings ---------- */

function bindEvents() {

    durationBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const seconds = Number(
                btn.dataset.duration
            );

            if (!Number.isFinite(seconds)) return;

            saveDuration(seconds);
            applyDuration(seconds);
            resetTest();
        });
    });

    menuToggle?.addEventListener("click", () => {
        const isOpen =
            navLinksEl?.classList.contains("is-open");

        setNavMenuOpen(!isOpen);
    });

    document.addEventListener("click", (event) => {
        if (!navLinksEl || !menuToggle) return;

        if (!navLinksEl.classList.contains("is-open")) {
            return;
        }

        if (navLinksEl.contains(event.target)) return;
        if (menuToggle.contains(event.target)) return;

        setNavMenuOpen(false);
    });

    difficultySelect?.addEventListener("change", () => {
        applyDifficulty(difficultySelect.value);
        resetTest();
    });

    modeSelect?.addEventListener("change", () => {
        applyMode(modeSelect.value);
        resetTest();
    });

    controlsToggle?.addEventListener("click", () => {
        const isOpen =
            controlsPanel?.classList.contains("is-open");

        setControlsPanelOpen(!isOpen);
    });

    restartBtn?.addEventListener("click", resetTest);
    tryAgainBtn?.addEventListener("click", resetTest);
    resultsRestartBtn?.addEventListener("click", resetTest);

    themeToggleBtn?.addEventListener(
        "click",
        toggleTheme
    );

    navLinks.forEach((link) => {
        link.addEventListener("click", (event) => {
            event.preventDefault();

            const target = link.dataset.nav;

            if (!target || !VIEWS[target]) return;

            if (target === "home") {
                resetTest();
            } else {
                showView(target);
            }

            setNavMenuOpen(false);
        });
    });

    document.addEventListener("keydown", (event) => {
        if (
            event.key === "Escape" &&
            homeView &&
            !homeView.hidden
        ) {
            resetTest();
        }
    });

    settingsDurationEl?.addEventListener("change", () => {
        const seconds = Number(
            settingsDurationEl.value
        );

        saveDuration(seconds);
        applyDuration(seconds);

        resetTest();
        showView("settings");
    });

    settingsThemeEl?.addEventListener("change", () => {
        const theme =
            settingsThemeEl.value === "light"
                ? "light"
                : "dark";

        saveTheme(theme);
        applyTheme(theme);
    });

    settingsDifficultyEl?.addEventListener(
        "change",
        () => {
            applyDifficulty(settingsDifficultyEl.value);

            resetTest();
            showView("settings");
        }
    );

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

    document.addEventListener(
        "visibilitychange",
        () => {
            if (
                !document.hidden &&
                timer?.isRunning
            ) {
                handleTick(
                    timer.getRemaining(),
                    timer.getElapsed()
                );
            }
        }
    );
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

    resultsPanel = new ResultsPanel({
        resultsEl: resultsView
    });

    bindEvents();

    engine.setGenerationOptions(
        currentDifficulty,
        currentMode
    );

    engine.loadPassage();

    setControlsPanelOpen(true);
    showView("home");
}

init();
