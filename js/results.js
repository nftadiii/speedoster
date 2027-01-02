
/**
 * results.js — WPM / accuracy math + results screen rendering.
 */

import { getBestWpm, saveBestWpm } from "./storage.js";

/**
 * Standard WPM:
 * One word = 5 characters, including spaces.
 */
export function calcWpm(correct, elapsedSec) {
    if (elapsedSec <= 0) return 0;

    return (correct * 60) / (5 * elapsedSec);
}

/**
 * Gross WPM includes all typed characters,
 * including incorrect characters.
 */
export function calcGrossWpm(totalTyped, elapsedSec) {
    if (elapsedSec <= 0) return 0;

    return (totalTyped * 60) / (5 * elapsedSec);
}

/**
 * Net WPM counts only correctly typed characters.
 */
export function calcNetWpm(correct, elapsedSec) {
    if (elapsedSec <= 0) return 0;

    return Math.max(0, calcWpm(correct, elapsedSec));
}

/**
 * Accuracy percentage.
 */
export function calcAccuracy(correct, totalTyped) {
    if (totalTyped <= 0) return 100;

    return Math.min(
        100,
        Math.max(0, (correct / totalTyped) * 100)
    );
}

/**
 * Build final test result.
 */
export function buildResult(stats, elapsedSec) {
    const {
        correct,
        incorrect,
        totalTyped
    } = stats;

    const elapsed = Math.max(
        0,
        Number(elapsedSec) || 0
    );

    const grossWpm = calcGrossWpm(
        totalTyped,
        elapsed
    );

    const netWpm = calcNetWpm(
        correct,
        elapsed
    );

    const accuracy = calcAccuracy(
        correct,
        totalTyped
    );

    return {
        wpm: Math.round(netWpm),
        grossWpm: Math.round(grossWpm),
        netWpm: Math.round(netWpm),
        accuracy: Math.round(accuracy * 10) / 10,

        correct,
        incorrect,
        totalTyped,

        elapsedSec: elapsed
    };
}

/**
 * Results screen.
 */
export class ResultsPanel {
    constructor({ resultsEl }) {
        if (!resultsEl) {
            throw new Error(
                "ResultsPanel: resultsEl is required"
            );
        }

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
            throw new Error(
                "ResultsPanel: required result elements not found"
            );
        }
    }

    render(result) {
        const isNewBest = saveBestWpm(result.wpm);
        const best = getBestWpm();

        this._wpmEl.textContent = String(result.wpm);

        this._accuracyEl.textContent =
            `${result.accuracy.toFixed(1)}%`;

        if (this._grossEl) {
            this._grossEl.textContent = String(result.grossWpm);
        }

        if (this._netEl) {
            this._netEl.textContent = String(result.netWpm);
        }

        if (this._correctEl) {
            this._correctEl.textContent = String(result.correct);
        }

        if (this._incorrectEl) {
            this._incorrectEl.textContent = String(result.incorrect);
        }

        if (this._durationEl) {
            this._durationEl.textContent =
                `${Math.round(result.elapsedSec)}s`;
        }

        if (this._bestEl) {
            this._bestEl.textContent =
                best > 0 ? String(best) : "—";
        }

        if (this._pbBadgeEl) {
            this._pbBadgeEl.hidden =
                !(isNewBest && result.wpm > 0);
        }

        return isNewBest;
    }

    clear() {
        this._wpmEl.textContent = "0";
        this._accuracyEl.textContent = "0%";

        if (this._grossEl) this._grossEl.textContent = "0";
        if (this._netEl) this._netEl.textContent = "0";
        if (this._correctEl) this._correctEl.textContent = "0";
        if (this._incorrectEl) this._incorrectEl.textContent = "0";
        if (this._durationEl) this._durationEl.textContent = "0s";
        if (this._bestEl) this._bestEl.textContent = "—";

        if (this._pbBadgeEl) {
            this._pbBadgeEl.hidden = true;
        }
    }
}
