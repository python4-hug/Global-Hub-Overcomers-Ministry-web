/* ============================================================
   GH DEVOTIONAL GUIDE — COMPLETE REWRITE
   Global Hub Overcomers Ministries (GHOM)
   ============================================================
   This file replaces the previous multi-part script.js.

   Preserved features:
     - Loading screen (minimum 7s, from original bottom block)
     - Current devotional date badge (from original bottom block)
     - Dark/light theme toggle with persistence
     - Mobile hamburger menu with overlay, Escape, resize, and
       in-menu link auto-close
     - FAQ accordion (single-open, keyboard accessible)
     - Back-to-top button
     - Copyright year
     - Mobile quick navigation with focus management
     - Accessible in-page anchor navigation
     - Daily devotional rendering from window.GH_DEVOTIONAL_LIBRARY
       (falls back to the hard-coded DEVOTIONALS array)
     - Bible verse and daily prayer rendering
     - Copy / share Bible verse and prayer
     - Bookmarks (save / remove saved devotionals)
     - Mark-completed devotionals
     - Daily reflections (form + storage + restoration)
     - Spiritual journey statistics
     - Bible study resources and reading plan (structured, optional)
     - Devotional search
     - Previous / next devotional date navigation
     - Prayer request form (local storage)
     - Testimony form (local storage)
     - Daily commitment button
     - Personal data export and reset
     - Diagnostic validation of devotional data
     - Global init routine and defensive error handling

   Field-shape contract for window.GH_DEVOTIONAL_LIBRARY:
     date, title, bibleReading, memoryVerse {reference, text},
     keyMessage, introduction, scripture, reflection, lessons
     (strings OR {title, content}), reflectionQuestion,
     practicalApplication, prayer, declaration, closingThought,
     tags, author, status
   ============================================================ */

"use strict";

/* ============================================================
   1. CONFIGURATION AND CONSTANTS
   ============================================================ */

const GH_DEVOTIONAL_CONFIG = {
    ministryName: "Global Hub Overcomers Ministries",
    ministryShortName: "GHOM",
    websiteName: "GH Devotional Guide",
    timezone: "Africa/Lagos",
    dateLocale: "en-NG",
    defaultTheme: "light",
    storagePrefix: "ghDevotionalGuide_"
};

/* ============================================================
   2. GENERAL DOM HELPERS
   ============================================================ */

/**
 * Resolve an element by id. Accepts both "foo" and "#foo" for
 * compatibility with the original call sites.
 */
function getElement(id) {
    if (!id) return null;
    const cleanId = String(id).replace(/^#/, "");
    return document.getElementById(cleanId);
}

/**
 * Resolve multiple elements by CSS selector.
 */
function getElements(selector) {
    return document.querySelectorAll(selector);
}

/**
 * Set textContent if the element exists.
 */
function setText(id, value) {
    const element = getElement(id);
    if (!element) return;
    element.textContent = value == null ? "" : String(value);
}

/**
 * Set an attribute if the element exists.
 */
function setAttribute(id, attribute, value) {
    const element = getElement(id);
    if (!element) return;
    element.setAttribute(attribute, String(value));
}

function showElement(id) {
    const element = getElement(id);
    if (element) element.hidden = false;
}

function hideElement(id) {
    const element = getElement(id);
    if (element) element.hidden = true;
}

/**
 * Display a status message.
 * `target` may be either an element id string or an HTMLElement.
 */
function showStatus(target, message, type = "info") {
    const element =
        typeof target === "string" ? getElement(target) : target;
    if (!element) return;
    element.textContent = message;
    element.dataset.statusType = type;
    element.hidden = false;
}

/* ============================================================
   3. DATE AND TIMEZONE UTILITIES (AFRICA/LAGOS)
   ============================================================ */

function getLagosDateKey(date = new Date()) {
    const formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: GH_DEVOTIONAL_CONFIG.timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    });
    const parts = formatter.formatToParts(date);
    const year = parts.find(p => p.type === "year")?.value;
    const month = parts.find(p => p.type === "month")?.value;
    const day = parts.find(p => p.type === "day")?.value;
    return `${year}-${month}-${day}`;
}

function getLagosToday() {
    return parseDateKey(getLagosDateKey());
}

function isValidDateKey(dateKey) {
    if (typeof dateKey !== "string") return false;
    const match = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
}

function parseDateKey(dateKey) {
    if (!isValidDateKey(dateKey)) return null;
    const [year, month, day] = dateKey.split("-").map(Number);
    return new Date(year, month - 1, day, 12, 0, 0);
}

function formatDateKey(dateKey, options = {}) {
    const date = parseDateKey(dateKey);
    if (!date) return "Invalid date";
    const defaults = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    };
    return new Intl.DateTimeFormat(GH_DEVOTIONAL_CONFIG.dateLocale, {
        ...defaults,
        ...options,
        timeZone: GH_DEVOTIONAL_CONFIG.timezone
    }).format(date);
}

function formatShortDate(dateKey) {
    return formatDateKey(dateKey, {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: undefined
    });
}

