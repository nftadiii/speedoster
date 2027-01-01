/**
 * typing.js — Typing engine for Speedoster.
 *
<<<<<<< HEAD
 * Features:
 *  - 2000+ word passages (auto-extends indefinitely)
 *  - Virtualized DOM: only ~1,100 spans around the caret (no lag)
 *  - Incremental span updates: ~3 span writes per keystroke
 *  - Teleprompter auto-scroll inside fixed-height window (no manual scroll)
 *  - Spacebar-safe stats (position-based correct/incorrect)
 */

/* ---------- word pools by difficulty ---------- */

const WORD_POOLS = {
    easy: [
        "the", "and", "for", "are", "but", "not", "you", "all", "can", "had",
        "her", "was", "one", "our", "out", "day", "get", "has", "him", "his",
        "how", "man", "new", "now", "old", "see", "two", "way", "who", "boy",
        "did", "its", "let", "put", "say", "she", "too", "use", "cat", "dog",
        "sun", "run", "big", "red", "top", "box", "cup", "map", "pen", "hat",
        "tree", "book", "hand", "home", "time", "good", "word", "make", "like",
        "just", "over", "take", "only", "come", "some", "what", "when", "with",
        "have", "this", "will", "your", "from", "they", "know", "want", "been",
        "much", "very", "such", "well", "also", "back", "after", "work", "life",
        "week", "game", "play", "open", "door", "room", "food", "milk", "cake",
    ],
    medium: [
        "quick", "brown", "jumps", "lazy", "while", "behind", "distant", "hills",
        "gentle", "breeze", "carries", "scent", "quiet", "valley", "birds",
        "return", "nests", "ocean", "vast", "mysterious", "place", "creatures",
        "strange", "beautiful", "sunlit", "surface", "darkest", "trenches",
        "flourish", "corner", "journey", "thousand", "miles", "begins", "single",
        "step", "progress", "always", "visible", "effort", "compounds",
        "remarkable", "overtime", "music", "universal", "language", "mankind",
        "speaks", "heart", "words", "cannot", "crossing", "barriers", "culture",
        "effortless", "grace", "future", "invent", "innovation", "imagine",
        "tirelessly", "reading", "exercise", "body", "transport", "lands",
        "introduce", "unforgettable", "characters", "change", "patience",
        "virtue", "overlooked", "fastpaced", "meaningful", "achievements",
    ],
    hard: [
        "programming", "sophistication", "documentation", "valuable", "cleverness",
        "courage", "beginner", "refused", "mastery", "mysterious", "flourish",
        "sophisticated", "disappears", "opportunity", "challenge", "capabilities",
        "countless", "universe", "wondering", "curiosity", "remarkable",
        "compounds", "universal", "effortless", "innovation", "tirelessly",
        "transport", "unforgettable", "patience", "overlooked", "achievements",
        "architecture", "complexity", "abstraction", "encapsulation", "polymorphism",
        "inheritance", "asynchronous", "synchronization", "concurrency", "algorithm",
        "optimization", "refactoring", "debugging", "deployment", "infrastructure",
        "configuration", "implementation", "authentication", "authorization",
        "serialization", "persistence", "reliability", "scalability", "maintainability",
        "accessibility", "responsiveness", "compatibility", "interoperability",
        "extraordinary", "simultaneously", "unquestionably", "fundamentally",
    ],
};

const SIGNS = [".", ",", "!", "?", ";", ":", "-", "'", '"'];
const NUMBERS = [
    "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
    "10", "42", "100", "365", "2024", "3.14", "99", "7", "12", "500",
];

/* ---------- passage generation ---------- */

const INITIAL_WORDS = 2000;
const EXTEND_WORDS = 2000;
const EXTEND_THRESHOLD_WORDS = 200;

