/**
 * typing.js — Typing engine for Speedoster.
 *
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
    constructor({ passageEl, inputEl, onStats, onFirstKey, onComplete }) {
        if (!passageEl || !inputEl) {
            throw new Error("TypingEngine: passageEl and inputEl are required");
        }

        this._passageEl = passageEl;
        this._inputEl = inputEl;

        this._onStats = typeof onStats === "function" ? onStats : () => { };
        this._onFirstKey = typeof onFirstKey === "function" ? onFirstKey : () => { };
        this._onComplete = typeof onComplete === "function" ? onComplete : () => { };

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

        this._handleInput = this._handleInput.bind(this);
        this._handleKeyDown = this._handleKeyDown.bind(this);

        this._inputEl.addEventListener("input", this._handleInput);
        this._inputEl.addEventListener("keydown", this._handleKeyDown);
    }

    /* ---------- public API ---------- */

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
        }

        this._typed = "";
        this._started = false;
        this._locked = false;
        this._inputEl.value = "";
        this._inputEl.disabled = false;

        this._winStart = 0;
        this._winEnd = 0;
        this._chars = [];

        this._renderWindow();
        this._emitStats();
        this._passageEl.scrollTop = 0;
    }

    reset() {
        this._typed = "";
        this._started = false;
        this._locked = false;
        this._inputEl.value = "";
        this._inputEl.disabled = false;

        this._winStart = 0;
        this._winEnd = 0;
        this._chars = [];

        this._renderWindow();
        this._emitStats();
        this._passageEl.scrollTop = 0;
    }

    focus() {
        this._inputEl.focus({ preventScroll: true });
    }

    lock() {
        this._locked = true;
        this._inputEl.disabled = true;
        this._renderWindow();
    }

    unlock() {
        this._locked = false;
        this._inputEl.disabled = false;
    }

    getStats() {
        const { correct, incorrect } = this._countChars();
        return {
            correct,
            incorrect,
            totalTyped: this._typed.length,
            currentIndex: Math.min(this._typed.length, this._passage.length),
        };
    }

    getPassage() {
        return this._passage;
    }

    destroy() {
        this._inputEl.removeEventListener("input", this._handleInput);
        this._inputEl.removeEventListener("keydown", this._handleKeyDown);
    }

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
        }
    }

    /* ---------- private: input handling ---------- */

    _handleInput() {
        if (this._locked) return;

        if (this._unlimited && this._remainingWords() < EXTEND_THRESHOLD_WORDS) {
            this._extendPassage();
        }

        let value = this._inputEl.value;
        if (value.length > this._passage.length) {
            value = value.slice(0, this._passage.length);
            this._inputEl.value = value;
        }

        const prevLen = this._typed.length;
        this._typed = value;

        if (!this._started && this._typed.length > 0) {
            this._started = true;
            this._onFirstKey();
        }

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
            this._onComplete();
        }
    }

    _handleKeyDown(event) {
        if (event.key === "Tab") return;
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