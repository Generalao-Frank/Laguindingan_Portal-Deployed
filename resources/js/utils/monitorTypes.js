/**
 * Catalog of quiz-monitoring event types for the faculty UI. Mirrors the
 * mobile catalog (classtrackApp/src/utils/monitorTypes.js) so the `type`
 * values stay in sync across mobile → backend → faculty page.
 *
 * severity: 'info' | 'warning' | 'critical'
 */
export const MONITOR_TYPES = {
    no_face: { label: "No face detected", severity: "warning", icon: "👤" },
    multiple_faces: { label: "Multiple faces", severity: "critical", icon: "👥" },
    duplicate_face: { label: "Duplicate face", severity: "critical", icon: "🧑‍🤝‍🧑" },
    location_change: { label: "Location changed", severity: "warning", icon: "📍" },
    offline: { label: "Went offline", severity: "warning", icon: "📡" },
    online: { label: "Back online", severity: "info", icon: "🌐" },
    app_background: { label: "Left the app", severity: "critical", icon: "📱" },
    app_switch: { label: "Opened another app", severity: "critical", icon: "📲" },
    usage_access_off: { label: "App tracking unavailable", severity: "warning", icon: "🚫" },
    usage_access_on: { label: "App tracking enabled", severity: "info", icon: "✅" },
    usage_access_declined: { label: "Started without app tracking", severity: "warning", icon: "⚠️" },
    app_unpinned: { label: "Unpinned the app", severity: "critical", icon: "📌" },
    screenshot_attempt: { label: "Screenshot attempt", severity: "critical", icon: "📸" },
    quiz_started: { label: "Started the quiz", severity: "info", icon: "▶️" },
    quiz_submitted: { label: "Submitted the quiz", severity: "info", icon: "✅" },
    section_complete: { label: "Completed a section", severity: "info", icon: "🏁" },
    hand_raised: { label: "Raised their hand", severity: "info", icon: "✋" },
    hand_lowered: { label: "Lowered their hand", severity: "info", icon: "🤚" },
};

export const getMonitorLabel = (type) => MONITOR_TYPES[type]?.label || type;
export const getMonitorSeverity = (type) =>
    MONITOR_TYPES[type]?.severity || "info";
export const getMonitorIcon = (type) => MONITOR_TYPES[type]?.icon || "•";

export const SEVERITY_COLORS = {
    info: "#1890ff",
    warning: "#faad14",
    critical: "#f5222d",
};

export const getSeverityColor = (severity) =>
    SEVERITY_COLORS[severity] || SEVERITY_COLORS.info;