function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function generateChunk(pool, useSigns, useNumbers, wordCount) {
    const tokens = [];
    for (let i = 0; i < wordCount; i++) {
        let token = pickRandom(pool);
        if (useNumbers && Math.random() < 0.12) token = pickRandom(NUMBERS);
        if (useSigns && i < wordCount - 1 && Math.random() < 0.15) token += pickRandom(SIGNS);
        tokens.push(token);
    }
    return tokens.join(" ");
}

export function generatePassage(difficulty, mode, wordCount = INITIAL_WORDS) {
    const pool = WORD_POOLS[difficulty] || WORD_POOLS.easy;
    const useSigns = mode === "words+signs" || mode === "words+signs+numbers";
    const useNumbers = mode === "words+numbers" || mode === "words+signs+numbers";
    const target = Math.max(1, Math.floor(Number(wordCount) || INITIAL_WORDS));

    let text = generateChunk(pool, useSigns, useNumbers, target);
    if (text.length > 0 && /^[a-z]/.test(text)) {
        text = text[0].toUpperCase() + text.slice(1);
    }
    return text;
}

/* ---------- virtualization constants ---------- */

const WINDOW_BEFORE = 200;
const WINDOW_AFTER = 900;

/* ---------- typing engine ---------- */

export class TypingEngine {
=======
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
>>>>>>> origin/main
    constructor({ passageEl, inputEl, onStats, onFirstKey, onComplete }) {
        if (!passageEl || !inputEl) {
            throw new Error("TypingEngine: passageEl and inputEl are required");
        }

        this._passageEl = passageEl;
        this._inputEl = inputEl;

        this._onStats = typeof onStats === "function" ? onStats : () => { };
        this._onFirstKey = typeof onFirstKey === "function" ? onFirstKey : () => { };
        this._onComplete = typeof onComplete === "function" ? onComplete : () => { };

<<<<<<< HEAD
        this._passage = "";
        this._typed = "";
        this._started = false;
        this._locked = false;

        this._winStart = 0;
        this._winEnd = 0;
        this._chars = [];

        this._difficulty = "easy";
        this._mode = "words";
        this._unlimited = true;
=======
        this._passage = "";         // current passage string
        this._chars = [];           // array of <span> elements
        this._typed = "";           // characters typed so far
        this._lastPassageIndex = -1;
        this._started = false;      // has the user typed at least one char?
        this._locked = false;       // input locked (test finished)
>>>>>>> origin/main

        this._handleInput = this._handleInput.bind(this);
        this._handleKeyDown = this._handleKeyDown.bind(this);

        this._inputEl.addEventListener("input", this._handleInput);
        this._inputEl.addEventListener("keydown", this._handleKeyDown);
    }

    /* ---------- public API ---------- */

<<<<<<< HEAD
    setGenerationOptions(difficulty, mode) {
        if (WORD_POOLS[difficulty]) this._difficulty = difficulty;
        if (["words", "words+signs", "words+signs+numbers", "words+numbers"].includes(mode)) {
            this._mode = mode;
        }
    }

    loadPassage(passage) {
        if (typeof passage === "string" && passage.length > 0) {
            this._passage = passage;
            this._unlimited = false;
        } else {
            this._passage = generatePassage(this._difficulty, this._mode, INITIAL_WORDS);
            this._unlimited = true;
=======
    /**
     * Loads a fresh random passage and resets state.
     * @param {string} [passage] - optional specific passage; otherwise random
     */
    loadPassage(passage) {
        if (typeof passage === "string" && passage.length > 0) {
            this._passage = passage;
        } else {
            this._passage = this._pickRandomPassage();
>>>>>>> origin/main
        }

        this._typed = "";
        this._started = false;
        this._locked = false;
        this._inputEl.value = "";
        this._inputEl.disabled = false;

<<<<<<< HEAD
        this._winStart = 0;
        this._winEnd = 0;
        this._chars = [];

        this._renderWindow();
        this._emitStats();
        this._passageEl.scrollTop = 0;
    }

=======
        this._render();
        this._emitStats();
    }

    /** Resets the current passage without picking a new one. */
>>>>>>> origin/main
    reset() {
        this._typed = "";
        this._started = false;
        this._locked = false;
        this._inputEl.value = "";
        this._inputEl.disabled = false;
<<<<<<< HEAD

        this._winStart = 0;
        this._winEnd = 0;
        this._chars = [];

        this._renderWindow();
        this._emitStats();
        this._passageEl.scrollTop = 0;
    }

=======
        this._updateCharStates();
        this._emitStats();
    }