function addDaysToDateKey(dateKey, amount) {
    const date = parseDateKey(dateKey);
    if (!date || !Number.isInteger(amount)) return null;
    date.setDate(date.getDate() + amount);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function getLagosDateTimeLabel() {
    return new Intl.DateTimeFormat(GH_DEVOTIONAL_CONFIG.dateLocale, {
        timeZone: GH_DEVOTIONAL_CONFIG.timezone,
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    }).format(new Date());
}

/* ============================================================
   4. STORAGE HELPERS
   ============================================================ */

function getStorageKey(name) {
    return `${GH_DEVOTIONAL_CONFIG.storagePrefix}${name}`;
}

function readStoredData(name, fallback = null) {
    try {
        const key = getStorageKey(name);
        const stored = localStorage.getItem(key);
        if (stored === null) return fallback;
        return JSON.parse(stored);
    } catch (error) {
        console.warn(`Unable to read stored data: ${name}`, error);
        return fallback;
    }
}

function writeStoredData(name, value) {
    try {
        localStorage.setItem(getStorageKey(name), JSON.stringify(value));
        return true;
    } catch (error) {
        console.warn(`Unable to save data: ${name}`, error);
        return false;
    }
}

function removeStoredData(name) {
    try {
        localStorage.removeItem(getStorageKey(name));
        return true;
    } catch (error) {
        console.warn(`Unable to remove stored data: ${name}`, error);
        return false;
    }
}

function isLocalStorageAvailable() {
    try {
        const testKey = "__gh_storage_test__";
        localStorage.setItem(testKey, "test");
        localStorage.removeItem(testKey);
        return true;
    } catch (error) {
        console.warn(
            "GH Devotional Guide: Local storage is unavailable.",
            error
        );
        return false;
    }
}

/* ============================================================
   5. DEVOTIONAL DATA ACCESS
   ============================================================ */

/**
 * Hard-coded fallback. Kept for backward compatibility with the
 * original file. Any entry present in window.GH_DEVOTIONAL_LIBRARY
 * with the same date takes priority.
 */
const DEVOTIONALS = [
    {
        date: "2026-10-19",
        title: "Hungering and Thirsting for Righteousness",
        theme: "Spiritual Hunger",
        scripture: "Matthew 5:6",
        scriptureText:
            "Blessed are they which do hunger and thirst after righteousness: for they shall be filled.",
        introduction:
            "God desires His children to develop a deep hunger for His righteousness.",
        message:
            "Spiritual growth begins when we desire God's presence and choose to live according to His Word.",
        keyPoints: [
            "Seek God sincerely.",
            "Desire righteousness above worldly things.",
            "Trust God to satisfy your spiritual hunger."
        ],
        reflectionQuestion:
            "What can you change today to pursue God's righteousness more sincerely?",
        practicalApplication:
            "Spend time in prayer and study God's Word today.",
        prayer:
            "Father, give me a deep hunger for Your righteousness. Help me to live according to Your Word. In Jesus' name, Amen.",
        declaration:
            "My heart hungers and thirsts for God's righteousness, and He satisfies me.",
        closingThought:
            "A heart that sincerely seeks God will never be disappointed.",
        author: "GHOM"
    }
];

/**
 * Normalise a library entry into the shape consumed by the
 * rest of the script. Preserves library-specific fields so the
 * extended HTML IDs (devotionalVerse, devotionalReference,
 * scriptureReading) can be filled too.
 */
function normalizeLibraryDevotional(entry) {
    if (!entry || typeof entry !== "object") return null;

    const memoryVerse =
        entry.memoryVerse && typeof entry.memoryVerse === "object"
            ? entry.memoryVerse
            : {};

    const tags = Array.isArray(entry.tags)
        ? entry.tags.filter(t => typeof t === "string" && t.trim())
        : [];

    // Lessons -> keyPoints. Supports strings and {title, content}.
    let keyPoints = [];
    if (Array.isArray(entry.keyPoints)) {
        keyPoints = entry.keyPoints.filter(
            p => typeof p === "string" && p.trim()
        );
    }
    if (keyPoints.length === 0 && Array.isArray(entry.lessons)) {
        keyPoints = entry.lessons
            .map(lesson => {
                if (typeof lesson === "string") return lesson.trim();
                if (lesson && typeof lesson === "object") {
                    const title =
                        typeof lesson.title === "string"
                            ? lesson.title.trim()
                            : "";
                    const content =
                        typeof lesson.content === "string"
                            ? lesson.content.trim()
                            : "";
                    if (title && content) return `${title}: ${content}`;
                    return title || content || "";
                }
                return "";
            })
            .filter(Boolean);
    }

    return {
        // Preserve original fields (harmless, useful for search).
        ...entry,

        // Normalised fields used by the renderer.
        date: entry.date,
        title: entry.title || "",
        theme: entry.theme || tags[0] || "",
        scripture: memoryVerse.reference || entry.scripture || "",
        scriptureText:
            memoryVerse.text || entry.scriptureText || entry.scripture || "",
        introduction: entry.introduction || "",
        message:
            entry.keyMessage ||
            entry.message ||
            entry.reflection ||
            "",
        keyPoints: keyPoints,
        reflectionQuestion: entry.reflectionQuestion || "",
        practicalApplication: entry.practicalApplication || "",
        prayer: entry.prayer || "",
        declaration: entry.declaration || "",
        closingThought: entry.closingThought || "",
        author: entry.author || GH_DEVOTIONAL_CONFIG.ministryShortName,

        // Library-specific extended fields.
        bibleReading: entry.bibleReading || "",
        memoryVerseReference: memoryVerse.reference || "",
        memoryVerseText: memoryVerse.text || "",
        reflection: entry.reflection || "",
        tags: tags
    };
}

function getLibraryDevotionals() {
    if (!Array.isArray(window.GH_DEVOTIONAL_LIBRARY)) {
        return [];
    }
    return window.GH_DEVOTIONAL_LIBRARY
        .map(normalizeLibraryDevotional)
        .filter(Boolean);
}

/**
 * Union of the hard-coded fallback and the library.
 * Library entries win when both define the same date.
 */
function getAllDevotionals() {
    const merged = new Map();
    DEVOTIONALS.forEach(entry => {
        if (entry && entry.date) merged.set(entry.date, entry);
    });
    getLibraryDevotionals().forEach(entry => {
        merged.set(entry.date, entry);
    });
    return Array.from(merged.values());
}

function getDevotionalByDate(dateKey) {
    if (!isValidDateKey(dateKey)) return null;
    return getAllDevotionals().find(d => d.date === dateKey) || null;
}

function getTodaysDevotional() {
    return getDevotionalByDate(getLagosDateKey());
}

function isValidDevotional(devotional) {
    if (!devotional || typeof devotional !== "object") return false;
    const required = ["date", "title", "scripture", "message", "prayer"];
    const hasFields = required.every(
        field =>
            typeof devotional[field] === "string" &&
            devotional[field].trim().length > 0
    );
    return hasFields && isValidDateKey(devotional.date);
}

function getValidDevotionalByDate(dateKey) {
    const devotional = getDevotionalByDate(dateKey);
    if (!devotional) return null;
    if (!isValidDevotional(devotional)) {
        console.warn(
            "The devotional has missing or invalid fields:",
            dateKey
        );
        return null;
    }
    return devotional;
}

function validateDevotionalData() {
    const seen = new Set();
    getAllDevotionals().forEach((devotional, index) => {
        const where = `DEVOTIONALS/library entry ${index + 1}`;
        if (!devotional || typeof devotional !== "object") {
            console.warn(`${where} is not a valid devotional object.`);
            return;
        }
        if (!isValidDateKey(devotional.date)) {
            console.warn(`${where} has an invalid date:`, devotional.date);
        }
        if (seen.has(devotional.date)) {
            console.warn(
                `Duplicate devotional date found: ${devotional.date}`
            );
        }
        seen.add(devotional.date);
        if (!isValidDevotional(devotional)) {
            console.warn(
                `${where} is missing one or more required fields.`
            );
        }
    });
}

/* ============================================================
   6. DEVOTIONAL RENDERING
   ============================================================ */

function updateDailyDateDisplay() {
    const todayKey = getLagosDateKey();
    const candidates = ["dailyDate", "currentDate", "todayDate"];
    candidates.forEach(id => {
        const el = getElement(id);
        if (el) el.textContent = formatDateKey(todayKey);
    });
    const welcome = getElement("welcomeDate");
    if (welcome) welcome.textContent = formatDateKey(todayKey);
    const hero = getElement("heroDate");
    if (hero) hero.textContent = formatDateKey(todayKey);
    return todayKey;
}

function displayDevotionalField(elementId, value) {
    const element = getElement(elementId);
    if (!element) return;
    element.textContent = typeof value === "string" ? value : "";
}

function displayDevotionalKeyPoints(keyPoints) {
    const list = getElement("devotionalKeyPoints");
    if (!list) return;
    list.replaceChildren();
    if (!Array.isArray(keyPoints) || keyPoints.length === 0) {
        const item = document.createElement("li");
        item.textContent =
            "Read the Scripture and consider how to apply it today.";
        list.appendChild(item);
        return;
    }
    keyPoints.forEach(point => {
        if (typeof point !== "string" || !point.trim()) return;
        const item = document.createElement("li");
        item.textContent = point;
        list.appendChild(item);
    });
}

function displayDevotionalDate(devotional) {
    const el = getElement("devotionalDate");
    if (!el) return;
    el.textContent = formatDateKey(devotional.date);
}

function displayMissingDevotional(dateKey) {
    const container =
        getElement("devotionalContent") ||
        getElement("dailyDevotionalContent");
    const missing = getElement("missingDevotionalMessage");
    const formatted = formatDateKey(dateKey);
    const message =
        `Today's devotional for ${formatted} has not been added yet. ` +
        "Please check back later or contact the ministry team.";

    if (container) container.hidden = true;

    if (missing) {
        missing.textContent = message;
        missing.hidden = false;
        return;
    }

    const section = getElement("daily-devotional");
    if (!section) {
        console.warn(message);
        return;
    }
    let fallback = getElement("devotionalMissingFallback");
    if (!fallback) {
        fallback = document.createElement("div");
        fallback.id = "devotionalMissingFallback";
        fallback.className = "missing-devotional-message";
        fallback.setAttribute("role", "status");
        fallback.setAttribute("aria-live", "polite");
        section.appendChild(fallback);
    }
    fallback.textContent = message;
    fallback.hidden = false;
}

function hideMissingDevotionalMessage() {
    const missing = getElement("missingDevotionalMessage");
    if (missing) missing.hidden = true;

    const fallback = getElement("devotionalMissingFallback");
    if (fallback) fallback.hidden = true;

    const container =
        getElement("devotionalContent") ||
        getElement("dailyDevotionalContent");
    if (container) container.hidden = false;
}

/**
 * Render a devotional into every available homepage element.
 * Elements that do not exist in the HTML are silently skipped.
 */
function renderDevotional(devotional) {
    if (!isValidDevotional(devotional)) {
        console.warn(
            "Cannot render an invalid devotional.",
            devotional && devotional.date
        );
        return false;
    }

    hideMissingDevotionalMessage();

    // Identity
    displayDevotionalField("devotionalTitle", devotional.title);
    displayDevotionalField("devotionalTheme", devotional.theme || "");
    displayDevotionalDate(devotional);

    // Scripture (multiple IDs, all optional).
    displayDevotionalField("devotionalScripture", devotional.scripture);
    displayDevotionalField(
        "devotionalScriptureText",
        devotional.scriptureText || ""
    );
    displayDevotionalField(
        "devotionalReference",
        devotional.memoryVerseReference || devotional.scripture || ""
    );
    displayDevotionalField(
        "devotionalVerse",
        devotional.memoryVerseText || devotional.scriptureText || ""
    );
    displayDevotionalField(
        "scriptureReading",
        devotional.bibleReading || ""
    );

      // Main body
    displayDevotionalField(
        "devotionalIntroduction",
        devotional.introduction || ""
    );
    displayDevotionalField("devotionalMessage", devotional.message);
    displayDevotionalField(
        "devotionalReflectionQuestion",
        devotional.reflectionQuestion || ""
    );
    displayDevotionalField(
        "devotionalApplication",
        devotional.practicalApplication || ""
    );
    displayDevotionalField("devotionalPrayer", devotional.prayer);
    displayDevotionalField(
        "devotionalDeclaration",
        devotional.declaration || ""
    );
    displayDevotionalField(
        "devotionalClosingThought",
        devotional.closingThought || ""
    );
    displayDevotionalField(
        "devotionalAuthor",
        devotional.author || GH_DEVOTIONAL_CONFIG.ministryShortName
    );

    // Key points
    displayDevotionalKeyPoints(devotional.keyPoints);

    // Page title
    document.title =
        `${devotional.title} | ${GH_DEVOTIONAL_CONFIG.websiteName}`;

    // Global state
    window.currentGHDevotionalDate = devotional.date;
    window.currentGHDevotional = devotional;

    return true;
}

function loadTodaysDevotional() {
    const todayKey = updateDailyDateDisplay();
    const devotional = getValidDevotionalByDate(todayKey);

    if (!devotional) {
        displayMissingDevotional(todayKey);
        window.currentGHDevotionalDate = todayKey;
        window.currentGHDevotional = null;
        document.title =
            `${GH_DEVOTIONAL_CONFIG.websiteName} | ${formatDateKey(todayKey)}`;
        return false;
    }
    return renderDevotional(devotional);
}

function getDevotionalCount() {
    return getAllDevotionals().length;
}

function getValidDevotionalCount() {
    return getAllDevotionals().filter(isValidDevotional).length;
}

function hasDevotionalForDate(dateKey) {
    return Boolean(getValidDevotionalByDate(dateKey));
}

function isTodaysDevotionalAvailable() {
    return hasDevotionalForDate(getLagosDateKey());
}

function setDateLabel(elementId, dateKey) {
    const el = getElement(elementId);
    if (!el) return;
    if (!isValidDateKey(dateKey)) {
        el.textContent = "";
        return;
    }
    el.textContent = formatDateKey(dateKey);
}

function updateAllDateLabels() {
    const todayKey = getLagosDateKey();
    ["dailyDate", "currentDate", "todayDate", "welcomeDate", "heroDate"]
        .forEach(id => setDateLabel(id, todayKey));
    return todayKey;
}

/* ============================================================
   7. BIBLE VERSE AND DAILY PRAYER
   ============================================================ */

function getTodaysBibleVerse() {
    const devotional = getTodaysDevotional();
    if (!devotional) return null;
    return {
        reference: devotional.scripture || "",
        text: devotional.scriptureText || ""
    };
}

function renderTodaysBibleVerse() {
    const devotional = getTodaysDevotional();
    const verse = getElement("dailyBibleVerse");
    const reference = getElement("dailyBibleReference");

    if (!devotional) {
        if (verse) {
            verse.textContent =
                "Today's Bible verse will appear here when the devotional is available.";
        }
        if (reference) reference.textContent = "";
        return false;
    }

    if (verse) {
        verse.textContent =
            devotional.scriptureText ||
            "The Scripture text has not been added yet.";
    }
    if (reference) reference.textContent = devotional.scripture || "";
    return true;
}

function getTodaysPrayer() {
    const devotional = getTodaysDevotional();
    return devotional ? devotional.prayer || "" : "";
}

function renderTodaysPrayer() {
    const el = getElement("dailyPrayer");
    if (!el) return false;
    const prayer = getTodaysPrayer();
    if (!prayer) {
        el.textContent =
            "Today's prayer will appear here when the devotional is available.";
        return false;
    }
    el.textContent = prayer;
    return true;
}

function renderDailyScriptureContent() {
    renderTodaysBibleVerse();
    renderTodaysPrayer();
}

/* ============================================================
   8. COPY, SHARE, AND ANNOUNCEMENTS
   ============================================================ */

async function copyTextToClipboard(text) {
    if (typeof text !== "string" || !text.trim()) return false;

    if (
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === "function"
    ) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (error) {
            console.warn("Clipboard API copy failed.", error);
        }
    }

    const temp = document.createElement("textarea");
    temp.value = text;
    temp.setAttribute("readonly", "");
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    temp.style.pointerEvents = "none";
    temp.style.left = "-9999px";
    document.body.appendChild(temp);
    temp.select();
    temp.setSelectionRange(0, temp.value.length);

    let copied = false;
    try {
        copied = document.execCommand("copy");
    } catch (error) {
        console.warn("Clipboard fallback failed.", error);
    }
    temp.remove();
    return copied;
}

