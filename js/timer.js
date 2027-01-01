/**
 * timer.js — Countdown timer for Speedoster.
 *
 * Uses performance.now() for accurate elapsed time; setInterval only
 * drives display refreshes (~10 fps). Elapsed is always derived from
 * the clock, never accumulated from tick counts, so drift is impossible.
 *
 * Usage:
 *   const timer = new Timer({
 *     onTick:   (remainingSec, elapsedSec) => {...},
 *     onFinish: (elapsedSec)               => {...},
 *   });
 *   timer.start(60);
 *   timer.stop();     // user finished early / navigated away
 *   timer.reset();
 */

const TICK_INTERVAL_MS = 100; // ~10 refreshes per second

export class Timer {
    /**
     * @param {Object}   callbacks
     * @param {Function} [callbacks.onTick]   - (remainingSec, elapsedSec) => void
     * @param {Function} [callbacks.onFinish] - (elapsedSec) => void
     */
    constructor({ onTick, onFinish } = {}) {
        this._onTick = typeof onTick === "function" ? onTick : () => { };
        this._onFinish = typeof onFinish === "function" ? onFinish : () => { };

        this._durationSec = 0;   // total test length
        this._startTime = 0;     // performance.now() at start
        this._intervalId = null;
        this._running = false;
        this._finished = false;
    }

    /** @returns {boolean} */
    get isRunning() {
        return this._running;
    }

    /** @returns {boolean} */
    get isFinished() {
        return this._finished;
    }

    /**
     * Starts a countdown of `durationSec` seconds.
     * Calling start() while running is a no-op (guards double-start).
     * @param {number} durationSec
     */
    start(durationSec) {
        if (this._running) return;

        const duration = Number(durationSec);
        if (!Number.isFinite(duration) || duration <= 0) {
            throw new Error(`Timer.start: invalid duration "${durationSec}"`);
        }

        this._durationSec = duration;
        this._startTime = performance.now();
        this._running = true;
        this._finished = false;

        // Emit an immediate first tick so the UI shows the full time right away.
        this._emitTick(0);

        this._intervalId = window.setInterval(() => this._tick(), TICK_INTERVAL_MS);
    }

    /**
     * Stops the timer early (without firing onFinish).
     * Safe to call when not running.
     * @returns {number} elapsed seconds at the moment of stopping
     */
    stop() {
        if (!this._running) return this.getElapsed();
        this._clearInterval();
        this._running = false;
        return this.getElapsed();
    }

    /**
     * Fully resets internal state. Does not fire callbacks.
     */
    reset() {
        this._clearInterval();
        this._running = false;
        this._finished = false;
        this._durationSec = 0;
        this._startTime = 0;
    }

    /**
     * Elapsed seconds since start(), clamped to [0, durationSec].
     * Returns 0 if never started.
     * @returns {number}
     */
    getElapsed() {
        if (this._startTime === 0) return 0;
        const elapsed = (performance.now() - this._startTime) / 1000;
        return Math.min(elapsed, this._durationSec);
    }

    /**
     * Remaining seconds, clamped to >= 0.
     * @returns {number}
     */
    getRemaining() {
        return Math.max(0, this._durationSec - this.getElapsed());
    }

    /* ---------- private ---------- */

    _tick() {
        if (!this._running) return;

        const elapsed = this.getElapsed();
        const remaining = Math.max(0, this._durationSec - elapsed);

        if (remaining <= 0) {
            this._finish(elapsed);
            return;
        }

        this._emitTick(elapsed);
    }

    _emitTick(elapsed) {
        const remaining = Math.max(0, this._durationSec - elapsed);
        this._onTick(remaining, elapsed);
    }

    _finish(elapsed) {
        this._clearInterval();
        this._running = false;
        this._finished = true;

        // Fire the final tick at exactly zero, then onFinish.
        this._onTick(0, this._durationSec);
        this._onFinish(this._durationSec);
    }

    _clearInterval() {
        if (this._intervalId !== null) {
            window.clearInterval(this._intervalId);
            this._intervalId = null;
        }
    }
}