    /** Focuses the hidden input so the user can type immediately. */
>>>>>>> origin/main
    focus() {
        this._inputEl.focus({ preventScroll: true });
    }

<<<<<<< HEAD
    lock() {
        this._locked = true;
        this._inputEl.disabled = true;
        this._renderWindow();
    }

=======
    /** Locks input — called when the timer hits zero. */
    lock() {
        this._locked = true;
        this._inputEl.disabled = true;
    }

    /** Unlocks input (used by reset/loadPassage). */
>>>>>>> origin/main
    unlock() {
        this._locked = false;
        this._inputEl.disabled = false;
    }

<<<<<<< HEAD
=======
    /**
     * Returns current stats without emitting.
     * @returns {{correct:number, incorrect:number, totalTyped:number, currentIndex:number}}
     */
>>>>>>> origin/main
    getStats() {
        const { correct, incorrect } = this._countChars();
        return {
            correct,
            incorrect,
            totalTyped: this._typed.length,
            currentIndex: Math.min(this._typed.length, this._passage.length),
        };
    }

<<<<<<< HEAD
=======
    /** @returns {string} the current passage text */
>>>>>>> origin/main
    getPassage() {
        return this._passage;
    }

<<<<<<< HEAD
=======
    /** Removes all event listeners (for teardown). */
>>>>>>> origin/main
    destroy() {
        this._inputEl.removeEventListener("input", this._handleInput);
        this._inputEl.removeEventListener("keydown", this._handleKeyDown);
    }

<<<<<<< HEAD
    /* ---------- private: passage extension ---------- */

    _pool() {
        return WORD_POOLS[this._difficulty] || WORD_POOLS.easy;
    }

    _useSigns() {
        return this._mode === "words+signs" || this._mode === "words+signs+numbers";
    }

    _useNumbers() {
        return this._mode === "words+numbers" || this._mode === "words+signs+numbers";
    }

    _extendPassage() {
        const chunk = generateChunk(
            this._pool(),
            this._useSigns(),
            this._useNumbers(),
            EXTEND_WORDS
        );
        this._passage += " " + chunk;
    }

    _remainingWords() {
        const rest = this._passage.slice(this._typed.length);
        let count = 0;
        for (let i = 0; i < rest.length; i++) {
            if (rest[i] === " ") count++;
        }
        return count;
    }

    /* ---------- private: virtualized rendering ---------- */

    _renderWindow() {
        const caret = this._typed.length;
        const len = this._passage.length;

        let start = Math.max(0, caret - WINDOW_BEFORE);
        let end = Math.min(len, caret + WINDOW_AFTER);

        if (end - start < WINDOW_BEFORE + WINDOW_AFTER) {
            start = Math.max(0, end - (WINDOW_BEFORE + WINDOW_AFTER));
        }

        this._winStart = start;
        this._winEnd = end;

        const fragment = document.createDocumentFragment();
        const chars = new Array(end - start);

        for (let i = start; i < end; i++) {
            const ch = this._passage[i];
            const span = document.createElement("span");
            span.className = this._classFor(i);
            span.textContent = ch === " " ? "\u00A0" : ch;
            fragment.appendChild(span);
            chars[i - start] = span;
        }

        this._passageEl.textContent = "";
        this._passageEl.appendChild(fragment);
        this._chars = chars;

        this._scrollCaretIntoView();
    }