async function shareTextContent(title, text) {
    if (typeof text !== "string" || !text.trim()) {
        return { success: false, method: "none" };
    }

    if (typeof navigator.share === "function") {
        try {
            await navigator.share({ title, text });
            return { success: true, method: "share" };
        } catch (error) {
            if (error && error.name === "AbortError") {
                return { success: false, method: "cancelled" };
            }
            console.warn("Native sharing failed.", error);
        }
    }

    const copied = await copyTextToClipboard(text);
    return { success: copied, method: copied ? "copy" : "none" };
}

function buildBibleVerseShareText() {
    const devotional = getTodaysDevotional();
    if (!devotional) return "";
    return [
        "GH Devotional Guide",
        "",
        devotional.scripture || "",
        devotional.scriptureText || "",
        "",
        `Daily Devotional: ${devotional.title}`,
        `Date: ${formatDateKey(devotional.date)}`,
        "",
        "Global Hub Overcomers Ministries (GHOM)"
    ].join("\n");
}

function buildPrayerShareText() {
    const devotional = getTodaysDevotional();
    if (!devotional) return "";
    return [
        "GH Devotional Guide — Daily Prayer",
        "",
        `Today's Devotional: ${devotional.title}`,
        `Date: ${formatDateKey(devotional.date)}`,
        "",
        devotional.prayer,
        "",
        "Global Hub Overcomers Ministries (GHOM)"
    ].join("\n");
}

async function handleCopyBibleVerse() {
    const text = buildBibleVerseShareText();
    if (!text) {
        announceToUser("Today's Bible verse is not available yet.");
        return;
    }
    const copied = await copyTextToClipboard(text);
    announceToUser(
        copied
            ? "Today's Bible verse has been copied successfully."
            : "Sorry, the Bible verse could not be copied. Please try again."
    );
}

async function handleShareBibleVerse() {
    const text = buildBibleVerseShareText();
    if (!text) {
        announceToUser("Today's Bible verse is not available for sharing yet.");
        return;
    }
    const result = await shareTextContent("Today's Bible Verse", text);
    if (result.success && result.method === "share") {
        announceToUser("The Bible verse has been shared.");
        return;
    }
    if (result.success && result.method === "copy") {
        announceToUser(
            "Sharing is not supported here, so the Bible verse was copied instead."
        );
        return;
    }
    if (result.method === "cancelled") return;
    announceToUser(
        "The Bible verse could not be shared. Please try again."
    );
}

async function handleCopyPrayer() {
    const text = buildPrayerShareText();
    if (!text) {
        announceToUser("Today's prayer is not available yet.");
        return;
    }
    const copied = await copyTextToClipboard(text);
    announceToUser(
        copied
            ? "Today's prayer has been copied successfully."
            : "Sorry, the prayer could not be copied. Please try again."
    );
}

async function handleSharePrayer() {
    const text = buildPrayerShareText();
    if (!text) {
        announceToUser("Today's prayer is not available for sharing yet.");
        return;
    }
    const result = await shareTextContent("Today's Prayer", text);
    if (result.success && result.method === "share") {
        announceToUser("The prayer has been shared.");
        return;
    }
    if (result.success && result.method === "copy") {
        announceToUser(
            "Sharing is not supported here, so the prayer was copied instead."
        );
        return;
    }
    if (result.method === "cancelled") return;
    announceToUser(
        "The prayer could not be shared. Please try again."
    );
}

function announceToUser(message) {
    const live = getElement("liveAnnouncement");
    if (live) {
        live.textContent = message;
        return;
    }
    console.info(message);
}

function initializeBibleVerseAndPrayerActions() {
    const actions = [
        { id: "copyBibleVerse", handler: handleCopyBibleVerse },
        { id: "shareBibleVerse", handler: handleShareBibleVerse },
        { id: "copyPrayer", handler: handleCopyPrayer },
        { id: "sharePrayer", handler: handleSharePrayer }
    ];
    actions.forEach(({ id, handler }) => {
        const button = getElement(id);
        if (!button) return;
        if (button.dataset.ghActionInitialized === "true") return;
        button.addEventListener("click", handler);
        button.dataset.ghActionInitialized = "true";
    });
}

/* ============================================================
   9. BOOKMARKS AND SAVED DEVOTIONALS
   ============================================================ */

function getSavedDevotionalDates() {
    const dates = readStoredData("savedDevotionals", []);
    if (!Array.isArray(dates)) return [];
    return dates.filter(isValidDateKey);
}

function isDevotionalSaved(dateKey) {
    if (!isValidDateKey(dateKey)) return false;
    return getSavedDevotionalDates().includes(dateKey);
}

function saveDevotional(dateKey) {
    const devotional = getValidDevotionalByDate(dateKey);
    if (!devotional) {
        announceToUser(
            "This devotional cannot be saved because its content is unavailable."
        );
        return false;
    }
    const savedDates = getSavedDevotionalDates();
    if (savedDates.includes(dateKey)) return true;
    savedDates.push(dateKey);
    if (!writeStoredData("savedDevotionals", savedDates)) {
        announceToUser("Your devotional could not be saved on this device.");
        return false;
    }
    renderSavedDevotionals();
    updateSpiritualJourneyStats();
    updateBookmarkButton();
    announceToUser("Devotional saved successfully.");
    return true;
}

function removeSavedDevotional(dateKey) {
    const savedDates = getSavedDevotionalDates();
    const updated = savedDates.filter(d => d !== dateKey);
    if (!writeStoredData("savedDevotionals", updated)) {
        announceToUser("The saved devotional could not be removed.");
        return false;
    }
    renderSavedDevotionals();
    updateSpiritualJourneyStats();
    updateBookmarkButton();
    announceToUser("Devotional removed from saved items.");
    return true;
}

function toggleSavedDevotional(dateKey) {
    return isDevotionalSaved(dateKey)
        ? removeSavedDevotional(dateKey)
        : saveDevotional(dateKey);
}

function updateBookmarkButton() {
    const button = getElement("saveDevotionalButton");
    if (!button) return;
    const currentDate =
        window.currentGHDevotionalDate || getLagosDateKey();
    const saved = isDevotionalSaved(currentDate);
    button.textContent = saved ? "Remove Bookmark" : "Save Devotional";
    button.setAttribute("aria-pressed", saved ? "true" : "false");
    button.dataset.saved = saved ? "true" : "false";
}

function handleSaveDevotionalClick() {
    const currentDate =
        window.currentGHDevotionalDate || getLagosDateKey();
    toggleSavedDevotional(currentDate);
}

function initializeBookmarkButton() {
    const button = getElement("saveDevotionalButton");
    if (!button) return;
    if (button.dataset.ghBookmarkInitialized === "true") return;
    button.addEventListener("click", handleSaveDevotionalClick);
    button.dataset.ghBookmarkInitialized = "true";
    updateBookmarkButton();
}

function createSavedDevotionalCard(devotional) {
    const article = document.createElement("article");
    article.className = "saved-devotional-card";

    const heading = document.createElement("h3");
    heading.textContent = devotional.title;

    const reference = document.createElement("p");
    reference.className = "saved-devotional-reference";
    reference.textContent = devotional.scripture;

    const date = document.createElement("p");
    date.className = "saved-devotional-date";
    date.textContent = formatDateKey(devotional.date);

    const preview = document.createElement("p");
    preview.className = "saved-devotional-preview";
    const message = devotional.message || "";
    preview.textContent =
        message.length > 180 ? `${message.slice(0, 180)}…` : message;

    const actions = document.createElement("div");
    actions.className = "saved-devotional-actions";

    const readButton = document.createElement("button");
    readButton.type = "button";
    readButton.textContent = "Read Devotional";
    readButton.className = "button button-primary";
    readButton.addEventListener("click", () =>
        navigateToSavedDevotional(devotional.date)
    );

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.className = "button button-secondary";
    removeButton.addEventListener("click", () =>
        removeSavedDevotional(devotional.date)
    );

    actions.append(readButton, removeButton);
    article.append(heading, reference, date, preview, actions);
    return article;
}

function renderSavedDevotionals() {
    const list = getElement("savedDevotionalsList");
    const emptyState = getElement("savedEmptyState");
    if (!list) return;

    list.replaceChildren();

    const savedDevotionals = getSavedDevotionalDates()
        .map(dateKey => getValidDevotionalByDate(dateKey))
        .filter(Boolean)
        .sort((a, b) => b.date.localeCompare(a.date));

    if (savedDevotionals.length === 0) {
        if (emptyState) emptyState.hidden = false;
        list.hidden = true;
        return;
    }
    if (emptyState) emptyState.hidden = true;
    list.hidden = false;
    savedDevotionals.forEach(devotional => {
        list.appendChild(createSavedDevotionalCard(devotional));
    });
}

