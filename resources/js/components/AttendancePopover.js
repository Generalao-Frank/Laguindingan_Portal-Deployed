/**
 * AttendancePopover — shared component.
 *
 * Renders a small status button that opens a popover with attendance details
 * (status, quarter, time, optional notes). Used in:
 *   - AttendanceTab  (inline table cells)
 *   - GradesheetTab  (replaces AttendanceModal)
 *   - MapboxRadarScan (replaces the student-detail Modal)
 */
import React from "react";
import {
    Button,
    Popover,
    Image,
    Drawer,
    Space,
    Avatar,
    Tag,
} from "antd";
import {
    CheckOutlined,
    CloseOutlined,
    ClockCircleOutlined,
    BookOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    InfoCircleOutlined,
    FileTextOutlined,
    UserOutlined,
    EnvironmentOutlined,
    AimOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { ATTENDANCE_IMAGE } from "~/utils/constant";

/* ── tiny helpers ─────────────────────────────────────────────────────────── */
const cx = (...cls) => cls.filter(Boolean).join(" ");

const AT_CHIP_HEX = {
    green: "#22c55e",
    orange: "#f97316",
    red: "#ef4444",
    blue: "#3b82f6",
    purple: "#8b5cf6",
    cyan: "#06b6d4",
    volcano: "#f97316",
    magenta: "#ec4899",
    success: "#22c55e",
    processing: "#3b82f6",
    error: "#ef4444",
    default: "#94a3b8",
};
const TypeChip = ({ color = "default", children }) => {
    const hex = AT_CHIP_HEX[color] ?? color;
    return (
        <span className="type-chip" style={{ "--chip-color": hex }}>
            <span className="type-chip__dot" />
            {children}
        </span>
    );
};

const getStatusConfig = (status, hasNotes) => {
    const s = status?.toLowerCase();
    const base = {
        present: { icon: <CheckCircleOutlined />, tagColor: "green" },
        late:    { icon: <ClockCircleOutlined />, tagColor: "orange" },
        absent:  { icon: <CloseCircleOutlined />, tagColor: "red" },
        default: { icon: <InfoCircleOutlined  />, tagColor: "default" },
    };
    const withNotes = {
        present: { icon: <CheckCircleOutlined />, tagColor: "cyan" },
        late:    { icon: <ClockCircleOutlined />, tagColor: "volcano" },
        absent:  { icon: <CloseCircleOutlined />, tagColor: "magenta" },
    };
    if (hasNotes && withNotes[s]) return withNotes[s];
    return base[s] || base.default;
};

const getQuarterConfig = (quarter) => {
    switch (quarter?.toLowerCase()) {
        case "first":  return { tagColor: "blue" };
        case "second": return { tagColor: "green" };
        case "third":  return { tagColor: "orange" };
        default:       return { tagColor: "purple" };
    }
};

/* ── AttendancePopover ────────────────────────────────────────────────────── */
/**
 * Props:
 *   attendanceRecord  — the attendance row object
 *   onViewDetails     — optional: called when faculty wants the full detail
 */
const AttendancePopover = React.memo(({ attendanceRecord, onViewDetails }) => {
    if (!attendanceRecord) return null;

    const hasNotes = Boolean(attendanceRecord.notes);
    const statusConfig = getStatusConfig(attendanceRecord?.status, hasNotes);
    const quarterConfig = getQuarterConfig(attendanceRecord?.quarter);
    const statusTone   = attendanceRecord?.status?.toLowerCase() || "default";

    const formattedTime = attendanceRecord?.date_time && dayjs(attendanceRecord.date_time).isValid()
        ? dayjs(attendanceRecord.date_time).format("h:mm A")
        : "No time recorded";
    const formattedDate = attendanceRecord?.date_time && dayjs(attendanceRecord.date_time).isValid()
        ? dayjs(attendanceRecord.date_time).format("MMM D, YYYY")
        : "";

    const statusToneClass = hasNotes
        ? `attendance-popover__status-card--${statusTone}-notes`
        : `attendance-popover__status-card--${statusTone}`;
    const quarterToneClass = attendanceRecord?.quarter
        ? `attendance-popover__term-card--${attendanceRecord.quarter.toLowerCase()}`
        : "";

    /* ── popover title ──────────────────────────────────────────────────── */
    const popoverTitle = (
        <div className="attendance-popover__title-shell">
            <div className="attendance-popover__header">
                <div className="attendance-popover__header-row">
                    <div className={cx("attendance-popover__status-dot", `attendance-popover__status-dot--${statusTone}`)} />
                    <span className="attendance-popover__heading">Attendance Details</span>
                </div>
            </div>

            <div className="attendance-popover__meta-grid">
                <div className={cx("attendance-popover__status-card", statusToneClass)}>
                    <div className="attendance-popover__meta-head">
                        <span className="attendance-popover__meta-icon">{statusConfig.icon}</span>
                        <span className="attendance-popover__meta-label">Status</span>
                    </div>
                    <TypeChip color={statusConfig.tagColor}>
                        {attendanceRecord?.status || "N/A"}
                    </TypeChip>
                </div>

                {attendanceRecord?.quarter && (
                    <div className={cx("attendance-popover__term-card", quarterToneClass)}>
                        <div className="attendance-popover__meta-head">
                            <BookOutlined className="attendance-popover__term-icon" />
                            <span className="attendance-popover__meta-label">Term</span>
                        </div>
                        <TypeChip color={quarterConfig.tagColor}>{attendanceRecord.quarter}</TypeChip>
                    </div>
                )}
            </div>

            <div className="attendance-popover__time-card">
                <div className="attendance-popover__time-row">
                    <div className="attendance-popover__time-icon-wrap">
                        <ClockCircleOutlined className="attendance-popover__time-icon" />
                    </div>
                    <div className="attendance-popover__time-copy">
                        <div className="attendance-popover__time-label">Time Recorded</div>
                        <div className="attendance-popover__time-value">{formattedTime}</div>
                        {formattedDate && (
                            <div className="attendance-popover__time-date">{formattedDate}</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );

    /* ── popover content (image / notes) ───────────────────────────────── */
    const popoverContent = attendanceRecord?.attendace_image ? (
        <div className="attendance-popover__content attendance-popover__content--image">
            <Image
                src={`${ATTENDANCE_IMAGE}${attendanceRecord.attendace_image}`}
                alt="Attendance Image"
                width={180}
                height={180}
                className="attendance-popover__image"
            />
            {attendanceRecord?.notes && (
                <div className="attendance-popover__notes">
                    <div className="attendance-popover__notes-row">
                        <FileTextOutlined className="attendance-popover__notes-icon" />
                        <div>
                            <div className="attendance-popover__notes-label">Notes:</div>
                            <div className="attendance-popover__notes-copy">{attendanceRecord.notes}</div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    ) : (
        <div className="attendance-popover__content attendance-popover__content--empty">
            {attendanceRecord?.notes && (
                <div className="attendance-popover__notes attendance-popover__notes--empty">
                    <div className="attendance-popover__notes-row">
                        <FileTextOutlined className="attendance-popover__notes-icon attendance-popover__notes-icon--large" />
                        <div>
                            <div className="attendance-popover__notes-label attendance-popover__notes-label--large">Notes:</div>
                            <div className="attendance-popover__notes-copy attendance-popover__notes-copy--large">{attendanceRecord.notes}</div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

    /* ── trigger styling (custom span, not an antd Button) ──────────────── */
    const getTriggerProps = () => {
        const s = attendanceRecord?.status?.toLowerCase();
        if (hasNotes) {
            if (s === "present") return { icon: <CheckOutlined />, className: "attendance-popover__trigger attendance-popover__trigger--present-notes" };
            if (s === "late")    return { icon: <ClockCircleOutlined />, className: "attendance-popover__trigger attendance-popover__trigger--late-notes" };
            if (s === "absent")  return { icon: <CloseOutlined />, className: "attendance-popover__trigger attendance-popover__trigger--absent-notes" };
        }
        if (s === "present") return { icon: <CheckOutlined />, className: "attendance-popover__trigger attendance-popover__trigger--present" };
        if (s === "late")    return { icon: <ClockCircleOutlined />, className: "attendance-popover__trigger attendance-popover__trigger--late" };
        if (s === "absent")  return { icon: <CloseOutlined />, className: "attendance-popover__trigger attendance-popover__trigger--absent" };
        return { icon: <CheckOutlined />, className: "attendance-popover__trigger attendance-popover__trigger--default" };
    };
    const triggerProps = getTriggerProps();

    return (
        <Popover
            content={popoverContent}
            title={popoverTitle}
            trigger="click"
            placement="top"
            overlayClassName="attendance-popover"
        >
            <span
                role="button"
                tabIndex={0}
                className={cx(triggerProps.className, "attendance-popover__trigger-btn")}
            >
                {triggerProps.icon}
            </span>
        </Popover>
    );
});

/* ── AttendanceDetailDrawer ───────────────────────────────────────────────── */
/**
 * A full Drawer version of the attendance details — used in GradesheetTab
 * (replaces AttendanceModal) and MapboxRadarScan (replaces the student Modal).
 *
 * Props:
 *   open              — boolean
 *   onClose           — () => void
 *   attendanceRecord  — attendance row object
 *   student           — optional: { name, zone, distance, lat, lng, marked_at, image }
 *                       Pass when opened from the radar map to show location info.
 *   zoneColor         — optional: hex string for zone badge
 */
export const AttendanceDetailDrawer = React.memo(
    ({ open, onClose, attendanceRecord, student, zoneColor }) => {
        const record = attendanceRecord || {};
        const hasNotes = Boolean(record.notes);
        const statusConfig = getStatusConfig(record.status, hasNotes);
        const quarterConfig = getQuarterConfig(record.quarter);

        const statusTone = record.status?.toLowerCase() || "default";
        const statusToneClass = hasNotes
            ? `attendance-popover__status-card--${statusTone}-notes`
            : `attendance-popover__status-card--${statusTone}`;
        const quarterToneClass = record.quarter
            ? `attendance-popover__term-card--${record.quarter.toLowerCase()}`
            : "";

        const formattedDateTime =
            record?.date_time && dayjs(record.date_time).isValid()
                ? dayjs(record.date_time).format("MMM D, YYYY h:mm A")
                : record?.date && dayjs(record.date).isValid()
                  ? dayjs(record.date).format("MMM D, YYYY")
                  : "No time recorded";

        return (
            <Drawer
                title={
                    <Space>
                        {student ? (
                            <>
                                <Avatar
                                    size={32}
                                    src={student.image}
                                    icon={<UserOutlined />}
                                    style={{ background: zoneColor }}
                                />
                                <div>
                                    <div style={{ fontWeight: 700, fontSize: 14 }}>{student.name}</div>
                                    {student.zone && (
                                        <div style={{ fontSize: 11, color: zoneColor, fontWeight: 600 }}>
                                            {student.zone.toUpperCase()} ZONE
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <>
                                <div className={cx("attendance-popover__status-dot", `attendance-popover__status-dot--${statusTone}`)} />
                                <span>Attendance Details</span>
                            </>
                        )}
                    </Space>
                }
                open={open}
                onClose={onClose}
                placement="right"
                width={400}
                className="app-drawer-surface"
                footer={
                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <Button onClick={onClose}>Close</Button>
                    </div>
                }
            >
                <div className="attendance-popover__title-shell" style={{ border: "none", padding: 0 }}>
                    {/* Status & Term */}
                    <div className="attendance-popover__meta-grid" style={{ marginBottom: 12 }}>
                        <div className={cx("attendance-popover__status-card", statusToneClass)}>
                            <div className="attendance-popover__meta-head">
                                <span className="attendance-popover__meta-icon">{statusConfig.icon}</span>
                                <span className="attendance-popover__meta-label">Status</span>
                            </div>
                            <TypeChip color={statusConfig.tagColor}>
                                {record.status || "N/A"}
                            </TypeChip>
                        </div>

                        {record.quarter && (
                            <div className={cx("attendance-popover__term-card", quarterToneClass)}>
                                <div className="attendance-popover__meta-head">
                                    <BookOutlined className="attendance-popover__term-icon" />
                                    <span className="attendance-popover__meta-label">Term</span>
                                </div>
                                <TypeChip color={quarterConfig.tagColor}>{record.quarter}</TypeChip>
                            </div>
                        )}
                    </div>

                    {/* Time */}
                    <div className="attendance-popover__time-card" style={{ marginBottom: 12 }}>
                        <div className="attendance-popover__time-row">
                            <div className="attendance-popover__time-icon-wrap">
                                <ClockCircleOutlined className="attendance-popover__time-icon" />
                            </div>
                            <div className="attendance-popover__time-copy">
                                <div className="attendance-popover__time-label">Time Recorded</div>
                                <div className="attendance-popover__time-value">{formattedDateTime}</div>
                            </div>
                        </div>
                    </div>

                    {/* Radar location info (only when opened from radar map) */}
                    {student && (
                        <div className="attendance-popover__time-card" style={{ marginBottom: 12 }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                {student.distance != null && (
                                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                        <AimOutlined style={{ color: zoneColor }} />
                                        <span style={{ fontSize: 13 }}>
                                            Distance:{" "}
                                            <strong style={{ color: zoneColor }}>
                                                {student.distance}m
                                            </strong>
                                        </span>
                                    </div>
                                )}
                                {(student.lat || student.lng) && (
                                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                        <EnvironmentOutlined />
                                        <span style={{ fontSize: 12, color: "var(--app-card-muted, #94a3b8)" }}>
                                            {student.lat?.toFixed(6)}, {student.lng?.toFixed(6)}
                                        </span>
                                    </div>
                                )}
                                {student.marked_at && (
                                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                        <ClockCircleOutlined />
                                        <span style={{ fontSize: 12 }}>
                                            Checked in: {new Date(student.marked_at).toLocaleTimeString()}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Image */}
                    {record.attendace_image && (
                        <div className="attendance-popover__content attendance-popover__content--image" style={{ marginBottom: 12 }}>
                            <Image
                                src={`${ATTENDANCE_IMAGE}${record.attendace_image}`}
                                alt="Attendance"
                                width={180}
                                height={180}
                                className="attendance-popover__image"
                            />
                        </div>
                    )}

                    {/* Notes */}
                    {record.notes && (
                        <div className="attendance-popover__notes">
                            <div className="attendance-popover__notes-row">
                                <FileTextOutlined className="attendance-popover__notes-icon" />
                                <div>
                                    <div className="attendance-popover__notes-label">Notes:</div>
                                    <div className="attendance-popover__notes-copy">{record.notes}</div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </Drawer>
        );
    },
);

export default AttendancePopover;
