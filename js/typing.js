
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
        "week", "game", "play", "open", "door", "room", "food", "milk", "cake"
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
        "virtue", "overlooked", "fastpaced", "meaningful", "achievements"
    ],

    hard: [
        "programming", "sophistication", "documentation", "valuable", "cleverness",
        "courage", "beginner", "refused", "mastery", "sophisticated",
        "disappears", "opportunity", "challenge", "capabilities", "countless",
        "universe", "wondering", "curiosity", "architecture", "complexity",
        "abstraction", "encapsulation", "polymorphism", "inheritance",
        "asynchronous", "synchronization", "concurrency", "algorithm",
        "optimization", "refactoring", "debugging", "deployment", "infrastructure",
        "configuration", "implementation", "authentication", "authorization",
        "serialization", "persistence", "reliability", "scalability", "maintainability",
        "accessibility", "responsiveness", "compatibility", "interoperability",
        "extraordinary", "simultaneously", "unquestionably", "fundamentally"
    ]
};

const SIGNS = [".", ",", "!", "?", ";", ":", "-", "'", '"'];

const NUMBERS = [
    "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
    "10", "42", "100", "365", "2024", "3.14", "99", "7", "12", "500"
];

// Smaller initial passage means fewer DOM elements.
const INITIAL_WORDS = 600;
const EXTEND_WORDS = 500;
const EXTEND_THRESHOLD_WORDS = 100;

function pickRandom(array) {
    return array[Math.floor(Math.random() * array.length)];
}

function generateChunk(pool, useSigns, useNumbers, wordCount) {
    const tokens = [];

    for (let i = 0; i < wordCount; i++) {
        let token = pickRandom(pool);

        if (useNumbers && Math.random() < 0.12) {
            token = pickRandom(NUMBERS);
        }

        if (useSigns && i < wordCount - 1 && Math.random() < 0.15) {
            token += pickRandom(SIGNS);
        }

        tokens.push(token);
    }

    return tokens.join(" ");
}

export function generatePassage(
    difficulty,
    mode,
    wordCount = INITIAL_WORDS
) {
    const pool = WORD_POOLS[difficulty] || WORD_POOLS.easy;

    const useSigns =
        mode === "words+signs" ||
        mode === "words+signs+numbers";

    const useNumbers =
        mode === "words+numbers" ||
        mode === "words+signs+numbers";

    let passage = generateChunk(
        pool,
        useSigns,
        useNumbers,
        Math.max(1, Math.floor(Number(wordCount) || INITIAL_WORDS))
    );

    if (passage.length) {
        passage = passage[0].toUpperCase() + passage.slice(1);
    }

    return passage;
}

export class TypingEngine {
    constructor({
        passageEl,
        inputEl,
        onStats,
        onFirstKey,
        onComplete
    }) {
        if (!passageEl || !inputEl) {
            throw new Error(
                "TypingEngine: passageEl and inputEl are required"
            );
        }

        this._passageEl = passageEl;
        this._inputEl = inputEl;

        this._onStats = onStats || (() => { });
        this._onFirstKey = onFirstKey || (() => { });
        this._onComplete = onComplete || (() => { });

        this._passage = "";
        this._typed = "";

        this._started = false;
        this._locked = false;
        this._unlimited = true;
        this._completed = false;

        this._difficulty = "easy";
        this._mode = "words";

        this._chars = [];

        // Positions of spaces, used for fast word counting.
        this._spacePositions = [];

        // Prevent multiple animation-frame scroll operations.
        this._scrollScheduled = false;

        this._handleInput = this._handleInput.bind(this);
        this._handleKeyDown = this._handleKeyDown.bind(this);

        this._inputEl.addEventListener("input", this._handleInput);
        this._inputEl.addEventListener("keydown", this._handleKeyDown);

        this._passageEl.addEventListener("click", () => this.focus());
    }

    setGenerationOptions(difficulty, mode) {
        if (WORD_POOLS[difficulty]) {
            this._difficulty = difficulty;
        }

        const modes = [
            "words",
            "words+signs",
            "words+signs+numbers",
            "words+numbers"
        ];

        if (modes.includes(mode)) {
            this._mode = mode;
        }
    }

    loadPassage(passage) {
        if (typeof passage === "string" && passage.length) {
            this._passage = passage;
            this._unlimited = false;
        } else {
            this._passage = generatePassage(
                this._difficulty,
                this._mode,
                INITIAL_WORDS
            );

            this._unlimited = true;
        }

        this._resetState();
        this._rebuildSpacePositions();
        this._renderPassage();
        this._emitStats();
    }

    reset() {
        this._resetState();
        this._renderPassage();
        this._emitStats();
    }

    _resetState() {
        this._typed = "";

        this._started = false;
        this._locked = false;
        this._completed = false;

        this._chars = [];
        this._spacePositions = [];

        this._scrollScheduled = false;

        this._inputEl.value = "";
        this._inputEl.disabled = false;

        this._passageEl.scrollTop = 0;
    }

    focus() {
        if (!this._locked) {
            this._inputEl.focus({ preventScroll: true });
        }
    }