function navigateToSavedDevotional(dateKey) {
    const devotional = getValidDevotionalByDate(dateKey);
    if (!devotional) {
        announceToUser(
            "This devotional is no longer available in the devotional data."
        );
        return;
    }
    renderDevotional(devotional);
    displayDevotionalField(
        "dailyBibleVerse",
        devotional.scriptureText || ""
    );
    displayDevotionalField(
        "dailyBibleReference",
        devotional.scripture || ""
    );
    displayDevotionalField("dailyPrayer", devotional.prayer || "");

    window.currentGHDevotionalDate = devotional.date;
    window.currentGHDevotional = devotional;

    updateBookmarkButton();
    updateCompletedButton();

    const section = getElement("daily-devotional");
    if (section) {
        section.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    announceToUser(`Opened devotional: ${devotional.title}`);
}

/* ============================================================
   10. COMPLETED DEVOTIONALS AND STATISTICS
   ============================================================ */

function getCompletedDevotionalDates() {
    const dates = readStoredData("completedDevotionals", []);
    if (!Array.isArray(dates)) return [];
    return dates.filter(isValidDateKey);
}

function isDevotionalCompleted(dateKey) {
    return getCompletedDevotionalDates().includes(dateKey);
}

function markDevotionalCompleted(dateKey) {
    const devotional = getValidDevotionalByDate(dateKey);
    if (!devotional) {
        announceToUser(
            "This devotional cannot be marked complete because its content is unavailable."
        );
        return false;
    }
    const completed = getCompletedDevotionalDates();
    if (completed.includes(dateKey)) return true;
    completed.push(dateKey);
    if (!writeStoredData("completedDevotionals", completed)) {
        announceToUser("Your progress could not be saved on this device.");
        return false;
    }
    updateSpiritualJourneyStats();
    announceToUser(
        "Well done! Your devotional has been marked complete."
    );
    return true;
}

function unmarkDevotionalCompleted(dateKey) {
    const completed = getCompletedDevotionalDates();
    const updated = completed.filter(d => d !== dateKey);
    const saved = writeStoredData("completedDevotionals", updated);
    if (saved) updateSpiritualJourneyStats();
    return saved;
}

function toggleDevotionalCompleted(dateKey) {
    return isDevotionalCompleted(dateKey)
        ? unmarkDevotionalCompleted(dateKey)
        : markDevotionalCompleted(dateKey);
}

function countAvailableSavedDevotionals() {
    return getSavedDevotionalDates().filter(d =>
        Boolean(getValidDevotionalByDate(d))
    ).length;
}

function countAvailableCompletedDevotionals() {
    return getCompletedDevotionalDates().filter(d =>
        Boolean(getValidDevotionalByDate(d))
    ).length;
}

function countSavedReflections() {
    const reflections = readStoredData("dailyReflections", {});
    if (
        !reflections ||
        typeof reflections !== "object" ||
        Array.isArray(reflections)
    ) {
        return 0;
    }
    return Object.keys(reflections).filter(isValidDateKey).length;
}

function updateSpiritualJourneyStats() {
    const completedCount = countAvailableCompletedDevotionals();
    const savedCount = countAvailableSavedDevotionals();
    const reflectionCount = countSavedReflections();

    setText("completedDevotionalCount", String(completedCount));
    setText("savedDevotionalCount", String(savedCount));

    const status = getElement("reflectionStatus");
    if (status) {
        status.textContent =
            reflectionCount === 0
                ? "No reflections saved yet"
                : `${reflectionCount} reflection${
                      reflectionCount === 1 ? "" : "s"
                  } saved`;
    }

    setText("reflectionCount", String(reflectionCount));
    setText("completedCount", String(completedCount));
    setText("savedCount", String(savedCount));
}

/* ============================================================
   11. DAILY REFLECTIONS
   ============================================================ */

function getAllDailyReflections() {
    const reflections = readStoredData("dailyReflections", {});
    if (
        !reflections ||
        typeof reflections !== "object" ||
        Array.isArray(reflections)
    ) {
        return {};
    }
    return reflections;
}

function getDailyReflection(dateKey) {
    if (!isValidDateKey(dateKey)) return null;
    return getAllDailyReflections()[dateKey] || null;
}

function saveDailyReflection(dateKey, lesson, application, prayerRequest) {
    if (!isValidDateKey(dateKey)) return false;
    const reflections = getAllDailyReflections();
    reflections[dateKey] = {
        lesson: String(lesson || "").trim(),
        application: String(application || "").trim(),
        prayerRequest: String(prayerRequest || "").trim(),
        updatedAt: new Date().toISOString()
    };
    if (!writeStoredData("dailyReflections", reflections)) {
        announceToUser(
            "Your reflection could not be saved on this device."
        );
        return false;
    }
    updateSpiritualJourneyStats();
    return true;
}

function deleteDailyReflection(dateKey) {
    if (!isValidDateKey(dateKey)) return false;
    const reflections = getAllDailyReflections();
    if (!Object.prototype.hasOwnProperty.call(reflections, dateKey)) {
        return true;
    }
    delete reflections[dateKey];
    const saved = writeStoredData("dailyReflections", reflections);
    if (saved) updateSpiritualJourneyStats();
    return saved;
}

function loadDailyReflectionIntoForm(dateKey = getLagosDateKey()) {
    const reflection = getDailyReflection(dateKey);
    const lessonField = getElement("reflectionLesson");
    const applicationField = getElement("reflectionApplication");
    const prayerField = getElement("reflectionPrayerRequest");
    if (lessonField) lessonField.value = reflection?.lesson || "";
    if (applicationField)
        applicationField.value = reflection?.application || "";
    if (prayerField) prayerField.value = reflection?.prayerRequest || "";

    const status = getElement("reflectionFormStatus");
    if (status) {
        status.textContent = reflection
            ? "Your saved reflection has been loaded."
            : "Your reflection has not been saved yet.";
        status.dataset.statusType = reflection ? "success" : "info";
    }
    return reflection;
}

function handleDailyReflectionSubmit(event) {
    event.preventDefault();
    const dateKey =
        window.currentGHDevotionalDate || getLagosDateKey();

    const lesson = getElement("reflectionLesson")?.value || "";
    const application = getElement("reflectionApplication")?.value || "";
    const prayerRequest =
        getElement("reflectionPrayerRequest")?.value || "";

    const hasContent = [lesson, application, prayerRequest].some(
        v => v.trim().length > 0
    );
    if (!hasContent) {
        showStatus(
            "reflectionFormStatus",
            "Please write something in at least one reflection field before saving.",
            "error"
        );
        return;
    }

    const saved = saveDailyReflection(
        dateKey,
        lesson,
        application,
        prayerRequest
    );
    if (!saved) {
        showStatus(
            "reflectionFormStatus",
            "Your reflection could not be saved. Please try again.",
            "error"
        );
        return;
    }
    showStatus(
        "reflectionFormStatus",
        `Your reflection for ${formatDateKey(
            dateKey
        )} has been saved on this device.`,
        "success"
    );
    announceToUser("Your daily reflection has been saved.");
}

function initializeDailyReflectionForm() {
    const form = getElement("dailyReflectionForm");
    if (!form) return;
    if (form.dataset.ghReflectionInitialized === "true") return;
    form.addEventListener("submit", handleDailyReflectionSubmit);
    form.dataset.ghReflectionInitialized = "true";
    loadDailyReflectionIntoForm();
}

function initializeMarkCompletedButton() {
    const button = getElement("markDevotionalCompleted");
    if (!button) return;
    if (button.dataset.ghCompletionInitialized === "true") return;
    button.addEventListener("click", () => {
        const dateKey =
            window.currentGHDevotionalDate || getLagosDateKey();
        toggleDevotionalCompleted(dateKey);
        updateCompletedButton();
    });
    button.dataset.ghCompletionInitialized = "true";
    updateCompletedButton();
}

function updateCompletedButton() {
    const button = getElement("markDevotionalCompleted");
    if (!button) return;
    const dateKey =
        window.currentGHDevotionalDate || getLagosDateKey();
    const completed = isDevotionalCompleted(dateKey);
    button.textContent = completed
        ? "Mark as Not Completed"
        : "Mark as Completed";
    button.setAttribute("aria-pressed", completed ? "true" : "false");
}

function refreshSpiritualJourney() {
    renderSavedDevotionals();
    updateSpiritualJourneyStats();
    updateBookmarkButton();
    updateCompletedButton();
}

/* ============================================================
   12. BIBLE STUDY AND READING PLAN
   ============================================================ */

const BIBLE_STUDY_RESOURCES = [
    {
        title: "Understanding the Word of God",
        category: "Bible Study",
        description:
            "Learn practical ways to study Scripture, understand its message, and apply biblical truth to everyday life.",
        scripture: "2 Timothy 3:16-17",
        duration: "15 minutes",
        type: "study"
    },
    {
        title: "Building a Consistent Prayer Life",
        category: "Prayer",
        description:
            "Explore biblical principles that can help you develop a consistent and meaningful prayer life.",
        scripture: "1 Thessalonians 5:17",
        duration: "10 minutes",
        type: "prayer"
    },
    {
        title: "Growing in Faith",
        category: "Spiritual Growth",
        description:
            "Discover how hearing, believing, and obeying God's Word strengthens your faith.",
        scripture: "Romans 10:17",
        duration: "15 minutes",
        type: "study"
    }
];

/**
 * Structured reading plan (separate from the daily devotional's
 * `bibleReading` string). Preserved from the original file.
 */
const BIBLE_READING_PLAN = [];

function getCompletedBibleReadingDates() {
    const dates = readStoredData("completedBibleReadings", []);
    if (!Array.isArray(dates)) return [];
    return dates.filter(isValidDateKey);
}

function isBibleReadingCompleted(dateKey) {
    return getCompletedBibleReadingDates().includes(dateKey);
}

function markBibleReadingCompleted(dateKey) {
    if (!getBibleReadingByDate(dateKey)) {
        announceToUser(
            "There is no Bible reading scheduled for this date."
        );
        return false;
    }
    const dates = getCompletedBibleReadingDates();
    if (dates.includes(dateKey)) return true;
    dates.push(dateKey);
    if (!writeStoredData("completedBibleReadings", dates)) {
        announceToUser("Your Bible reading progress could not be saved.");
        return false;
    }
    renderBibleReadingPlan();
    updateBibleReadingStatistics();
    announceToUser(
        "Bible reading marked as completed. Keep growing in God's Word!"
    );
    return true;
}

function unmarkBibleReadingCompleted(dateKey) {
    const dates = getCompletedBibleReadingDates();
    const updated = dates.filter(d => d !== dateKey);
    const saved = writeStoredData("completedBibleReadings", updated);
    if (saved) {
        renderBibleReadingPlan();
        updateBibleReadingStatistics();
    }
    return saved;
}

function toggleBibleReadingCompleted(dateKey) {
    return isBibleReadingCompleted(dateKey)
        ? unmarkBibleReadingCompleted(dateKey)
        : markBibleReadingCompleted(dateKey);
}

function getBibleReadingByDate(dateKey) {
    if (!isValidDateKey(dateKey)) return null;
    return BIBLE_READING_PLAN.find(r => r.date === dateKey) || null;
}

function getTodaysBibleReading() {
    return getBibleReadingByDate(getLagosDateKey());
}

function isValidBibleReading(reading) {
    return Boolean(
        reading &&
            typeof reading === "object" &&
            isValidDateKey(reading.date) &&
            typeof reading.title === "string" &&
            reading.title.trim() &&
            Array.isArray(reading.readings) &&
            reading.readings.length > 0
    );
}

function formatScriptureReference(reading) {
    if (!reading || typeof reading !== "object") return "";
    const book = reading.book;
    const chapter = reading.chapter;
    const startVerse = reading.startVerse;
    const endVerse = reading.endVerse;
    if (!book || !Number.isInteger(chapter)) return "";
    let reference = `${book} ${chapter}`;
    if (Number.isInteger(startVerse)) {
        reference += `:${startVerse}`;
        if (Number.isInteger(endVerse) && endVerse !== startVerse) {
            reference += `-${endVerse}`;
        }
    }
    return reference;
}

function formatReadingList(entry) {
    if (!entry || !Array.isArray(entry.readings)) return [];
    return entry.readings.map(formatScriptureReference).filter(Boolean);
}

function createBibleReadingCard(entry) {
    const article = document.createElement("article");
    article.className = "reading-plan-item";

    const heading = document.createElement("h3");
    heading.textContent = entry.title;

    const date = document.createElement("p");
    date.className = "reading-day";
    date.textContent = formatDateKey(entry.date);

    const list = document.createElement("ul");
    list.className = "reading-scripture-list";
    entry.readings.forEach(reading => {
        const ref = formatScriptureReference(reading);
        if (!ref) return;
        const item = document.createElement("li");
        item.textContent = ref;
        list.appendChild(item);
    });

    const reflection = document.createElement("p");
    reflection.className = "reading-plan-reflection";
    reflection.textContent = entry.reflection || "";

    const label = document.createElement("label");
    label.className = "reading-completion-label";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = isBibleReadingCompleted(entry.date);
    checkbox.setAttribute(
        "aria-label",
        `Mark ${entry.title} as completed`
    );
    checkbox.addEventListener("change", () => {
        if (checkbox.checked) {
            markBibleReadingCompleted(entry.date);
        } else {
            unmarkBibleReadingCompleted(entry.date);
        }
    });

    const labelText = document.createElement("span");
    labelText.textContent = "Mark as completed";
    label.append(checkbox, labelText);

    article.append(heading, date, list);
    if (entry.reflection) article.appendChild(reflection);
    article.appendChild(label);
    return article;
}

function renderBibleReadingPlan() {
    const schedule =
        getElement("reading-plan-schedule") ||
        getElement("readingPlanSchedule");
    if (!schedule) return;

    schedule.replaceChildren();

    const entries = [...BIBLE_READING_PLAN]
        .filter(isValidBibleReading)
        .sort((a, b) => a.date.localeCompare(b.date));

    if (entries.length === 0) {
        const message = document.createElement("p");
        message.className = "reading-plan-empty";
        message.textContent =
            "The Bible reading schedule has not been added yet. Please check back soon.";
        schedule.appendChild(message);
        return;
    }
    entries.forEach(entry => {
        schedule.appendChild(createBibleReadingCard(entry));
    });
}

function renderTodaysBibleReading() {
    const todayKey = getLagosDateKey();
    const entry = getBibleReadingByDate(todayKey);
    const titleEl = getElement("todaysBibleReadingTitle");
    const dateEl = getElement("todaysBibleReadingDate");
    const listEl = getElement("todaysBibleReadingList");
    const reflectionEl = getElement("todaysBibleReadingReflection");

    if (!entry) {
        if (titleEl) {
            titleEl.textContent =
                "Today's Bible reading has not been added yet.";
        }
        if (dateEl) dateEl.textContent = formatDateKey(todayKey);
        if (listEl) listEl.replaceChildren();
        if (reflectionEl) reflectionEl.textContent = "";
        return false;
    }

    if (titleEl) titleEl.textContent = entry.title;
    if (dateEl) dateEl.textContent = formatDateKey(entry.date);
    if (listEl) {
        listEl.replaceChildren();
        entry.readings.forEach(reading => {
            const ref = formatScriptureReference(reading);
            if (!ref) return;
            const item = document.createElement("li");
            item.textContent = ref;
            listEl.appendChild(item);
        });
    }
    if (reflectionEl) reflectionEl.textContent = entry.reflection || "";
    return true;
}

function countCompletedBibleReadings() {
    return getCompletedBibleReadingDates().filter(d => {
        const entry = getBibleReadingByDate(d);
        return Boolean(entry && isValidBibleReading(entry));
    }).length;
}

function countBibleReadingPlanEntries() {
    return BIBLE_READING_PLAN.filter(isValidBibleReading).length;
}

function getBibleReadingProgressPercentage() {
    const total = countBibleReadingPlanEntries();
    const completed = countCompletedBibleReadings();
    if (total === 0) return 0;
    return Math.round((completed / total) * 100);
}

function updateBibleReadingStatistics() {
    const completed = countCompletedBibleReadings();
    const total = countBibleReadingPlanEntries();
    const percentage = getBibleReadingProgressPercentage();

    setText("completedBibleReadingCount", String(completed));
    setText("totalBibleReadingCount", String(total));
    setText("bibleReadingProgressPercentage", `${percentage}%`);

    const bar = getElement("bibleReadingProgressBar");
    if (bar) {
        bar.style.width = `${percentage}%`;
        bar.setAttribute("role", "progressbar");
        bar.setAttribute("aria-valuemin", "0");
        bar.setAttribute("aria-valuemax", "100");
        bar.setAttribute("aria-valuenow", String(percentage));
    }
}

function createBibleStudyResourceCard(resource) {
    const article = document.createElement("article");
    article.className = "study-resource-card";

    const category = document.createElement("p");
    category.className = "study-resource-category";
    category.textContent = resource.category || "Bible Study";

    const heading = document.createElement("h3");
    heading.textContent = resource.title;

    const description = document.createElement("p");
    description.textContent = resource.description || "";

    const scripture = document.createElement("p");
    scripture.className = "study-resource-scripture";
    scripture.textContent = resource.scripture
        ? `Scripture: ${resource.scripture}`
        : "";

    const duration = document.createElement("p");
    duration.className = "study-resource-duration";
    duration.textContent = resource.duration
        ? `Estimated time: ${resource.duration}`
        : "";

    article.append(category, heading, description);
    if (resource.scripture) article.appendChild(scripture);
    if (resource.duration) article.appendChild(duration);
    return article;
}

function renderBibleStudyResources() {
    const container =
        getElement("bibleStudyResources") ||
        getElement("studyResourcesGrid") ||
        getElement("study-resources-grid");
    if (!container) return;

    container.replaceChildren();

    if (BIBLE_STUDY_RESOURCES.length === 0) {
        const message = document.createElement("p");
        message.textContent =
            "Bible study resources will be available soon.";
        container.appendChild(message);
        return;
    }
    BIBLE_STUDY_RESOURCES.forEach(resource => {
        if (!resource.title || !resource.description) return;
        container.appendChild(createBibleStudyResourceCard(resource));
    });
}

function searchBibleStudyResources(searchTerm) {
    const term = String(searchTerm || "").trim().toLowerCase();
    if (!term) return [...BIBLE_STUDY_RESOURCES];
    return BIBLE_STUDY_RESOURCES.filter(resource => {
        return [
            resource.title,
            resource.category,
            resource.description,
            resource.scripture,
            resource.type
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(term);
    });
}

function initializeBibleStudySearch() {
    const input = getElement("bibleStudySearch");
    if (!input) return;
    if (input.dataset.ghSearchInitialized === "true") return;

    input.addEventListener("input", () => {
        const results = searchBibleStudyResources(input.value);
        const container =
            getElement("bibleStudyResources") ||
            getElement("studyResourcesGrid") ||
            getElement("study-resources-grid");
        if (!container) return;
        container.replaceChildren();
        if (results.length === 0) {
            const message = document.createElement("p");
            message.textContent =
                "No Bible study resources match your search.";
            container.appendChild(message);
            return;
        }
        results.forEach(resource => {
            container.appendChild(
                createBibleStudyResourceCard(resource)
            );
        });
    });
    input.dataset.ghSearchInitialized = "true";
}

function initializeBibleStudyFeatures() {
    renderBibleStudyResources();
    renderBibleReadingPlan();
    renderTodaysBibleReading();
    updateBibleReadingStatistics();
    initializeBibleStudySearch();
}

/* ============================================================
   13. THEME MANAGEMENT
   ============================================================ */

function getSavedTheme() {
    try {
        const saved = localStorage.getItem(getStorageKey("theme"));
        if (saved === "dark" || saved === "light") return saved;
    } catch (error) {
        console.warn("Unable to read theme preference.", error);
    }
    return GH_DEVOTIONAL_CONFIG.defaultTheme || "light";
}

function applyTheme(theme, savePreference = true) {
    const selected = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", selected);
    document.body.setAttribute("data-theme", selected);

    document.documentElement.classList.toggle(
        "dark-theme",
        selected === "dark"
    );
    document.body.classList.toggle("dark-theme", selected === "dark");
    document.documentElement.classList.toggle(
        "light-theme",
        selected === "light"
    );
    document.body.classList.toggle("light-theme", selected === "light");

    getElements(
        ".theme-toggle, #themeToggle, #themeToggleButton"
    ).forEach(button => {
        button.setAttribute(
            "aria-pressed",
            String(selected === "dark")
        );
        const label = selected === "dark"
            ? "Switch to light theme"
            : "Switch to dark theme";
        button.setAttribute("aria-label", label);
        button.setAttribute("title", label);

        const labelSpan = button.querySelector(
            ".theme-toggle-label"
        );
        if (labelSpan) {
            labelSpan.textContent =
                selected === "dark" ? "Light Mode" : "Dark Mode";
        }
    });

    if (savePreference) {
        try {
            localStorage.setItem(getStorageKey("theme"), selected);
        } catch (error) {
            console.warn("Unable to save theme preference.", error);
        }
    }
    return selected;
}

function toggleTheme() {
    const current = getSavedTheme();
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next, true);
    announceToUser(
        next === "dark"
            ? "Dark theme enabled."
            : "Light theme enabled."
    );
}

function initializeThemeToggle() {
    const buttons = getElements(
        ".theme-toggle, #themeToggle, #themeToggleButton"
    );
    applyTheme(getSavedTheme(), false);
    buttons.forEach(button => {
        if (button.dataset.themeListenerAttached === "true") return;
        button.dataset.themeListenerAttached = "true";
        button.addEventListener("click", toggleTheme);
    });
}

/* ============================================================
   14. NAVIGATION AND MOBILE MENU
   ============================================================ */

function getMainNavigation() {
    return (
        getElement("mainNavigation") ||
        getElement("main-navigation") ||
        getElement(".main-navigation") ||
        getElement(".site-navigation") ||
        getElement(".nav-links") ||
        getElements("nav")[0]
    );
}

function getMobileMenuButton() {
    return (
        getElement("mobileMenuToggle") ||
        getElement("mobile-menu-toggle") ||
        getElement(".mobile-menu-toggle") ||
        getElement(".menu-toggle")
    );
}

function getWebsiteOverlay() {
    return getElement("websiteOverlay");
}

function isMobileNavigationOpen() {
    const nav = getMainNavigation();
    if (!nav) return false;
    return (
        nav.classList.contains("active") ||
        nav.classList.contains("open") ||
        nav.classList.contains("show") ||
        nav.getAttribute("aria-hidden") === "false"
    );
}

function openMobileNavigation() {
    const nav = getMainNavigation();
    const button = getMobileMenuButton();
    const overlay = getWebsiteOverlay();
    if (!nav) return;

    nav.classList.add("active", "open", "show");
    nav.setAttribute("aria-hidden", "false");

    if (button) {
        button.setAttribute("aria-expanded", "true");
        button.setAttribute("aria-label", "Close navigation menu");
    }
    if (overlay) {
        overlay.hidden = false;
        overlay.classList.add("active", "visible");
        overlay.setAttribute("aria-hidden", "false");
    }
    document.body.classList.add("mobile-menu-open");
    document.documentElement.classList.add("mobile-menu-open");
}

function closeMobileNavigation() {
    const nav = getMainNavigation();
    const button = getMobileMenuButton();
    const overlay = getWebsiteOverlay();

    if (nav) {
        nav.classList.remove("active", "open", "show");
        nav.setAttribute("aria-hidden", "true");
    }
    if (button) {
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-label", "Open navigation menu");
    }
    if (overlay) {
        overlay.classList.remove("active", "visible");
        overlay.hidden = true;
        overlay.setAttribute("aria-hidden", "true");
    }
    document.body.classList.remove("mobile-menu-open");
    document.documentElement.classList.remove("mobile-menu-open");
}

function toggleMobileNavigation() {
    if (isMobileNavigationOpen()) {
        closeMobileNavigation();
    } else {
        openMobileNavigation();
    }
}

function initializeMobileNavigation() {
    const button = getMobileMenuButton();
    const nav = getMainNavigation();
    const overlay = getWebsiteOverlay();

    if (button && button.dataset.menuListenerAttached !== "true") {
        button.dataset.menuListenerAttached = "true";
        button.setAttribute("aria-expanded", "false");
        if (!button.hasAttribute("aria-label")) {
            button.setAttribute("aria-label", "Open navigation menu");
        }
        button.addEventListener("click", toggleMobileNavigation);
    }

    if (nav) {
        nav.querySelectorAll("a").forEach(link => {
            if (link.dataset.menuLinkListenerAttached === "true") return;
            link.dataset.menuLinkListenerAttached = "true";
            link.addEventListener("click", closeMobileNavigation);
        });
    }

    if (overlay && overlay.dataset.overlayListenerAttached !== "true") {
        overlay.dataset.overlayListenerAttached = "true";
        overlay.addEventListener("click", closeMobileNavigation);
    }

    if (!document.body.dataset.menuEscapeListenerAttached) {
        document.body.dataset.menuEscapeListenerAttached = "true";
        document.addEventListener("keydown", event => {
            if (event.key === "Escape") closeMobileNavigation();
        });
    }

    if (!window.ghNavigationResizeListenerAttached) {
        window.ghNavigationResizeListenerAttached = true;
        window.addEventListener("resize", () => {
            if (window.innerWidth > 900) closeMobileNavigation();
        });
    }
}

function initializeAccessibleAnchorNavigation() {
    document.querySelectorAll('a[href^="#"]').forEach(link => {
        if (link.dataset.anchorListenerAttached === "true") return;
        link.dataset.anchorListenerAttached = "true";

        link.addEventListener("click", event => {
            const href = link.getAttribute("href");
            if (!href || href === "#") return;

            let target;
            try {
                target = document.querySelector(href);
            } catch (error) {
                return;
            }
            if (!target) return;

            event.preventDefault();
            target.scrollIntoView({ behavior: "smooth", block: "start" });

            if (window.history && window.history.pushState) {
                window.history.pushState(null, "", href);
            }
        });
    });
}

function setSectionVisibility(sectionID, isVisible) {
    const section = getElement(sectionID);
    if (!section) return false;
    section.hidden = !isVisible;
    section.setAttribute("aria-hidden", String(!isVisible));
    return true;
}

/* ============================================================
   15. FAQ ACCORDION
   ============================================================ */

function getFAQAnswer(button) {
    if (!button) return null;

    const controlledID = button.getAttribute("aria-controls");
    if (controlledID) {
        const answer = document.getElementById(controlledID);
        if (answer) return answer;
    }
    const buttonID = button.id;
    if (buttonID) {
        const answerID = buttonID.replace("Question", "Answer");
        const answer = document.getElementById(answerID);
        if (answer) return answer;
    }
    const parent = button.parentElement;
    if (parent) {
        return (
            parent.querySelector(".faq-answer") ||
            parent.querySelector(".faq-content") ||
            button.nextElementSibling
        );
    }
    return null;
}

function setFAQItemState(button, answer, isOpen) {
    if (!button || !answer) return;
    button.setAttribute("aria-expanded", String(isOpen));
    answer.hidden = !isOpen;
    button.classList.toggle("active", isOpen);
    answer.classList.toggle("active", isOpen);

    const icon = button.querySelector(
        ".faq-icon, .accordion-icon, .toggle-icon"
    );
    if (icon) {
        icon.textContent = isOpen ? "−" : "+";
        icon.setAttribute("aria-hidden", "true");
    }
}

function closeOtherFAQItems(current) {
    getElements(".faq-toggle").forEach(button => {
        if (button === current) return;
        const answer = getFAQAnswer(button);
        if (answer) setFAQItemState(button, answer, false);
    });
}

function toggleFAQ(button) {
    const answer = getFAQAnswer(button);
    if (!answer) return;
    const currentlyOpen =
        button.getAttribute("aria-expanded") === "true" &&
        !answer.hidden;
    closeOtherFAQItems(button);
    setFAQItemState(button, answer, !currentlyOpen);
}

function initializeFAQ() {
    getElements(".faq-toggle").forEach(button => {
        const answer = getFAQAnswer(button);
        if (!answer) return;

        if (!answer.id && button.id) {
            answer.id = button.id.replace("Question", "Answer");
        }
        if (answer.id) {
            button.setAttribute("aria-controls", answer.id);
        }

        const initiallyOpen =
            button.getAttribute("aria-expanded") === "true" &&
            !answer.hidden;
        setFAQItemState(button, answer, initiallyOpen);

        if (button.dataset.faqListenerAttached === "true") return;
        button.dataset.faqListenerAttached = "true";
        button.addEventListener("click", () => toggleFAQ(button));

        if (button.tagName !== "BUTTON") {
            button.setAttribute("role", "button");
            button.setAttribute("tabindex", "0");
            button.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    toggleFAQ(button);
                }
            });
        }
    });
}

