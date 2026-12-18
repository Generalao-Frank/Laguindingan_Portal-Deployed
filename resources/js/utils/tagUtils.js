import React from "react";
import DOMPurify from "dompurify";

export const TAG_SUGGESTIONS = {
    classwork: [
        { value: 1, label: "Assignment-001", category: "classwork" },
        { value: 2, label: "Quiz-Module-1", category: "classwork" },
        { value: 3, label: "Project-Final", category: "classwork" },
        { value: 4, label: "Exam-Midterm", category: "classwork" },
    ],
    users: [
        { value: 101, label: "John Smith", category: "users" },
        { value: 102, label: "Maria Garcia", category: "users" },
        { value: 103, label: "Ahmed Khan", category: "users" },
        { value: 104, label: "Lisa Wong", category: "users" },
        { value: 105, label: "James Brown", category: "users" },
    ],
    attendance: [
        { value: 1, label: "2024-01-15", category: "attendance" },
        { value: 2, label: "2024-01-22", category: "attendance" },
        { value: 3, label: "2024-01-29", category: "attendance" },
        { value: 4, label: "2024-02-05", category: "attendance" },
    ],
    groups: [
        { value: 1, label: "Group-A", category: "groups" },
        { value: 2, label: "Group-B", category: "groups" },
        { value: 3, label: "Group-C", category: "groups" },
        { value: 4, label: "Group-D", category: "groups" },
    ],
};

export const TAG_COLOR_MAP = {
    classwork: "#2196f3",
    users: "#22c55e",
    attendance: "#f97316",
    groups: "#a855f7",
};

export const getTagCategory = (tag) => {
    if (typeof tag === "string") return "classwork";
    if (typeof tag === "object" && tag.category) return tag.category;
    return "classwork";
};

export const getTagColor = (category) => {
    return TAG_COLOR_MAP[category] || TAG_COLOR_MAP.classwork;
};

export const extractTags = (text, availableTags = null) => {
    const tags = [];

    // Prefer the caller-provided (real) tag list — e.g. classworks fetched
    // from /messages/taggable-classworks. Fall back to the static samples
    // for backwards compatibility.
    const allTags = Array.isArray(availableTags)
        ? availableTags.map((item) => ({
              category: "classwork",
              ...item,
          }))
        : Object.entries(TAG_SUGGESTIONS).flatMap(([category, items]) =>
              items.map((item) => ({ ...item, category }))
          );

    // Sort by label length (longest first) to avoid partial matches
    allTags.sort((a, b) => b.label.length - a.label.length);

    // Longest labels CLAIM their text range first so a shorter title that
    // is a prefix of a longer one (e.g. "Final Project" inside
    // "Final Project Presentation") doesn't double-match the same text.
    const claimed = [];
    allTags.forEach((tag) => {
        const tagPattern = `@${tag.label}`;
        // Escape special regex characters in the pattern
        const escapedPattern = tagPattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Look for @tag followed by space, punctuation, or end of string
        const regex = new RegExp(`${escapedPattern}(?=\\s|[.!?,;:]|$)`, 'g');
        let match;
        while ((match = regex.exec(text)) !== null) {
            const start = match.index;
            const end = start + tagPattern.length;
            const overlaps = claimed.some(([s, e]) => start < e && end > s);
            if (!overlaps) {
                claimed.push([start, end]);
                if (!tags.find((t) => t.label === tag.label)) {
                    tags.push(tag);
                }
                break;
            }
        }
    });

    return tags;
};

export const TaggedMessageRenderer = ({ message, tags, onTagClick }) => {
    if (!tags || tags.length === 0) {
        const sanitized = DOMPurify.sanitize(message);
        const withLineBreaks = sanitized.replace(/\n/g, "<br />");
        return <div dangerouslySetInnerHTML={{ __html: withLineBreaks }} />;
    }

    const elements = [];
    let lastIndex = 0;
    let text = message;

    // Claim non-overlapping occurrences (longest label first) so a shorter
    // title nested inside a longer one — "Final Project" inside
    // "Final Project Presentation" — never renders twice, then emit the
    // chips left-to-right.
    const claimedRanges = [];
    const orderedMatches = [...tags]
        .map((tag) => ({
            tag,
            label: typeof tag === "string" ? tag : tag?.label,
        }))
        .filter((t) => !!t.label)
        .sort((a, b) => b.label.length - a.label.length)
        .map(({ tag, label }) => {
            const pattern = `@${label}`;
            let idx = text.indexOf(pattern);
            while (idx !== -1) {
                const end = idx + pattern.length;
                const overlaps = claimedRanges.some(
                    ([s, e]) => idx < e && end > s
                );
                if (!overlaps) {
                    claimedRanges.push([idx, end]);
                    return { tag, label, index: idx };
                }
                idx = text.indexOf(pattern, idx + 1);
            }
            return null;
        })
        .filter(Boolean)
        .sort((a, b) => a.index - b.index);

    orderedMatches.forEach(({ tag, label, index }) => {
        const tagLabel = label;
        const category = getTagCategory(tag);
        const tagColor = getTagColor(category);
        const tagPattern = `@${tagLabel}`;

        {
            if (index > lastIndex) {
                elements.push(
                    <span key={`text-${lastIndex}`}>{text.substring(lastIndex, index)}</span>
                );
            }

            const clickable = typeof onTagClick === "function";
            elements.push(
                <span
                    key={`tag-${tagLabel}`}
                    className={
                        "tagged-message__inline-tag" +
                        (clickable ? " tagged-message__inline-tag--clickable" : "")
                    }
                    // The CSS reads `--tag-color` to derive background, text,
                    // and hover tints. Setting it inline lets each tag stay
                    // color-coded by category without hard-coding palettes
                    // in the stylesheet.
                    style={{ "--tag-color": tagColor }}
                    role={clickable ? "button" : undefined}
                    tabIndex={clickable ? 0 : undefined}
                    onClick={
                        clickable
                            ? (e) => {
                                  e.stopPropagation();
                                  onTagClick(tag);
                              }
                            : undefined
                    }
                    onKeyDown={
                        clickable
                            ? (e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                      e.preventDefault();
                                      onTagClick(tag);
                                  }
                              }
                            : undefined
                    }
                >
                    <span className="tagged-message__tag-prefix">@</span>
                    <span className="tagged-message__tag-label">{tagLabel}</span>
                </span>
            );

            lastIndex = index + tagPattern.length;
        }
    });

    if (lastIndex < text.length) {
        elements.push(
            <span key={`text-${lastIndex}`}>{text.substring(lastIndex)}</span>
        );
    }

    return <div>{elements}</div>;
};