    lock() {
        this._locked = true;
        this._inputEl.disabled = true;

        this._renderPassage();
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
            currentIndex: Math.min(
                this._typed.length,
                this._passage.length
            )
        };
    }

    _pool() {
        return WORD_POOLS[this._difficulty] || WORD_POOLS.easy;
    }

    _useSigns() {
        return (
            this._mode === "words+signs" ||
            this._mode === "words+signs+numbers"
        );
    }

    _useNumbers() {
        return (
            this._mode === "words+numbers" ||
            this._mode === "words+signs+numbers"
        );
    }

    // Build the space index once instead of scanning the passage
    // from the beginning on every keystroke.
    _rebuildSpacePositions() {
        this._spacePositions = [];

        for (let i = 0; i < this._passage.length; i++) {
            if (this._passage[i] === " ") {
                this._spacePositions.push(i);
            }
        }
    }

    // Binary search: count spaces before a given character index.
    _countSpacesUpTo(index) {
        let low = 0;
        let high = this._spacePositions.length;

        while (low < high) {
            const mid = (low + high) >>> 1;

            if (this._spacePositions[mid] < index) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }

        return low;
    }

    _remainingWords() {
        return (
            this._spacePositions.length -
            this._countSpacesUpTo(this._typed.length)
        );
    }

    _extendPassage() {
        const oldLength = this._passage.length;

        const chunk = generateChunk(
            this._pool(),
            this._useSigns(),
            this._useNumbers(),
            EXTEND_WORDS
        );

        // Add the separator between the old and new passage.
        this._passage += " " + chunk;

        this._spacePositions.push(oldLength);

        // Record the new spaces only.
        for (let i = 0; i < chunk.length; i++) {
            if (chunk[i] === " ") {
                this._spacePositions.push(oldLength + 1 + i);
            }
        }

        // Append only new spans. Do not recreate existing spans.
        this._appendCharacters(oldLength);
    }

    _classFor(index) {
        let className = "char";

        if (index < this._typed.length) {
            className +=
                this._typed[index] === this._passage[index]
                    ? " char--correct"
                    : " char--incorrect";
        } else if (
            index === this._typed.length &&
            !this._locked
        ) {
            className += " char--current";
        }

        return className;
    }

    // Create spans for a specific range.
    _appendCharacters(startIndex) {
        const fragment = document.createDocumentFragment();

        for (let i = startIndex; i < this._passage.length; i++) {
            const span = document.createElement("span");

            span.className = this._classFor(i);

            span.textContent =
                this._passage[i] === " "
                    ? "\u00A0"
                    : this._passage[i];

            fragment.appendChild(span);
            this._chars.push(span);
        }

        this._passageEl.appendChild(fragment);
    }

    _renderPassage() {
        this._chars = [];
        this._passageEl.replaceChildren();

        this._appendCharacters(0);
        this._scheduleScroll();
    }

    // Update only characters that have actually changed.
    _updateCharacters(previousTyped) {
        const currentTyped = this._typed;

        let start = 0;

        while (
            start < previousTyped.length &&
            start < currentTyped.length &&
            previousTyped[start] === currentTyped[start]
        ) {
            start++;
        }

        let oldEnd = previousTyped.length;
        let newEnd = currentTyped.length;

        while (
            oldEnd > start &&
            newEnd > start &&
            previousTyped[oldEnd - 1] === currentTyped[newEnd - 1]
        ) {
            oldEnd--;
            newEnd--;
        }

        for (let i = start; i < newEnd; i++) {
            if (this._chars[i]) {
                this._chars[i].className = this._classFor(i);
            }
        }

        // Remove the old caret.
        if (this._chars[oldEnd]) {
            this._chars[oldEnd].className = this._classFor(oldEnd);
        }

        // Add the new caret.
        if (this._chars[newEnd]) {
            this._chars[newEnd].className = this._classFor(newEnd);
        }
    }

    // Scroll at most once per animation frame.
    _scheduleScroll() {
        if (this._scrollScheduled) return;

        this._scrollScheduled = true;

        requestAnimationFrame(() => {
            this._scrollScheduled = false;

            const caret = this._chars[this._typed.length];

            if (!caret) return;

            const container = this._passageEl;

            const containerRect = container.getBoundingClientRect();
            const caretRect = caret.getBoundingClientRect();

            const margin = 4;

            if (caretRect.bottom > containerRect.bottom - margin) {
                container.scrollTop += caretRect.height || 30;
            } else if (caretRect.top < containerRect.top + margin) {
                container.scrollTop -= caretRect.height || 30;
            }
        });
    }

    _handleInput() {
        if (this._locked) return;

        let value = this._inputEl.value;

        if (value.length > this._passage.length) {
            value = value.slice(0, this._passage.length);
            this._inputEl.value = value;
        }

        const previousTyped = this._typed;

        this._typed = value;

        if (!this._started && this._typed.length > 0) {
            this._started = true;
            this._onFirstKey();
        }

        // Extend before reaching the end of the passage.
        if (
            this._unlimited &&
            this._remainingWords() < EXTEND_THRESHOLD_WORDS
        ) {
            this._extendPassage();
        }

        this._updateCharacters(previousTyped);

        this._scheduleScroll();

        this._emitStats();

        if (
            !this._unlimited &&
            this._typed.length === this._passage.length &&
            !this._completed
        ) {
            this._completed = true;
            this._onComplete();
        }
    }

    _handleKeyDown(event) {
        if (this._locked) {
            event.preventDefault();
            return;
        }

        if (event.key === "Tab") {
            event.preventDefault();
        }

        if (
            event.key === "Backspace" &&
            this._typed.length === 0
        ) {
            event.preventDefault();
        }
    }

    _countChars() {
        let correct = 0;
        let incorrect = 0;

        for (let i = 0; i < this._typed.length; i++) {
            if (this._typed[i] === this._passage[i]) {
                correct++;
            } else {
                incorrect++;
            }
        }

        return { correct, incorrect };
    }

    _emitStats() {
        this._onStats(this.getStats());
    }
}