/* ============================================================
   16. BACK-TO-TOP BUTTON
   ============================================================ */

function scrollToPageTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function updateBackToTopVisibility() {
    const button = getElement("backToTop");
    if (!button) return;
    const shouldShow = window.scrollY > 350;
    button.classList.toggle("visible", shouldShow);
    button.classList.toggle("show", shouldShow);
    button.setAttribute("aria-hidden", String(!shouldShow));
    if ("hidden" in button) button.hidden = false;
}

function initializeBackToTop() {
    const button = getElement("backToTop");
    if (!button) return;

    if (button.dataset.backToTopListenerAttached !== "true") {
        button.dataset.backToTopListenerAttached = "true";
        button.addEventListener("click", event => {
            event.preventDefault();
            scrollToPageTop();
        });
    }

    if (!window.ghBackToTopScrollListenerAttached) {
        window.ghBackToTopScrollListenerAttached = true;
        window.addEventListener(
            "scroll",
            updateBackToTopVisibility,
            { passive: true }
        );
    }
    updateBackToTopVisibility();
}

/* ============================================================
   17. COPYRIGHT YEAR
   ============================================================ */

function initializeCopyrightYear() {
    const yearEl =
        getElement("copyrightYear") || getElement("copyright-year");
    if (yearEl) {
        yearEl.textContent = String(new Date().getFullYear());
    }
}