    _classFor(i) {
        const typed = this._typed;
        const passage = this._passage;
        let cls = "char";
        if (i < typed.length) {
            cls += typed[i] === passage[i] ? " char--correct" : " char--incorrect";
        } else if (i === typed.length && !this._locked) {
            cls += " char--current";
        }
        return cls;
    }

    _updateChangedChars(prevTypedLen) {
        const caret = this._typed.length;
        const start = this._winStart;

        if (prevTypedLen !== caret) {
            const oldIdx = prevTypedLen - start;
            if (oldIdx >= 0 && oldIdx < this._chars.length) {
                this._chars[oldIdx].className = this._classFor(prevTypedLen);
            }
        }

        const lo = Math.min(prevTypedLen, caret);
        const hi = Math.max(prevTypedLen, caret);
        for (let i = lo; i < hi; i++) {
            const idx = i - start;
            if (idx >= 0 && idx < this._chars.length) {
                this._chars[idx].className = this._classFor(i);
            }
        }

        const newIdx = caret - start;
        if (newIdx >= 0 && newIdx < this._chars.length) {
            this._chars[newIdx].className = this._classFor(caret);
        }
    }

    _scrollCaretIntoView() {
        const caret = this._typed.length;
        const idx = caret - this._winStart;
        const el = this._chars[idx];
        if (!el) return;

        const container = this._passageEl;
        const elTop = el.offsetTop;
        const elBottom = elTop + el.offsetHeight;
        const viewTop = container.scrollTop;
        const viewBottom = viewTop + container.clientHeight;
        const lineH = el.offsetHeight || 28;
        const buffer = lineH * 2;

        if (elBottom + buffer > viewBottom) {
            container.scrollTop = elBottom + buffer - container.clientHeight;
        } else if (elTop - buffer < viewTop) {
            container.scrollTop = Math.max(0, elTop - buffer);
=======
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
>>>>>>> origin/main
        }
    }

    /* ---------- private: input handling ---------- */

    _handleInput() {
        if (this._locked) return;

<<<<<<< HEAD
        if (this._unlimited && this._remainingWords() < EXTEND_THRESHOLD_WORDS) {
            this._extendPassage();
        }

        let value = this._inputEl.value;
=======
        let value = this._inputEl.value;

        // Enforce max length = passage length (no typing past the end)
>>>>>>> origin/main
        if (value.length > this._passage.length) {
            value = value.slice(0, this._passage.length);
            this._inputEl.value = value;
        }

<<<<<<< HEAD
        const prevLen = this._typed.length;
        this._typed = value;

=======
        this._typed = value;

        // First keystroke → notify caller (starts the timer)
>>>>>>> origin/main
        if (!this._started && this._typed.length > 0) {
            this._started = true;
            this._onFirstKey();
        }

<<<<<<< HEAD
        const caret = this._typed.length;
        const nearStart = caret - this._winStart < 50 && this._winStart > 0;
        const nearEnd = this._winEnd - caret < 50 && this._winEnd < this._passage.length;

        if (nearStart || nearEnd) {
            this._renderWindow();
        } else {
            this._updateChangedChars(prevLen);
            this._scrollCaretIntoView();
        }

        this._emitStats();

        if (!this._unlimited && this._typed.length === this._passage.length) {
=======
        this._updateCharStates();
        this._emitStats();

        // Passage fully typed → notify caller
        if (this._typed.length === this._passage.length) {
>>>>>>> origin/main
            this._onComplete();
        }
    }

    _handleKeyDown(event) {
<<<<<<< HEAD
        if (event.key === "Tab") return;
=======
        // Let the browser handle Tab for accessibility; ignore other modified keys
        if (event.key === "Tab") return;

        // We only care about printable keys and Backspace here.
        // The actual value change is handled by the 'input' event;
        // this keydown handler just prevents special browser behaviors.
>>>>>>> origin/main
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
<<<<<<< HEAD
=======

>>>>>>> origin/main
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