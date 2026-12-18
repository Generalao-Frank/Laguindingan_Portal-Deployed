import React, { useRef, useEffect, useState, useImperativeHandle } from "react";
import { SendOutlined, InfoCircleOutlined } from "@ant-design/icons";
import "~/assets/scss/CustomMessageInput.scss";

const TAG_PATTERNS = {
    classwork: [
        { value: 1, label: "Assignment-001" },
        { value: 2, label: "Quiz-Module-1" },
        { value: 3, label: "Project-Final" },
        { value: 4, label: "Exam-Midterm" },
    ],
    users: [
        { value: 101, label: "John Smith" },
        { value: 102, label: "Maria Garcia" },
        { value: 103, label: "Ahmed Khan" },
        { value: 104, label: "Lisa Wong" },
        { value: 105, label: "James Brown" },
    ],
    attendance: [
        { value: 1, label: "2024-01-15" },
        { value: 2, label: "2024-01-22" },
        { value: 3, label: "2024-01-29" },
        { value: 4, label: "2024-02-05" },
    ],
    groups: [
        { value: 1, label: "Group-A" },
        { value: 2, label: "Group-B" },
        { value: 3, label: "Group-C" },
        { value: 4, label: "Group-D" },
    ],
};

const CustomMessageInput = React.forwardRef(({
    value,
    onChange,
    onKeyDown,
    onSend,
    placeholder = "Type @ for suggestions...",
    disabled = false,
    showSuggestions = false,
    suggestions = {},
    onSuggestionSelect,
    tags = [],
}, forwardedRef) => {
    const contentEditableRef = useRef(null);
    const [isEmpty, setIsEmpty] = useState(true);
    const isUserTypingRef = useRef(false);

    // Expose focus method for parent component
    useImperativeHandle(forwardedRef, () => ({
        focus: () => {
            if (contentEditableRef.current) {
                contentEditableRef.current.focus();
                // Move cursor to end of content
                const range = document.createRange();
                const sel = window.getSelection();
                range.selectNodeContents(contentEditableRef.current);
                range.collapse(false);
                sel.removeAllRanges();
                sel.addRange(range);
            }
        },
    }));

    // Handle contenteditable input
    const handleInput = (e) => {
        isUserTypingRef.current = true;
        const text = e.currentTarget.textContent || "";
        onChange({ target: { value: text } });
        setIsEmpty(!text.trim());
    };

    // Handle key down
    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            onSend?.();
        }
        onKeyDown?.(e);
    };

    // Sync contenteditable with value from parent
    useEffect(() => {
        if (contentEditableRef.current) {
            const currentText = contentEditableRef.current.textContent || "";

            if (!value) {
                // Clear when message is sent
                if (isUserTypingRef.current) {
                    contentEditableRef.current.textContent = "";
                    setIsEmpty(true);
                    isUserTypingRef.current = false;
                }
            } else if (currentText !== value) {
                // Update contenteditable when value changes (e.g., tag selected)
                // but don't update if user is currently typing
                if (!isUserTypingRef.current) {
                    contentEditableRef.current.textContent = value;
                    // Move cursor to end
                    const range = document.createRange();
                    const sel = window.getSelection();
                    range.selectNodeContents(contentEditableRef.current);
                    range.collapse(false);
                    sel.removeAllRanges();
                    sel.addRange(range);
                    setIsEmpty(!value.trim());
                }
            }
        }
    }, [value]);

    const getTagColor = (category) => {
        const colors = {
            classwork: "#2196f3",
            users: "#22c55e",
            attendance: "#f97316",
            groups: "#a855f7",
        };
        return colors[category] || "#f97316";
    };

    // Build highlight HTML for display only (not for editing)
    const renderHighlights = () => {
        let text = value || "";
        const elements = [];
        let lastIndex = 0;

        // Claim non-overlapping ranges (longest label first) so a shorter
        // title nested inside a longer one doesn't highlight twice, then
        // render in text order.
        const claimed = [];
        const tagsWithPosition = [...tags]
            .sort((a, b) => (b.label?.length || 0) - (a.label?.length || 0))
            .map((tag) => {
                const pattern = `@${tag.label}`;
                let index = text.indexOf(pattern);
                while (index !== -1) {
                    const end = index + pattern.length;
                    const overlaps = claimed.some(
                        ([s, e]) => index < e && end > s
                    );
                    if (!overlaps) {
                        claimed.push([index, end]);
                        return { tag, pattern, index };
                    }
                    index = text.indexOf(pattern, index + 1);
                }
                return null;
            })
            .filter(Boolean)
            .sort((a, b) => a.index - b.index);

        tagsWithPosition.forEach(({ tag, pattern, index }) => {
            // Add text before tag
            if (index > lastIndex) {
                elements.push(
                    <span key={`text-${lastIndex}`}>{text.substring(lastIndex, index)}</span>
                );
            }

            // Add highlighted tag (must match underlying text width: "@" + label)
            // Background is a SOLID per-category color (set in SCSS) so it fully
            // covers the contenteditable text below it — otherwise the dark
            // underlying "@John Smith" ghosts through and looks duplicated.
            const tagColor = getTagColor(tag.category);
            const category = tag.category || "classwork";

            elements.push(
                <span
                    key={`tag-${index}`}
                    className={`custom-message-input__inline-tag custom-message-input__inline-tag--${category}`}
                    style={{ color: tagColor }}
                >
                    {pattern}
                </span>
            );

            lastIndex = index + pattern.length;
        });

        // Add remaining text
        if (lastIndex < text.length) {
            elements.push(
                <span key={`text-${lastIndex}`}>{text.substring(lastIndex)}</span>
            );
        }

        return elements;
    };

    return (
        <div className="custom-message-input">
            {showSuggestions && Object.keys(suggestions).length > 0 && (
                <div className="custom-message-input__suggestions">
                    {Object.entries(suggestions).map(([category, items]) => (
                        <div key={category} className="custom-message-input__category">
                            <div className="custom-message-input__category-title">
                                {category === "classwork" && "📋 Classwork"}
                                {category === "users" && "👤 Users"}
                                {category === "attendance" && "📅 Attendance"}
                                {category === "groups" && "👥 Groups"}
                            </div>
                            {items.map((item) => (
                                <div
                                    key={item.value}
                                    className={`custom-message-input__suggestion-item custom-message-input__suggestion-item--${category}`}
                                    onClick={() => {
                                        // Allow next value sync to overwrite the contenteditable
                                        isUserTypingRef.current = false;
                                        onSuggestionSelect?.(item);
                                    }}
                                >
                                    <span className="custom-message-input__suggestion-icon">
                                        {category === "classwork" && "📋"}
                                        {category === "users" && "👤"}
                                        {category === "attendance" && "📅"}
                                        {category === "groups" && "👥"}
                                    </span>
                                    <span className="custom-message-input__suggestion-text">
                                        {item.label}
                                        {(item.class_name || item.type) && (
                                            <span className="custom-message-input__suggestion-meta">
                                                {[
                                                    item.type
                                                        ? String(item.type).replace(/-/g, " ")
                                                        : null,
                                                    item.class_name || null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(" · ")}
                                            </span>
                                        )}
                                    </span>
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            )}

            <div className="custom-message-input__wrapper">
                <div className="custom-message-input__editor">
                    <div
                        ref={contentEditableRef}
                        className="custom-message-input__content"
                        contentEditable={!disabled}
                        onInput={handleInput}
                        onKeyDown={handleKeyDown}
                        spellCheck="false"
                        suppressContentEditableWarning
                    />

                    {/* Highlight layer showing tags - on top with pointer-events: none */}
                    {tags.length > 0 && (
                        <div className="custom-message-input__highlights">
                            {renderHighlights()}
                        </div>
                    )}
                    {isEmpty && (
                        <div className="custom-message-input__placeholder">
                            {placeholder}
                        </div>
                    )}
                </div>

                <button
                    className="custom-message-input__send-btn"
                    onClick={onSend}
                    disabled={isEmpty || disabled}
                    title="Send (Enter)"
                >
                    <SendOutlined />
                </button>
            </div>
        </div>
    );
});

CustomMessageInput.displayName = "CustomMessageInput";

export default CustomMessageInput;
