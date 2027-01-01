/**
 * typing.js — Typing engine for Speedoster.
 *
 * Responsibilities:
 *  - Hold a pool of passages and pick one at random (avoiding repeats)
 *  - Render the passage as <span class="char"> elements
 *  - Capture keystrokes from the hidden #typing-input
 *  - Compare typed characters vs passage, update span classes
 *  - Enforce limits (no typing past passage end, backspace works)
 *  - Emit live stats to the caller via callbacks
 *
 * The hidden <input> is the data-capture layer; the spans are the
 * presentation layer. Keystroke state lives in `this._typed` (a string).
 */

/* ---------- passage pool ---------- */

const PASSAGES = [
    "The quick brown fox jumps over the lazy dog while the sun sets slowly behind the distant hills. A gentle breeze carries the scent of pine through the quiet valley as birds return to their nests.",
    "Programming is the art of telling another human what one wants the computer to do. Good code is its own best documentation, and clarity is far more valuable than cleverness in the long run.",
    "Success is not final, failure is not fatal: it is the courage to continue that counts. Every expert was once a beginner who refused to give up on the journey toward mastery.",
    "The ocean is a vast and mysterious place, home to creatures both strange and beautiful. From the sunlit surface to the darkest trenches, life finds a way to flourish in every corner.",
    "Simplicity is the ultimate sophistication. A well-designed interface disappears, leaving only the task at hand. The best tools are those you forget you are using.",
    "In the middle of difficulty lies opportunity. Every challenge you face is a chance to learn something new, to grow stronger, and to discover capabilities you never knew you had.",
    "The stars are countless and the universe is vast, yet here we are on a small blue planet, wondering about our place in it all. Curiosity is what drives us forward.",
    "A journey of a thousand miles begins with a single step. Progress is not always visible, but every small effort compounds into something remarkable over time.",
    "Music is the universal language of mankind. It speaks to the heart in ways that words cannot, crossing barriers of culture and time with effortless grace.",
    "The best way to predict the future is to invent it. Innovation comes from those who dare to imagine what could be and then work tirelessly to make it real.",
    "Reading is to the mind what exercise is to the body. A good book can transport you to distant lands, introduce you to unforgettable characters, and change how you see the world.",
    "Patience is a virtue that is often overlooked in our fast-paced world. Yet the most meaningful achievements rarely happen overnight; they are built slowly, one day at a time.",
];

/* ---------- typing engine ---------- */

export class TypingEngine {
    /**
     * @param {Object}   options
     * @param {HTMLElement} options.passageEl  - container for char spans
     * @param {HTMLInputElement} options.inputEl - hidden input that captures keys
     * @param {Function} [options.onStats]     - (stats) => void, called on every change
     * @param {Function} [options.onFirstKey]  - () => void, called once when user first types
     * @param {Function} [options.onComplete]  - () => void, when passage is fully typed
     */
    constructor({ passageEl, inputEl, onStats, onFirstKey, onComplete }) {
        if (!passageEl || !inputEl) {
            throw new Error("TypingEngine: passageEl and inputEl are required");
        }

        this._passageEl = passageEl;
        this._inputEl = inputEl;

        this._onStats = typeof onStats === "function" ? onStats : () => { };
        this._onFirstKey = typeof onFirstKey === "function" ? onFirstKey : () => { };
        this._onComplete = typeof onComplete === "function" ? onComplete : () => { };

        this._passage = "";         // current passage string
        this._chars = [];           // array of <span> elements
        this._typed = "";           // characters typed so far
        this._lastPassageIndex = -1;
        this._started = false;      // has the user typed at least one char?
        this._locked = false;       // input locked (test finished)

        this._handleInput = this._handleInput.bind(this);
        this._handleKeyDown = this._handleKeyDown.bind(this);

        this._inputEl.addEventListener("input", this._handleInput);
        this._inputEl.addEventListener("keydown", this._handleKeyDown);
    }

    /* ---------- public API ---------- */

    /**
     * Loads a fresh random passage and resets state.
     * @param {string} [passage] - optional specific passage; otherwise random
     */
    loadPassage(passage) {
        if (typeof passage === "string" && passage.length > 0) {
            this._passage = passage;
        } else {
            this._passage = this._pickRandomPassage();
        }

        this._typed = "";
        this._started = false;
        this._locked = false;
        this._inputEl.value = "";
        this._inputEl.disabled = false;

        this._render();
        this._emitStats();
    }

