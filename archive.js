/* =========================================
   GH DEVOTIONAL GUIDE
   DEVOTIONAL ARCHIVE FUNCTIONALITY
   Global Hub Overcomers Ministries
========================================= */

document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    /* =========================================
       ELEMENTS
    ========================================== */

    const archiveList = document.getElementById(
        "archiveDevotionalList"
    );

    // Stop if this is not the archive page.
    if (!archiveList) return;

    const searchInput = document.getElementById("archiveSearch");
    const clearSearchButton = document.getElementById(
        "clearArchiveSearch"
    );

    const dateInput = document.getElementById("archiveDate");
    const findDateButton = document.getElementById("findArchiveDate");

    const resultsHeading = document.getElementById(
        "archiveResultsHeading"
    );

    const resultsCount = document.getElementById(
        "archiveResultsCount"
    );

    const reader = document.getElementById("archiveReader");
    const emptyState = document.getElementById("archiveEmptyState");

    const backButton = document.getElementById("backToArchive");
    const resetButton = document.getElementById("resetArchive");

    const previousButton = document.getElementById(
        "previousDevotional"
    );

    const nextButton = document.getElementById(
        "nextDevotional"
    );

    const navigationMessage = document.getElementById(
        "readerNavigationMessage"
    );

    const timezone = "Africa/Lagos";

    let currentDevotional = null;
    let visibleDevotionals = [];

    /* =========================================
       SAFE TEXT HELPERS
    ========================================== */

    function setText(elementId, value) {
        const element = document.getElementById(elementId);

        if (element) {
            element.textContent =
                value === null || value === undefined
                    ? ""
                    : String(value);
        }
    }

    function setHidden(elementId, shouldHide) {
        const element = document.getElementById(elementId);

        if (element) {
            element.hidden = shouldHide;
        }
    }

    function makeElement(tag, text) {
        const element = document.createElement(tag);
        element.textContent = text || "";
        return element;
    }

    function hasContent(value) {
        if (Array.isArray(value)) {
            return value.length > 0;
        }

        return Boolean(
            value !== null &&
            value !== undefined &&
            String(value).trim()
        );
    }

    function setSectionContent(sectionId, value) {
        setHidden(sectionId, !hasContent(value));
    }

    /* =========================================
       DATE HELPERS
    ========================================== */

    function getTodayDateString() {
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: timezone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(new Date());

        const part = function (type) {
            const found = parts.find(function (item) {
                return item.type === type;
            });

            return found ? found.value : "";
        };

        return (
            part("year") +
            "-" +
            part("month") +
            "-" +
            part("day")
        );
    }

    function isValidDateString(value) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
            return false;
        }

        const date = new Date(value + "T12:00:00Z");

        return (
            !Number.isNaN(date.getTime()) &&
            date.toISOString().slice(0, 10) === value
        );
    }

    function formatDate(dateString) {
        if (!isValidDateString(dateString)) {
            return dateString || "";
        }

        // UTC prevents the calendar date shifting by timezone.
        const date = new Date(dateString + "T12:00:00Z");

        return new Intl.DateTimeFormat("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "UTC"
        }).format(date);
    }

    /* =========================================
       DEVOTIONAL DATA
    ========================================== */

    function getPublishedDevotionals() {
        const library = window.GH_DEVOTIONAL_LIBRARY;

        if (!Array.isArray(library)) {
            return null;
        }

        return library
            .filter(function (devotional) {
                return (
                    devotional &&
                    isValidDateString(devotional.date) &&
                    devotional.status === "published"
                );
            })
            .slice()
            .sort(function (a, b) {
                return a.date.localeCompare(b.date);
            });
    }

    function getDevotionalText(value) {
        if (typeof value === "string") {
            return value;
        }

        if (Array.isArray(value)) {
            return value.join(" ");
        }

        if (value && typeof value === "object") {
            return [
                value.reference,
                value.text
            ].filter(Boolean).join(" ");
        }

        return "";
    }

    function getSearchableText(devotional) {
        return [
            devotional.date,
            devotional.title,
            devotional.theme,
            devotional.bibleReading,
            devotional.scripture,
            devotional.scriptureText,
            devotional.keyMessage,
            devotional.message,
            devotional.introduction,
            devotional.reflection,
            devotional.reflectionQuestion,
            devotional.practicalApplication,
            devotional.declaration,
            devotional.closingThought,
            devotional.prayer,
            devotional.author,
            getDevotionalText(devotional.memoryVerse),
            getDevotionalText(devotional.lessons),
            getDevotionalText(devotional.keyPoints),
            getDevotionalText(devotional.tags)
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
    }

    /* =========================================
       EMPTY STATE
    ========================================== */

    function showEmptyState(title, message) {
        currentDevotional = null;

        reader.hidden = true;
        archiveList.hidden = true;
        emptyState.hidden = false;

        setText("archiveEmptyHeading", title);
        setText("archiveEmptyMessage", message);

        resultsCount.textContent = "";
    }

    function resetEmptyStateText() {
        setText(
            "archiveEmptyHeading",
            "No Devotionals Found"
        );

        setText(
            "archiveEmptyMessage",
            "We couldn't find a published devotional matching your search. Try another keyword or choose a different date."
        );
    }

    /* =========================================
       RENDER DEVOTIONAL CARDS
    ========================================== */

    function renderDevotionalList(devotionals) {
        archiveList.replaceChildren();

        visibleDevotionals = devotionals.slice();

        reader.hidden = true;
        resetEmptyStateText();

        resultsCount.textContent =
            devotionals.length +
            (
                devotionals.length === 1
                    ? " devotional found"
                    : " devotionals found"
            );

        emptyState.hidden = devotionals.length > 0;
        archiveList.hidden = devotionals.length === 0;

        if (devotionals.length === 0) {
            return;
        }

        devotionals.forEach(function (devotional) {
            const card = document.createElement("article");
            card.className = "archive-devotional-card";

            const date = makeElement(
                "span",
                formatDate(devotional.date)
            );

            date.className = "archive-card-date";

            const title = makeElement(
                "h3",
                devotional.title || "Untitled Devotional"
            );

            const passage = makeElement(
                "p",
                "Bible Reading: " +
                (
                    devotional.bibleReading ||
                    devotional.scripture ||
                    "Not provided"
                )
            );

            passage.className = "archive-card-passage";

            const summary = makeElement(
                "p",
                devotional.keyMessage ||
                devotional.message ||
                devotional.introduction ||
                "Read this devotional and reflect on God's Word."
            );

            summary.className = "archive-card-summary";

            const button = makeElement(
                "button",
                "Read Devotional"
            );

            button.type = "button";
            button.className = "archive-read-button";

            button.addEventListener("click", function () {
                openDevotional(devotional);
            });

            card.append(
                date,
                title,
                passage,
                summary,
                button
            );

            archiveList.appendChild(card);
        });
    }

    /* =========================================
       RENDER LESSONS AND TAGS
    ========================================== */

    function renderList(elementId, items, className) {
        const container = document.getElementById(elementId);

        if (!container) return;

        container.replaceChildren();

        if (!Array.isArray(items)) return;

        items.forEach(function (item) {
            const text = getDevotionalText(item);

            if (!text.trim()) return;

            const element = makeElement(
                className === "archive-tag" ? "span" : "li",
                text
            );

            if (className) {
                element.className = className;
            }

            container.appendChild(element);
        });
    }

    /* =========================================
       OPEN DEVOTIONAL READER
    ========================================== */

    function openDevotional(devotional) {
        if (!devotional) return;

        currentDevotional = devotional;

        archiveList.hidden = true;
        emptyState.hidden = true;
        reader.hidden = false;

        resultsHeading.textContent = "Reading Devotional";
        resultsCount.textContent = "";

        setText(
            "readerDate",
            formatDate(devotional.date)
        );

        setText(
            "readerTitle",
            devotional.title || "Untitled Devotional"
        );

        setText(
            "readerBibleReading",
            "Bible Reading: " +
            (
                devotional.bibleReading ||
                devotional.scripture ||
                "Not provided"
            )
        );

        /* Memory verse */

        let memoryVerseText = "";
        const memoryVerse = devotional.memoryVerse;

        if (typeof memoryVerse === "string") {
            memoryVerseText = memoryVerse;
        } else if (
            memoryVerse &&
            typeof memoryVerse === "object"
        ) {
            memoryVerseText = [
                memoryVerse.text,
                memoryVerse.reference
                    ? "— " + memoryVerse.reference
                    : ""
            ].filter(Boolean).join("\n\n");
        } else if (devotional.scriptureText) {
            memoryVerseText = [
                devotional.scriptureText,
                devotional.scripture
                    ? "— " + devotional.scripture
                    : ""
            ].filter(Boolean).join("\n\n");
        }

        setText("readerMemoryVerse", memoryVerseText);

        setSectionContent(
            "readerMemoryVerseHeading",
            memoryVerseText
        );

        /* Main devotional sections */

        const keyMessage =
            devotional.keyMessage || devotional.message || "";

        const scriptureText =
            devotional.scriptureText ||
            devotional.scripture ||
            "";

        const reflectionText =
            devotional.reflection ||
            devotional.message ||
            "";

        setText("readerKeyMessage", keyMessage);
        setText("readerIntroduction", devotional.introduction);
        setText("readerScripture", scriptureText);
        setText("readerReflection", reflectionText);
        setText("readerPrayer", devotional.prayer);

        setSectionContent(
            "readerKeyMessageSection",
            keyMessage
        );

        setSectionContent(
            "readerIntroductionSection",
            devotional.introduction
        );

        setSectionContent(
            "readerScriptureSection",
            scriptureText
        );

        setSectionContent(
            "readerReflectionSection",
            reflectionText
        );

        setSectionContent(
            "readerPrayerSection",
            devotional.prayer
        );

        /* Lessons: supports both library formats */

        const lessons = Array.isArray(devotional.lessons)
            ? devotional.lessons
            : Array.isArray(devotional.keyPoints)
                ? devotional.keyPoints
                : [];

        renderList("readerLessons", lessons);

        setSectionContent(
            "readerLessonsSection",
            lessons
        );

        /* Topics */

        const tags = Array.isArray(devotional.tags)
            ? devotional.tags
            : devotional.theme
                ? [devotional.theme]
                : [];

        renderList("readerTags", tags, "archive-tag");

        setSectionContent(
            "readerTagsSection",
            tags
        );

        /* Additional devotional details */

        const reflectionQuestion =
            devotional.reflectionQuestion || "";

        const practicalApplication =
            devotional.practicalApplication || "";

        const declaration =
            devotional.declaration || "";

        const closingThought =
            devotional.closingThought || "";

        setText(
            "readerReflectionQuestion",
            reflectionQuestion
        );

        setText(
            "readerApplication",
            practicalApplication
        );

        setText(
            "readerDeclaration",
            declaration
        );

        setText(
            "readerClosingThought",
            closingThought
        );

        setSectionContent(
            "readerReflectionQuestionSection",
            reflectionQuestion
        );

        setSectionContent(
            "readerApplicationSection",
            practicalApplication
        );

        setSectionContent(
            "readerDeclarationSection",
            declaration
        );

        setSectionContent(
            "readerClosingThoughtSection",
            closingThought
        );

        setHidden(
            "readerAdditionalSection",
            !(
                reflectionQuestion ||
                practicalApplication ||
                declaration ||
                closingThought
            )
        );

        navigationMessage.textContent = "";

        updateReaderNavigation();

        reader.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    /* =========================================
       PREVIOUS / NEXT NAVIGATION
    ========================================== */

    function updateReaderNavigation() {
        const devotionals = getPublishedDevotionals() || [];

        const currentIndex = devotionals.findIndex(
            function (item) {
                return (
                    currentDevotional &&
                    item.date === currentDevotional.date
                );
            }
        );

        previousButton.disabled = currentIndex <= 0;

        nextButton.disabled =
            currentIndex < 0 ||
            currentIndex >= devotionals.length - 1;
    }

    previousButton.addEventListener("click", function () {
        const devotionals = getPublishedDevotionals() || [];

        const currentIndex = devotionals.findIndex(
            function (item) {
                return (
                    currentDevotional &&
                    item.date === currentDevotional.date
                );
            }
        );

        if (currentIndex > 0) {
            openDevotional(devotionals[currentIndex - 1]);
        } else {
            navigationMessage.textContent =
                "There are no earlier published devotionals.";
        }
    });

    nextButton.addEventListener("click", function () {
        const devotionals = getPublishedDevotionals() || [];

        const currentIndex = devotionals.findIndex(
            function (item) {
                return (
                    currentDevotional &&
                    item.date === currentDevotional.date
                );
            }
        );

        if (
            currentIndex >= 0 &&
            currentIndex < devotionals.length - 1
        ) {
            openDevotional(devotionals[currentIndex + 1]);
        } else {
            navigationMessage.textContent =
                "There are no later published devotionals.";
        }
    });

    /* =========================================
       SEARCH DEVOTIONALS
    ========================================== */

    function searchDevotionals() {
        const query = searchInput.value.trim().toLowerCase();

        currentDevotional = null;

        resultsHeading.textContent = query
            ? "Search Results"
            : "Available Devotionals";

        resetEmptyStateText();

        const devotionals = getPublishedDevotionals();

        if (devotionals === null) {
            showLibraryError();
            return;
        }

        if (!query) {
            renderDevotionalList(devotionals);
            return;
        }

        const matches = devotionals.filter(
            function (devotional) {
                return getSearchableText(devotional).includes(query);
            }
        );

        renderDevotionalList(matches);

        resultsHeading.textContent = "Search Results";
    }

    searchInput.addEventListener(
        "input",
        searchDevotionals
    );

    clearSearchButton.addEventListener("click", function () {
        searchInput.value = "";

        searchDevotionals();

        searchInput.focus();
    });

    /* =========================================
       FIND DEVOTIONAL BY DATE
    ========================================== */

    findDateButton.addEventListener("click", function () {
        const selectedDate = dateInput.value;

        if (!selectedDate) {
            resultsCount.textContent =
                "Please select a date first.";
            return;
        }

        const devotionals = getPublishedDevotionals();

        if (devotionals === null) {
            showLibraryError();
            return;
        }

        const devotional = devotionals.find(
            function (item) {
                return item.date === selectedDate;
            }
        );

        searchInput.value = "";

        if (devotional) {
            openDevotional(devotional);
            return;
        }

        resultsHeading.textContent =
            "Devotional Not Available";

        showEmptyState(
            "No Published Devotional for This Date",
            "There is no published devotional for " +
            formatDate(selectedDate) +
            ". Please choose another date."
        );

        emptyState.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    /* =========================================
       RETURN TO ARCHIVE LIST
    ========================================== */

    function showAllDevotionals() {
        currentDevotional = null;

        searchInput.value = "";
        dateInput.value = "";

        resultsHeading.textContent = "Available Devotionals";

        resetEmptyStateText();

        const devotionals = getPublishedDevotionals();

        if (devotionals === null) {
            showLibraryError();
            return;
        }

        renderDevotionalList(devotionals);

        const content = document.querySelector(".archive-content");

        if (content) {
            content.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    }

    backButton.addEventListener(
        "click",
        showAllDevotionals
    );

    resetButton.addEventListener(
        "click",
        showAllDevotionals
    );

    /* =========================================
       LIBRARY ERROR HANDLING
    ========================================== */

    function showLibraryError() {
        resultsHeading.textContent = "Archive Unavailable";

        showEmptyState(
            "Unable to Load Devotionals",
            "The devotional library could not be loaded. Please check that devotionals.js is in the same folder as devotional-archive.html and that it contains window.GH_DEVOTIONAL_LIBRARY with a valid array."
        );

        resultsCount.textContent =
            "The devotional library is unavailable.";
    }

    /* =========================================
       FOOTER YEAR
    ========================================== */

    setText(
        "archiveCopyrightYear",
        String(new Date().getFullYear())
    );

    /* =========================================
       INITIALIZE ARCHIVE
    ========================================== */

    dateInput.max = getTodayDateString();

    const initialDevotionals = getPublishedDevotionals();

    if (initialDevotionals === null) {
        showLibraryError();
        return;
    }

    if (initialDevotionals.length === 0) {
        showEmptyState(
            "No Published Devotionals Yet",
            "The archive has loaded, but it contains no published devotional entries. Check that at least one entry has status set to published."
        );

        resultsCount.textContent =
            "No published devotionals are available.";

        return;
    }

    renderDevotionalList(initialDevotionals);
});