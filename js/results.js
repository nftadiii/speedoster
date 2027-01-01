<<<<<<< HEAD
=======
/**
 * results.js — WPM / accuracy math + results screen rendering.
 *
 * Exports pure calculation functions (testable in isolation) and a
 * ResultsPanel class that owns the #results DOM section.
 *
 * Formulas:
 *   WPM        = (correct / 5) / elapsedMinutes
 *   Gross WPM  = (totalTyped / 5) / elapsedMinutes
 *   Net WPM    = Gross WPM - (incorrect / elapsedMinutes)
 *   Accuracy   = correct / totalTyped * 100
 */

>>>>>>> origin/main
import { getBestWpm, saveBestWpm } from "./storage.js";

/* ---------- pure calculations ---------- */

/**
 * @param {number} correct      - correct character count
 * @param {number} elapsedSec   - elapsed time in seconds
 * @returns {number} words per minute, 0 if elapsed is 0
 */
export function calcWpm(correct, elapsedSec) {
    if (elapsedSec <= 0) return 0;
    const minutes = elapsedSec / 60;
    return (correct / 5) / minutes;
}

/**
 * @param {number} totalTyped
 * @param {number} elapsedSec
<<<<<<< HEAD
 * @returns {number} Gross WPM = (total chars typed / 5) / minutes
=======
 * @returns {number}
>>>>>>> origin/main
 */
export function calcGrossWpm(totalTyped, elapsedSec) {
    if (elapsedSec <= 0) return 0;
    const minutes = elapsedSec / 60;
    return (totalTyped / 5) / minutes;
}

/**
<<<<<<< HEAD
 * Net WPM = Gross WPM - (incorrect chars / 5) / minutes.
 * Incorrect is divided by 5 so units match grossWpm (words/min).
 * Clamped to >= 0.
=======
 * Net WPM deducts incorrect characters at the standard rate.
 * Clamped to >= 0 so it never displays a negative number.
 * @param {number} grossWpm
 * @param {number} incorrect
 * @param {number} elapsedSec
 * @returns {number}
>>>>>>> origin/main
 */
export function calcNetWpm(grossWpm, incorrect, elapsedSec) {
    if (elapsedSec <= 0) return 0;
    const minutes = elapsedSec / 60;
<<<<<<< HEAD
    const net = grossWpm - (incorrect / 5) / minutes;
=======
    const net = grossWpm - (incorrect / minutes);
>>>>>>> origin/main
    return Math.max(0, net);
}

/**
 * @param {number} correct
 * @param {number} totalTyped
 * @returns {number} 0–100
 */
export function calcAccuracy(correct, totalTyped) {
<<<<<<< HEAD
    if (totalTyped <= 0) return 100;
=======
    if (totalTyped <= 0) return 100; // nothing typed yet = perfect
>>>>>>> origin/main
    return Math.min(100, (correct / totalTyped) * 100);
}

/**
<<<<<<< HEAD
 * Bundles all metrics. Headline `wpm` = Net WPM.
=======
 * Bundles all metrics from raw stats + elapsed time.
 * @param {{correct:number, incorrect:number, totalTyped:number}} stats
 * @param {number} elapsedSec
 * @returns {{
 *   wpm:number, grossWpm:number, netWpm:number,
 *   accuracy:number, correct:number, incorrect:number,
 *   totalTyped:number, elapsedSec:number
 * }}
>>>>>>> origin/main
 */
export function buildResult(stats, elapsedSec) {
    const { correct, incorrect, totalTyped } = stats;
    const elapsed = Math.max(0, Number(elapsedSec) || 0);

    const grossWpm = calcGrossWpm(totalTyped, elapsed);
    const netWpm = calcNetWpm(grossWpm, incorrect, elapsed);
<<<<<<< HEAD
    const wpm = netWpm;
=======
    const wpm = calcWpm(correct, elapsed);
>>>>>>> origin/main
    const accuracy = calcAccuracy(correct, totalTyped);

    return {
        wpm: Math.round(wpm),
        grossWpm: Math.round(grossWpm),
        netWpm: Math.round(netWpm),
<<<<<<< HEAD
        accuracy: Math.round(accuracy * 10) / 10,
=======
        accuracy: Math.round(accuracy * 10) / 10, // one decimal
>>>>>>> origin/main
        correct,
        incorrect,
        totalTyped,
        elapsedSec: elapsed,
    };
}

/* ---------- results panel ---------- */

export class ResultsPanel {
<<<<<<< HEAD
=======
    /**
     * @param {Object} options
     * @param {HTMLElement} options.resultsEl - the #results section
     */
>>>>>>> origin/main
    constructor({ resultsEl }) {
        if (!resultsEl) throw new Error("ResultsPanel: resultsEl is required");
        this._el = resultsEl;

        this._wpmEl = resultsEl.querySelector("#result-wpm");
        this._accuracyEl = resultsEl.querySelector("#result-accuracy");
        this._grossEl = resultsEl.querySelector("#result-gross");
        this._netEl = resultsEl.querySelector("#result-net");
        this._correctEl = resultsEl.querySelector("#result-correct");
        this._incorrectEl = resultsEl.querySelector("#result-incorrect");
        this._durationEl = resultsEl.querySelector("#result-duration");
        this._bestEl = resultsEl.querySelector("#result-best");
        this._pbBadgeEl = resultsEl.querySelector("#result-pb");

        if (!this._wpmEl || !this._accuracyEl) {
            throw new Error("ResultsPanel: required result elements not found");
        }
    }

<<<<<<< HEAD
    render(result) {
=======
    /**
     * Renders the results screen and persists a new personal best if earned.
     * @param {ReturnType<typeof buildResult>} result
     * @returns {boolean} true if this run set a new personal best
     */
    render(result) {
        // Save PB first so the displayed best reflects this run
>>>>>>> origin/main
        const isNewBest = saveBestWpm(result.wpm);
        const best = getBestWpm();

        this._wpmEl.textContent = String(result.wpm);
        this._accuracyEl.textContent = `${result.accuracy.toFixed(1)}%`;
        this._grossEl.textContent = String(result.grossWpm);
        this._netEl.textContent = String(result.netWpm);
        this._correctEl.textContent = String(result.correct);
        this._incorrectEl.textContent = String(result.incorrect);
        this._durationEl.textContent = `${Math.round(result.elapsedSec)}s`;
        this._bestEl.textContent = best > 0 ? String(best) : "—";

<<<<<<< HEAD
=======
        // Show or hide the "New Personal Best!" badge.
        // Only show when a positive WPM was achieved AND it beat the old best.
>>>>>>> origin/main
        if (this._pbBadgeEl) {
            this._pbBadgeEl.hidden = !(isNewBest && result.wpm > 0);
        }

        return isNewBest;
    }

<<<<<<< HEAD
=======
    /** Clears rendered values (used when leaving the results view). */
>>>>>>> origin/main
    clear() {
        this._wpmEl.textContent = "0";
        this._accuracyEl.textContent = "0%";
        this._grossEl.textContent = "0";
        this._netEl.textContent = "0";
        this._correctEl.textContent = "0";
        this._incorrectEl.textContent = "0";
        this._durationEl.textContent = "0s";
        this._bestEl.textContent = "—";
        if (this._pbBadgeEl) this._pbBadgeEl.hidden = true;
    }
}