    /** Resets the current passage without picking a new one. */
    reset() {
        this._typed = "";
        this._started = false;
        this._locked = false;
        this._inputEl.value = "";
        this._inputEl.disabled = false;
        this._updateCharStates();
        this._emitStats();
    }

    /** Focuses the hidden input so the user can type immediately. */
    focus() {
        this._inputEl.focus({ preventScroll: true });
    }

    /** Locks input — called when the timer hits zero. */
    lock() {
        this._locked = true;
        this._inputEl.disabled = true;
    }

    /** Unlocks input (used by reset/loadPassage). */
    unlock() {
        this._locked = false;
        this._inputEl.disabled = false;
    }

    /**
     * Returns current stats without emitting.
     * @returns {{correct:number, incorrect:number, totalTyped:number, currentIndex:number}}
     */
    getStats() {
        const { correct, incorrect } = this._countChars();
        return {
            correct,
            incorrect,
            totalTyped: this._typed.length,
            currentIndex: Math.min(this._typed.length, this._passage.length),
        };
    }

    /** @returns {string} the current passage text */
    getPassage() {
        return this._passage;
    }

    /** Removes all event listeners (for teardown). */
    destroy() {
        this._inputEl.removeEventListener("input", this._handleInput);
        this._inputEl.removeEventListener("keydown", this._handleKeyDown);
    }

    /* ---------- private: passage selection ---------- */

    _pickRandomPassage() {
        let index = Math.floor(Math.random() * PASSAGES.length);
        // Avoid immediate repeat when pool has more than one entry
        if (PASSAGES.length > 1 && index === this._lastPassageIndex) {
            index = (index + 1) % PASSAGES.length;
        }
        this._lastPassageIndex = index;
        return PASSAGES[index];
    }

    /* ---------- private: rendering ---------- */

    _render() {
        // Clear previous spans safely
        this._passageEl.textContent = "";
        this._chars = [];

        const fragment = document.createDocumentFragment();
        for (let i = 0; i < this._passage.length; i++) {
            const ch = this._passage[i];
            const span = document.createElement("span");
            span.className = "char";
            // Spaces need a visible marker so incorrect spaces can be highlighted
            span.textContent = ch === " " ? "\u00A0" : ch;
            fragment.appendChild(span);
            this._chars.push(span);
        }
        this._passageEl.appendChild(fragment);

        this._updateCharStates();
    }

    /**
     * Recomputes and applies correct/incorrect/current classes on all spans.
     * Called after every keystroke. O(n) — fine for passages of a few hundred chars.
     */
    _updateCharStates() {
        const typed = this._typed;
        const passage = this._passage;

        for (let i = 0; i < this._chars.length; i++) {
            const span = this._chars[i];
            // Reset to base class first
            let cls = "char";

            if (i < typed.length) {
                cls += typed[i] === passage[i] ? " char--correct" : " char--incorrect";
            }

            if (i === typed.length && !this._locked) {
                cls += " char--current";
            }

            if (span.className !== cls) {
                span.className = cls;
            }
        }
    }

    /* ---------- private: input handling ---------- */

    _handleInput() {
        if (this._locked) return;

        let value = this._inputEl.value;

        // Enforce max length = passage length (no typing past the end)
        if (value.length > this._passage.length) {
            value = value.slice(0, this._passage.length);
            this._inputEl.value = value;
        }

        this._typed = value;

        // First keystroke → notify caller (starts the timer)
        if (!this._started && this._typed.length > 0) {
            this._started = true;
            this._onFirstKey();
        }

        this._updateCharStates();
        this._emitStats();

        // Passage fully typed → notify caller
        if (this._typed.length === this._passage.length) {
            this._onComplete();
        }
    }

    _handleKeyDown(event) {
        // Let the browser handle Tab for accessibility; ignore other modified keys
        if (event.key === "Tab") return;

        // We only care about printable keys and Backspace here.
        // The actual value change is handled by the 'input' event;
        // this keydown handler just prevents special browser behaviors.
        if (event.key === "Backspace" && this._typed.length === 0) {
            event.preventDefault();
        }
    }

    /* ---------- private: stats ---------- */

    _countChars() {
        let correct = 0;
        let incorrect = 0;
        const typed = this._typed;
        const passage = this._passage;

        for (let i = 0; i < typed.length; i++) {
            if (typed[i] === passage[i]) correct++;
            else incorrect++;
        }
        return { correct, incorrect };
    }

    _emitStats() {
        const { correct, incorrect } = this._countChars();
        this._onStats({
            correct,
            incorrect,
            totalTyped: this._typed.length,
            currentIndex: Math.min(this._typed.length, this._passage.length),
        });
    }
}