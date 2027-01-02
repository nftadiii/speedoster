/**
 * timer.js — Countdown timer for Speedoster.
 */

const TICK_INTERVAL_MS = 100;

export class Timer {
    constructor({ onTick, onFinish } = {}) {
        this._onTick = typeof onTick === "function" ? onTick : () => { };
        this._onFinish = typeof onFinish === "function" ? onFinish : () => { };

        this._durationSec = 0;
        this._startTime = 0;
        this._intervalId = null;
        this._running = false;
        this._finished = false;
    }

    get isRunning() {
        return this._running;
    }

    get isFinished() {
        return this._finished;
    }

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

        this._emitTick(0);
        this._intervalId = window.setInterval(() => this._tick(), TICK_INTERVAL_MS);
    }

    stop() {
        if (!this._running) return this.getElapsed();
        this._clearInterval();
        this._running = false;
        return this.getElapsed();
    }

    reset() {
        this._clearInterval();
        this._running = false;
        this._finished = false;
        this._durationSec = 0;
        this._startTime = 0;
    }

    getElapsed() {
        if (this._startTime === 0) return 0;
        if (this._finished) return this._durationSec;
        const elapsed = (performance.now() - this._startTime) / 1000;
        return Math.min(elapsed, this._durationSec);
    }

    getRemaining() {
        return Math.max(0, this._durationSec - this.getElapsed());
    }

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