/* ============================================================
   18. MOBILE QUICK NAVIGATION
   ============================================================ */

function initializeMobileQuickNavigation() {
    const nav = getElement("mobileQuickNavigation");
    if (!nav) return;

    nav.querySelectorAll("a").forEach(link => {
        if (link.dataset.quickNavigationListenerAttached === "true") {
            return;
        }
        link.dataset.quickNavigationListenerAttached = "true";

        link.addEventListener("click", () => {
            const href = link.getAttribute("href");
            if (!href || !href.startsWith("#")) return;
            const target = document.querySelector(href);
            if (!target) return;
            target.setAttribute("tabindex", "-1");
            window.setTimeout(() => {
                target.focus({ preventScroll: true });
            }, 300);
        });
    });
}

/* ============================================================
   19. PRAYER REQUEST FORM
   ============================================================ */

function getAllPrayerRequests() {
    const requests = readStoredData("prayerRequests", []);
    return Array.isArray(requests) ? requests : [];
}

function savePrayerRequest(request) {
    if (!request || typeof request !== "object") return false;
    const requests = getAllPrayerRequests();
    requests.unshift({
        id: "prayer_" + Date.now(),
        name: String(request.name || "").trim(),
        email: String(request.email || "").trim(),
        category: String(request.category || "General").trim(),
        message: String(request.message || "").trim(),
        date: getLagosDateKey(),
        createdAt: new Date().toISOString()
    });
    return writeStoredData("prayerRequests", requests);
}

function handlePrayerRequestSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;

    const nameField =
        form.querySelector('[name="name"]') ||
        form.querySelector("#prayerRequestName");
    const emailField =
        form.querySelector('[name="email"]') ||
        form.querySelector("#prayerRequestEmail");
    const categoryField =
        form.querySelector('[name="category"]') ||
        form.querySelector("#prayerRequestCategory");
    const messageField =
        form.querySelector('[name="message"]') ||
        form.querySelector("#prayerRequestMessage");

    const name = nameField ? nameField.value.trim() : "";
    const email = emailField ? emailField.value.trim() : "";
    const category = categoryField
        ? categoryField.value.trim()
        : "General";
    const message = messageField ? messageField.value.trim() : "";

    const statusElement = getElement("prayerRequestStatus");

    if (!message) {
        showStatus(
            statusElement,
            "Please enter your prayer request before submitting.",
            "error"
        );
        if (messageField) messageField.focus();
        return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showStatus(
            statusElement,
            "Please enter a valid email address.",
            "error"
        );
        if (emailField) emailField.focus();
        return;
    }

    const saved = savePrayerRequest({ name, email, category, message });
    if (!saved) {
        showStatus(
            statusElement,
            "Your request could not be saved on this device. Please check your browser storage settings.",
            "error"
        );
        return;
    }
    form.reset();
    showStatus(
        statusElement,
        "Your prayer request has been saved on this device. Please note that it has not been sent to the ministry.",
        "success"
    );
    announceToUser("Prayer request saved locally.");
}

function initializePrayerRequestForm() {
    const form = getElement("prayerRequestForm");
    if (!form || form.dataset.prayerFormInitialized === "true") return;
    form.dataset.prayerFormInitialized = "true";
    form.addEventListener("submit", handlePrayerRequestSubmit);
}

/* ============================================================
   20. TESTIMONY FORM
   ============================================================ */

function getAllTestimonies() {
    const testimonies = readStoredData("testimonies", []);
    return Array.isArray(testimonies) ? testimonies : [];
}

function saveTestimony(testimony) {
    if (!testimony || typeof testimony !== "object") return false;
    const testimonies = getAllTestimonies();
    testimonies.unshift({
        id: "testimony_" + Date.now(),
        name: String(testimony.name || "").trim(),
        title: String(testimony.title || "").trim(),
        message: String(testimony.message || "").trim(),
        date: getLagosDateKey(),
        createdAt: new Date().toISOString()
    });
    return writeStoredData("testimonies", testimonies);
}

function handleTestimonySubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;

    const nameField =
        form.querySelector('[name="name"]') ||
        form.querySelector("#testimonyName");
    const titleField =
        form.querySelector('[name="title"]') ||
        form.querySelector("#testimonyTitle");
    const messageField =
        form.querySelector('[name="message"]') ||
        form.querySelector("#testimonyMessage");

    const name = nameField ? nameField.value.trim() : "";
    const title = titleField ? titleField.value.trim() : "";
    const message = messageField ? messageField.value.trim() : "";

    const statusElement = getElement("testimonyStatus");

    if (!message) {
        showStatus(
            statusElement,
            "Please share your testimony before submitting.",
            "error"
        );
        if (messageField) messageField.focus();
        return;
    }

    const saved = saveTestimony({ name, title, message });
    if (!saved) {
        showStatus(
            statusElement,
            "Your testimony could not be saved on this device. Please check your browser storage settings.",
            "error"
        );
        return;
    }
    form.reset();
    showStatus(
        statusElement,
        "Your testimony has been saved on this device. It has not been published or sent to the ministry.",
        "success"
    );
    announceToUser("Testimony saved locally.");
}

function initializeTestimonyForm() {
    const form = getElement("testimonyForm");
    if (!form || form.dataset.testimonyFormInitialized === "true") return;
    form.dataset.testimonyFormInitialized = "true";
    form.addEventListener("submit", handleTestimonySubmit);
}

/* ============================================================
   21. DAILY COMMITMENT
   ============================================================ */

function getDailyCommitmentKey() {
    return "dailyCommitment_" + getLagosDateKey();
}

function getDailyCommitment() {
    return readStoredData(getDailyCommitmentKey(), {
        date: getLagosDateKey(),
        committed: false
    });
}

function saveDailyCommitment(committed = true) {
    return writeStoredData(getDailyCommitmentKey(), {
        date: getLagosDateKey(),
        committed: Boolean(committed),
        updatedAt: new Date().toISOString()
    });
}

function updateDailyCommitmentButton() {
    const buttons = getElements(
        "#dailyCommitmentButton, #commitToWordButton, .daily-commitment-button"
    );
    const commitment = getDailyCommitment();
    buttons.forEach(button => {
        const committed = Boolean(commitment.committed);
        button.classList.toggle("committed", committed);
        button.setAttribute("aria-pressed", String(committed));
        button.textContent = committed
            ? "Today's Commitment Complete ✓"
            : "I Commit to God's Word Today";
    });
}

function handleDailyCommitmentClick() {
    const commitment = getDailyCommitment();
    const nextState = !Boolean(commitment.committed);
    if (!saveDailyCommitment(nextState)) {
        announceToUser(
            "Your commitment could not be saved. Check your browser storage settings."
        );
        return;
    }
    updateDailyCommitmentButton();
    announceToUser(
        nextState
            ? "Thank God for His Word. Your daily commitment has been recorded on this device."
            : "Your daily commitment has been unchecked."
    );
}

function initializeDailyCommitment() {
    const buttons = getElements(
        "#dailyCommitmentButton, #commitToWordButton, .daily-commitment-button"
    );
    buttons.forEach(button => {
        if (button.dataset.commitmentListenerAttached === "true") return;
        button.dataset.commitmentListenerAttached = "true";
        button.addEventListener("click", handleDailyCommitmentClick);
    });
    updateDailyCommitmentButton();
}

/* ============================================================
   22. DEVOTIONAL SEARCH
   ============================================================ */

function searchDevotionals(searchTerm) {
    const term = String(searchTerm || "").trim().toLowerCase();
    if (!term) return [];
    return getAllDevotionals()
        .filter(devotional => {
            if (!isValidDevotional(devotional)) return false;
            return [
                devotional.title,
                devotional.theme,
                devotional.scripture,
                devotional.scriptureText,
                devotional.introduction,
                devotional.message,
                devotional.reflectionQuestion,
                devotional.practicalApplication,
                devotional.prayer,
                devotional.declaration,
                devotional.bibleReading
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(term);
        })
        .sort((a, b) => b.date.localeCompare(a.date));
}

function createDevotionalSearchResult(devotional) {
    const card = document.createElement("article");
    card.className = "devotional-search-result";

    const heading = document.createElement("h3");
    heading.textContent = devotional.title || "Daily Devotional";

    const date = document.createElement("p");
    date.className = "search-result-date";
    date.textContent = formatShortDate(devotional.date);

    const scripture = document.createElement("p");
    scripture.className = "search-result-scripture";
    scripture.textContent = devotional.scripture || "";

    const summary = document.createElement("p");
    summary.textContent = String(
        devotional.introduction || devotional.message || ""
    ).slice(0, 180);

    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.className = "button button-secondary";
    openButton.textContent = "Open Devotional";
    openButton.addEventListener("click", () => {
        navigateToSavedDevotional(devotional.date);
        const section = getElement("daily-devotional");
        if (section) {
            section.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    });

    card.append(heading, date, scripture, summary, openButton);
    return card;
}

function renderDevotionalSearchResults(results, container) {
    if (!container) return;
    container.replaceChildren();
    if (!results.length) {
        const message = document.createElement("p");
        message.className = "empty-state";
        message.textContent =
            "No matching devotionals were found. Try another keyword.";
        container.appendChild(message);
        return;
    }
    results.forEach(devotional => {
        container.appendChild(createDevotionalSearchResult(devotional));
    });
}

function handleDevotionalSearch(event) {
    const input = event.currentTarget;
    const container =
        getElement("devotionalSearchResults") ||
        getElement("searchResults");
    renderDevotionalSearchResults(
        searchDevotionals(input.value),
        container
    );
}

function initializeDevotionalSearch() {
    const input =
        getElement("devotionalSearchInput") ||
        getElement("devotionalSearch") ||
        getElement("searchDevotionals");
    if (!input) return;
    if (input.dataset.searchListenerAttached === "true") return;
    input.dataset.searchListenerAttached = "true";
    input.addEventListener("input", handleDevotionalSearch);
}

/* ============================================================
   23. DEVOTIONAL DATE NAVIGATION
   ============================================================ */

function getCurrentDisplayedDevotionalDate() {
    return window.currentGHDevotionalDate || getLagosDateKey();
}

function displayDevotionalForDate(dateKey) {
    const devotional = getValidDevotionalByDate(dateKey);
    if (!devotional) {
        announceToUser(
            "No devotional is available for " +
                formatShortDate(dateKey) +
                "."
        );
        return false;
    }
    window.currentGHDevotionalDate = dateKey;
    renderDevotional(devotional);

    if (devotional.scriptureText) {
        setText("dailyBibleVerse", devotional.scriptureText);
    }
    if (devotional.scripture) {
        setText("dailyBibleReference", devotional.scripture);
    }
    if (devotional.prayer) {
        setText("dailyPrayer", devotional.prayer);
    }

    updateBookmarkButton();
    updateCompletedButton();
    loadDailyReflectionIntoForm(dateKey);
    refreshSpiritualJourney();
    return true;
}

function handlePreviousDevotional() {
    const current = getCurrentDisplayedDevotionalDate();
    const previous = addDaysToDateKey(current, -1);
    if (displayDevotionalForDate(previous)) {
        announceToUser(
            "Showing devotional for " + formatShortDate(previous)
        );
    }
}

function handleNextDevotional() {
    const current = getCurrentDisplayedDevotionalDate();
    const next = addDaysToDateKey(current, 1);
    if (next > getLagosDateKey()) {
        announceToUser("Future devotionals are not available yet.");
        return;
    }
    if (displayDevotionalForDate(next)) {
        announceToUser("Showing devotional for " + formatShortDate(next));
    }
}

function initializeDevotionalDateNavigation() {
    const previousButtons = getElements(
        "#previousDevotional, #previousDevotionalButton, .previous-devotional"
    );
    const nextButtons = getElements(
        "#nextDevotional, #nextDevotionalButton, .next-devotional"
    );

    previousButtons.forEach(button => {
        if (button.dataset.dateNavigationAttached === "true") return;
        button.dataset.dateNavigationAttached = "true";
        button.addEventListener("click", handlePreviousDevotional);
    });
    nextButtons.forEach(button => {
        if (button.dataset.dateNavigationAttached === "true") return;
        button.dataset.dateNavigationAttached = "true";
        button.addEventListener("click", handleNextDevotional);
    });
}

/* ============================================================
   24. DATA EXPORT AND RESET
   ============================================================ */

function buildPersonalDataExport() {
    return {
        ministry: GH_DEVOTIONAL_CONFIG.ministryName,
        exportedAt: new Date().toISOString(),
        timezone: GH_DEVOTIONAL_CONFIG.timezone,
        savedDevotionalDates: getSavedDevotionalDates(),
        completedDevotionalDates: getCompletedDevotionalDates(),
        reflections: getAllDailyReflections(),
        completedBibleReadingDates: getCompletedBibleReadingDates(),
        dailyCommitment: getDailyCommitment()
    };
}

function exportPersonalData() {
    const json = JSON.stringify(
        buildPersonalDataExport(),
        null,
        2
    );
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download =
        "ghom-devotional-progress-" + getLagosDateKey() + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    announceToUser(
        "Your personal devotional data export has been prepared."
    );
}

function initializeDataExport() {
    getElements(
        "#exportPersonalData, #exportProgressButton, .export-personal-data"
    ).forEach(button => {
        if (button.dataset.exportListenerAttached === "true") return;
        button.dataset.exportListenerAttached = "true";
        button.addEventListener("click", exportPersonalData);
    });
}

function resetPersonalProgress() {
    const confirmed = window.confirm(
        "Are you sure you want to clear your saved devotionals, reflections, reading progress, and daily commitment from this browser? This cannot be undone."
    );
    if (!confirmed) return false;

    [
        "savedDevotionals",
        "completedDevotionals",
        "dailyReflections",
        "completedBibleReadings"
    ].forEach(key => removeStoredData(key));

    const prefix = GH_DEVOTIONAL_CONFIG.storagePrefix;
    const keysToDelete = [];
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (
            key &&
            key.startsWith(prefix) &&
            key.includes("dailyCommitment_")
        ) {
            keysToDelete.push(key);
        }
    }
    keysToDelete.forEach(key => localStorage.removeItem(key));

    refreshSpiritualJourney();
    renderSavedDevotionals();
    updateDailyCommitmentButton();
    announceToUser(
        "Your saved devotional progress and reflections have been cleared from this browser."
    );
    return true;
}

function initializeProgressReset() {
    getElements(
        "#resetPersonalProgress, #resetProgressButton, .reset-personal-progress"
    ).forEach(button => {
        if (button.dataset.resetListenerAttached === "true") return;
        button.dataset.resetListenerAttached = "true";
        button.addEventListener("click", resetPersonalProgress);
    });
}

/* ============================================================
   25. WEBSITE DATE AND GREETING
   ============================================================ */

function updateWebsiteDateAndGreeting() {
    const today = getLagosDateKey();
    [
        "#welcomeDate",
        "#currentDate",
        "#todayDate",
        "#heroDate",
        "#devotionalTodayDate"
    ].forEach(selector => {
        const el = getElement(selector);
        if (el) el.textContent = formatShortDate(today);
    });

    const greetingEl =
        getElement("welcomeGreeting") || getElement("dailyGreeting");
    if (!greetingEl) return;

    const hourText = new Intl.DateTimeFormat("en-GB", {
        timeZone: GH_DEVOTIONAL_CONFIG.timezone,
        hour: "2-digit",
        hourCycle: "h23"
    }).format(new Date());
    const hour = Number(hourText);

    let greeting = "Welcome";
    if (hour >= 5 && hour < 12) greeting = "Good morning";
    else if (hour >= 12 && hour < 17) greeting = "Good afternoon";
    else if (hour >= 17 && hour < 21) greeting = "Good evening";

    greetingEl.textContent = greeting;
}

/* ============================================================
   26. INITIALISATION ROUTINES
   ============================================================ */

function initializeDailyDevotional() {
    const today = getLagosDateKey();
    window.currentGHDevotionalDate = today;

    updateDailyDateDisplay();
    updateWebsiteDateAndGreeting();

    const devotional = getValidDevotionalByDate(today);
    if (devotional) {
        renderDevotional(devotional);
        if (devotional.scriptureText) {
            setText("dailyBibleVerse", devotional.scriptureText);
        }
        if (devotional.scripture) {
            setText("dailyBibleReference", devotional.scripture);
        }
        if (devotional.prayer) {
            setText("dailyPrayer", devotional.prayer);
        }
        updateBookmarkButton();
        updateCompletedButton();
        loadDailyReflectionIntoForm(today);
    } else {
        displayMissingDevotional(today);
    }
    refreshSpiritualJourney();
}

function initializeSavedDevotionals() {
    renderSavedDevotionals();
    updateBookmarkButton();
}

function initializeBibleReadingFeatures() {
    try {
        initializeBibleStudyFeatures();
    } catch (error) {
        console.error(
            "GH Devotional Guide: Bible study initialization failed.",
            error
        );
    }
    try {
        updateBibleReadingStatistics();
    } catch (error) {
        console.error(
            "GH Devotional Guide: Reading statistics could not be updated.",
            error
        );
    }
}

function initializeAllForms() {
    initializeDailyReflectionForm();
    initializePrayerRequestForm();
    initializeTestimonyForm();
}

function initializeAllNavigation() {
    initializeMobileNavigation();
    initializeFAQ();
    initializeBackToTop();
    initializeMobileQuickNavigation();
    initializeAccessibleAnchorNavigation();
    initializeDevotionalDateNavigation();
}

function initializePersonalProgressFeatures() {
    initializeBookmarkButton();
    initializeMarkCompletedButton();
    initializeDailyCommitment();
    initializeDataExport();
    initializeProgressReset();
    refreshSpiritualJourney();
}

function initializeVisualPreferences() {
    initializeThemeToggle();
    initializeCopyrightYear();
}

function initializeSearchFeatures() {
    initializeDevotionalSearch();
}

function reportDevotionalDataStatus() {
    const libraryCount = Array.isArray(window.GH_DEVOTIONAL_LIBRARY)
        ? window.GH_DEVOTIONAL_LIBRARY.length
        : 0;
    const mergedCount = getDevotionalCount();
    const readingCount = Array.isArray(BIBLE_READING_PLAN)
        ? BIBLE_READING_PLAN.length
        : 0;

    console.info("GH Devotional Guide initialized.", {
        ministry: GH_DEVOTIONAL_CONFIG.ministryName,
        timezone: GH_DEVOTIONAL_CONFIG.timezone,
        today: getLagosDateKey(),
        libraryEntries: libraryCount,
        totalDevotionals: mergedCount,
        readingPlanEntries: readingCount
    });

    if (!Array.isArray(window.GH_DEVOTIONAL_LIBRARY)) {
        console.warn(
            "window.GH_DEVOTIONAL_LIBRARY was not found. " +
                "Make sure devotionals.js is loaded before script.js."
        );
    } else if (libraryCount === 0) {
        console.warn(
            "window.GH_DEVOTIONAL_LIBRARY is empty. " +
                "The homepage will fall back to DEVOTIONALS."
        );
    }

    validateDevotionalData();
}

function initializeGHDevotionalGuide() {
    if (window.ghDevotionalGuideInitialized) return;
    window.ghDevotionalGuideInitialized = true;

    try {
        const storageAvailable = isLocalStorageAvailable();

        initializeVisualPreferences();
        initializeAllNavigation();

        initializeDailyDevotional();

        initializeBibleVerseAndPrayerActions();
        renderDailyScriptureContent();

        if (storageAvailable) {
            initializePersonalProgressFeatures();
            initializeSavedDevotionals();
        } else {
            console.warn(
                "Saved progress may not work because browser storage is unavailable."
            );
        }

        initializeAllForms();
        initializeBibleReadingFeatures();
        initializeSearchFeatures();
        initializeCopyrightYear();
        reportDevotionalDataStatus();
    } catch (error) {
        console.error(
            "GH Devotional Guide encountered an initialization error:",
            error
        );
        announceToUser(
            "Some website features could not be initialized. Please refresh the page."
        );
    }
}

/* ============================================================
   27. CURRENT DEVOTIONAL DATE BADGE
   Preserved from the original file's bottom block.
   ============================================================ */

function updateCurrentDevotionalDate() {
    const dateElement = document.getElementById(
        "currentDevotionalDate"
    );
    if (!dateElement) return;

    const now = new Date();
    const timezone = "Africa/Lagos";

    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone,
        day: "numeric",
        month: "long",
        year: "numeric"
    }).formatToParts(now);

    const getPart = type =>
        parts.find(part => part.type === type).value;

    const day = Number(getPart("day"));
    const month = getPart("month");
    const year = getPart("year");

    const weekday = new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone,
        weekday: "long"
    }).format(now);

    let suffix = "th";
    if (day % 100 < 11 || day % 100 > 13) {
        if (day % 10 === 1) suffix = "st";
        else if (day % 10 === 2) suffix = "nd";
        else if (day % 10 === 3) suffix = "rd";
    }

    dateElement.textContent = `${weekday}, ${day}${suffix} ${month} ${year}`;
}

updateCurrentDevotionalDate();

/* ============================================================
   28. LOADING SCREEN (minimum 7 seconds)
   Preserved from the original file's bottom block.
   ============================================================ */

(function initializeGHLoader() {
    if (window.__ghLoaderStarted) return;
    window.__ghLoaderStarted = true;

    const loader = document.getElementById("ghLoader");
    if (!loader) return;

    const minimumLoadingTime = 7000;
    const startedAt = Date.now();
    let pageLoaded = document.readyState === "complete";
    let hidden = false;

    function tryHideLoader() {
        if (hidden || !pageLoaded) return;

        const elapsed = Date.now() - startedAt;
        const remaining = minimumLoadingTime - elapsed;

        if (remaining > 0) {
            window.setTimeout(tryHideLoader, remaining);
            return;
        }
        hidden = true;
        loader.classList.add("gh-loader-hidden");
        window.setTimeout(() => loader.remove(), 500);
    }

    window.addEventListener(
        "load",
        () => {
            pageLoaded = true;
            tryHideLoader();
        },
        { once: true }
    );

    window.setTimeout(tryHideLoader, minimumLoadingTime);
})();

/* ============================================================
   29. START THE WEBSITE
   ============================================================ */

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeGHDevotionalGuide,
        { once: true }
    );
} else {
    initializeGHDevotionalGuide();
}

/* ============================================================
   END OF FILE
   ============================================================ */