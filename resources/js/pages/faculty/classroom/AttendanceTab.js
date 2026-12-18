import {
    Card,
    Button,
    Spin,
    Empty,
    Typography,
    Popover,
    Image,
    Table,
    Input,
    Space,
    Segmented,
    Modal,
    Form,
    DatePicker,
    Checkbox,
    TimePicker,
    Select,
    message,
    Statistic,
    Row,
    Col,
    Progress,
    Divider,
    List,
    Avatar,
    FloatButton,
    Tooltip,
    Drawer,
    Badge,
} from "antd";
import React, { useState, useMemo, useCallback, useEffect } from "react";
import { useQueryClient } from "react-query";
import useClassroomAttendance from "~/hooks/useClassroomAttendance";
import useAttendanceExcuses from "~/hooks/useAttendanceExcuses";
import AttendanceExcuses from "./AttendanceExcuses";
import { useParams } from "react-router-dom";
import {
    CheckOutlined,
    CloseOutlined,
    ClockCircleOutlined,
    SearchOutlined,
    BookOutlined,
    UserAddOutlined,
    CheckCircleOutlined,
    BarChartOutlined,
    UserOutlined,
    TeamOutlined,
    CalendarOutlined,
    CheckSquareOutlined,
    CloseSquareOutlined,
    FieldTimeOutlined,
    FilterOutlined,
    RadarChartOutlined,
    CloseCircleOutlined,
    InfoCircleOutlined,
    ExclamationCircleOutlined,
    DownOutlined,
    DashboardOutlined,
    PieChartOutlined,
    EyeOutlined,
    EyeInvisibleOutlined,
    FileTextOutlined,
    TrophyOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { ATTENDANCE_IMAGE, QUARTERS } from "~/utils/constant";
import Highlighter from "react-highlight-words";
import useClassroomStore from "~/states/classroomState";
import { FloatingButton, AttendancePopover } from "~/components";
import "~/assets/scss/AttendanceTab.scss";

const { Option } = Select;
const { Search } = Input;
const { Text, Paragraph } = Typography;
const cx = (...classes) => classes.filter(Boolean).join(" ");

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

const DaySummaryModal = ({
    visible,
    onClose,
    date,
    attendanceData,
    students,
}) => {
    if (!visible || !date || !attendanceData) return null;

    // Filter attendance for this specific day
    const dayAttendance = attendanceData.filter(
        (att) =>
            dayjs(att.date_time).isValid() &&
            dayjs(att.date_time).format("YYYY-MM-DD") ===
                dayjs(date).format("YYYY-MM-DD"),
    );

    // Separate students by status
    const presentStudents = dayAttendance.filter(
        (att) =>
            att.status?.toLowerCase() === "present" ||
            att.status?.toLowerCase() === "late",
    );

    const absentStudents = dayAttendance.filter(
        (att) => att.status?.toLowerCase() === "absent",
    );

    const onTimeStudents = presentStudents.filter(
        (att) => att.status?.toLowerCase() === "present",
    );

    const lateStudents = presentStudents.filter(
        (att) => att.status?.toLowerCase() === "late",
    );

    // Get students without attendance records
    const presentStudentIds = dayAttendance.map((att) => att.student_id);
    const noRecordStudents =
        students?.filter(
            (student) => !presentStudentIds.includes(student.student.id),
        ) || [];

    // Combine absent students from records and no-record students
    const allAbsentStudents = [
        ...absentStudents.map((att) => {
            const student = students?.find(
                (s) => s.student.id === att.student_id,
            );
            return {
                ...student,
                attendanceRecord: att,
                isMarkedAbsent: true,
                hasNotes: !!att.notes,
            };
        }),
        ...noRecordStudents.map((student) => ({
            ...student,
            attendanceRecord: null,
            isMarkedAbsent: false,
            hasNotes: false,
        })),
    ];

    const presentCount = presentStudents.length;
    const absentCount = absentStudents.length + noRecordStudents.length;
    const totalStudentsCount = students?.length || 0;
    const lateCount = lateStudents.length;
    const onTimeCount = onTimeStudents.length;

    // Calculate attendance rate including only present students (not absent)
    const attendanceRate = totalStudentsCount
        ? (presentCount / totalStudentsCount) * 100
        : 0;

    // Calculate notes statistics
    const studentsWithNotes = dayAttendance.filter(
        (att) => att.notes && att.notes.trim() !== "",
    ).length;
    const absentWithNotes = absentStudents.filter(
        (att) => att.notes && att.notes.trim() !== "",
    ).length;

    // State for tab management
    const [activeTab, setActiveTab] = useState("present");
    const [notesModal, setNotesModal] = useState({
        visible: false,
        student: null,
        studentInfo: null,
        notes: "",
        attendanceRecord: null,
        isAbsent: false,
    });

    // State for search
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);

    const handleOpenNotesModal = (
        student,
        attendanceRecord = null,
        isAbsent = false, 
    ) => {
        setNotesModal({
            visible: true,
            student,
            studentInfo: student.student || student,
            notes: attendanceRecord?.notes || "",
            attendanceRecord,
            isAbsent,
        });
    };

    const handleCloseNotesModal = () => {
        setNotesModal({
            visible: false,
            student: null,
            studentInfo: null,
            notes: "",
            attendanceRecord: null,
            isAbsent: false,
        });
    };

    const handleSaveNotes = async () => {
        try {
            message.success(
                notesModal.isAbsent
                    ? "Absence notes saved"
                    : "Attendance notes saved",
            );
            handleCloseNotesModal();
        } catch (error) {
            message.error("Failed to save notes");
            console.error("Error saving notes:", error);
        }
    };

    const handleSearch = (value) => {
        setSearchQuery(value);
        setIsSearching(true);

        if (!value.trim()) {
            setSearchResults([]);
            setIsSearching(false);
            return;
        }

        const query = value.toLowerCase();
        const results = [];

        // Search in present students
        presentStudents.forEach((att) => {
            const student = students?.find(
                (s) => s.student.id === att.student_id,
            );
            if (student) {
                const name =
                    `${student.student.lname}, ${student.student.fname}`.toLowerCase();
                if (name.includes(query)) {
                    results.push({
                        type: "present",
                        data: att,
                        student,
                        status: att.status,
                    });
                }
            }
        });

        // Search in absent students
        allAbsentStudents.forEach((studentData) => {
            const student = studentData.student;
            if (student) {
                const name = `${student.lname}, ${student.fname}`.toLowerCase();
                if (name.includes(query)) {
                    results.push({
                        type: "absent",
                        data: studentData,
                        student,
                        status: "absent",
                    });
                }
            }
        });

        setSearchResults(results);
        setIsSearching(false);
    };

    const clearSearch = () => {
        setSearchQuery("");
        setSearchResults([]);
    };

    const getStatusConfig = (status) => {
        const statusLower = status?.toLowerCase();
        switch (statusLower) {
            case "present":
                return {
                    color: "#52c41a",
                    bgColor: "#f6ffed",
                    borderColor: "#b7eb8f",
                    icon: <CheckCircleOutlined />,
                    label: "Present",
                };
            case "late":
                return {
                    color: "#fa8c16",
                    bgColor: "#fff7e6",
                    borderColor: "#ffd591",
                    icon: <ClockCircleOutlined />,
                    label: "Late",
                };
            case "absent":
                return {
                    color: "#ff4d4f",
                    bgColor: "#fff2f0",
                    borderColor: "#ffa39e",
                    icon: <CloseCircleOutlined />,
                    label: "Absent",
                };
            default:
                return {
                    color: "#8c8c8c",
                    bgColor: "#fafafa",
                    borderColor: "#d9d9d9",
                    icon: <InfoCircleOutlined />,
                    label: "Unknown",
                };
        }
    };

    // Function to filter students based on active tab
    const getDisplayStudents = () => {
        if (searchQuery && searchResults.length > 0) {
            return searchResults.filter((result) =>
                activeTab === "present"
                    ? result.type === "present"
                    : result.type === "absent",
            );
        }

        if (activeTab === "present") {
            return presentStudents;
        } else {
            return allAbsentStudents;
        }
    };

    const displayStudents = getDisplayStudents();
    const isSearchActive = searchQuery && searchResults.length > 0;
    const summaryRateTone =
        attendanceRate >= 90
            ? "success"
            : attendanceRate >= 75
              ? "processing"
              : "error";
    const progressTone =
        attendanceRate >= 90
            ? "#52c41a"
            : attendanceRate >= 75
              ? "#1890ff"
              : "#ff4d4f";
    const summaryStats = [
        {
            title: "TOTAL STUDENTS",
            value: totalStudentsCount,
            tone: "blue",
            icon: (
                <TeamOutlined className="attendance-day-summary__stat-card-icon" />
            ),
        },
        {
            title: "PRESENT",
            value: presentCount,
            tone: "green",
            icon: (
                <CheckCircleOutlined className="attendance-day-summary__stat-card-icon" />
            ),
        },
        {
            title: "ON TIME",
            value: onTimeCount,
            tone: "green",
            icon: (
                <CheckCircleOutlined className="attendance-day-summary__stat-card-icon" />
            ),
            subLabel: `${Math.round((onTimeCount / presentCount) * 100) || 0}% of present`,
        },
        {
            title: "LATE",
            value: lateCount,
            tone: "orange",
            icon: (
                <ClockCircleOutlined className="attendance-day-summary__stat-card-icon" />
            ),
            subLabel: `${Math.round((lateCount / presentCount) * 100) || 0}% of present`,
        },
        {
            title: "ABSENT",
            value: absentCount,
            tone: "red",
            icon: (
                <CloseCircleOutlined className="attendance-day-summary__stat-card-icon" />
            ),
        },
        {
            title: "WITH NOTES",
            value: studentsWithNotes,
            tone: "cyan",
            icon: (
                <FileTextOutlined className="attendance-day-summary__stat-card-icon" />
            ),
            subLabel: `${Math.round((studentsWithNotes / totalStudentsCount) * 100) || 0}% of total`,
        },
    ];
    const overviewStats = [
        {
            label: "Present Students",
            value: presentCount,
            tone: "green",
            icon: (
                <CheckCircleOutlined className="attendance-day-summary__overview-item-icon-svg" />
            ),
            description: `${presentCount} of ${totalStudentsCount} total`,
        },
        {
            label: "Absent Students",
            value: absentCount,
            tone: "red",
            icon: (
                <CloseCircleOutlined className="attendance-day-summary__overview-item-icon-svg" />
            ),
        },
        {
            label: "Late Arrivals",
            value: lateCount,
            tone: "orange",
            icon: (
                <ClockCircleOutlined className="attendance-day-summary__overview-item-icon-svg" />
            ),
        },
        {
            label: "With Notes",
            value: studentsWithNotes,
            tone: "cyan",
            icon: (
                <FileTextOutlined className="attendance-day-summary__overview-item-icon-svg" />
            ),
            description: `${Math.round((studentsWithNotes / totalStudentsCount) * 100) || 0}% of students`,
        },
    ];
    const attendanceTabs = [
        {
            key: "present",
            label: "Present Students",
            icon: <CheckCircleOutlined />,
            count: presentCount,
            tone: "green",
        },
        {
            key: "absent",
            label: "Absent Students",
            icon: <CloseCircleOutlined />,
            count: absentCount,
            tone: "red",
        },
    ];

    return (
        <>
            <Drawer
                className="attendance-day-summary"
                title={
                    <div className="attendance-day-summary__title">
                        <div className="attendance-day-summary__title-icon-wrap">
                            <CalendarOutlined className="attendance-day-summary__title-icon" />
                        </div>
                        <div className="attendance-day-summary__title-copy">
                            <div className="attendance-day-summary__title-row">
                                <div className="attendance-day-summary__title-text">
                                    Daily Attendance Summary
                                </div>
                                <TypeChip color={summaryRateTone}>
                                    {Math.round(attendanceRate)}% Rate
                                </TypeChip>
                            </div>
                            <div className="attendance-day-summary__date-line">
                                <CalendarOutlined />
                                {dayjs(date).format("dddd, MMMM D, YYYY")}
                            </div>
                        </div>
                    </div>
                }
                visible={visible}
                onClose={onClose}
                placement="right"
                width={"95vw"}
                footer={
                    <div className="attendance-day-summary__footer">
                        <div className="attendance-day-summary__footer-copy">
                            <div className="attendance-day-summary__footer-item">
                                <TeamOutlined />
                                <span>
                                    <strong>{presentCount}</strong> present of{" "}
                                    <strong>{totalStudentsCount}</strong> total
                                </span>
                            </div>
                            <Divider type="vertical" />
                            <div className="attendance-day-summary__footer-item">
                                <FileTextOutlined />
                                <span>
                                    <strong>{studentsWithNotes}</strong> with
                                    notes
                                </span>
                            </div>
                        </div>
                        <div className="attendance-day-summary__footer-actions">
                            <Button
                                onClick={onClose}
                                size="large"
                                className="attendance-day-summary__close-btn"
                            >
                                Close Summary
                            </Button>
                        </div>
                    </div>
                }
            >
                {/* Header Stats Section */}
                <div className="attendance-day-summary__stats">
                    <Row gutter={[16, 16]}>
                        {summaryStats.map((stat, index) => (
                            <Col xs={12} sm={8} md={4} key={index}>
                                <Card
                                    size="small"
                                    className="attendance-day-summary__stat-card"
                                >
                                    <div className="attendance-day-summary__stat-card-head">
                                        <div
                                            className={cx(
                                                "attendance-day-summary__stat-card-icon-wrap",
                                                `attendance-day-summary__stat-card-icon-wrap--${stat.tone}`,
                                            )}
                                        >
                                            {stat.icon}
                                        </div>
                                    </div>
                                    <div className="attendance-day-summary__stat-card-value">
                                        {stat.value}
                                    </div>
                                    <div className="attendance-day-summary__stat-card-title">
                                        {stat.title}
                                    </div>
                                    {stat.subLabel && (
                                        <div className="attendance-day-summary__stat-card-subtitle">
                                            {stat.subLabel}
                                        </div>
                                    )}
                                </Card>
                            </Col>
                        ))}
                    </Row>
                </div>

                {/* Search Section */}
                <div className="attendance-day-summary__search-section">
                    <div className="attendance-day-summary__search-row">
                        <Search
                            placeholder="Search students by name..."
                            allowClear
                            enterButton="Search"
                            size="large"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onSearch={handleSearch}
                            loading={isSearching}
                            className="attendance-day-summary__search-input"
                        />
                        {isSearchActive && (
                            <Button
                                onClick={clearSearch}
                                size="large"
                                icon={<CloseOutlined />}
                                className="attendance-day-summary__search-clear-btn"
                            >
                                Clear Search
                            </Button>
                        )}
                    </div>

                    {isSearchActive && (
                        <div className="attendance-day-summary__search-meta">
                            <div className="attendance-day-summary__search-meta-row">
                                <span className="attendance-day-summary__search-meta-copy">
                                    <SearchOutlined className="attendance-day-summary__search-meta-icon" />
                                    Found {searchResults.length} students
                                    matching "{searchQuery}"
                                </span>
                                <span className="attendance-day-summary__search-meta-copy attendance-day-summary__search-meta-copy--accent">
                                    <FilterOutlined className="attendance-day-summary__search-meta-icon" />
                                    Filtered by{" "}
                                    {activeTab === "present"
                                        ? "Present"
                                        : "Absent"}
                                </span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Main Content */}
                <div className="attendance-day-summary__content">
                    {/* Attendance Overview Card */}
                    <Card className="attendance-day-summary__overview-card">
                        <div className="attendance-day-summary__overview-head">
                            <DashboardOutlined className="attendance-day-summary__overview-icon" />
                            <Typography.Title
                                level={5}
                                className="attendance-day-summary__overview-title"
                            >
                                Attendance Overview
                            </Typography.Title>
                        </div>

                        <Row gutter={[24, 24]}>
                            <Col xs={24} md={12}>
                                <div className="attendance-day-summary__progress-wrap">
                                    <Progress
                                        percent={Math.round(attendanceRate)}
                                        type="circle"
                                        width={160}
                                        strokeColor={progressTone}
                                        trailColor="var(--attendance-summary-progress-trail)"
                                        format={(percent) => (
                                            <div className="attendance-day-summary__progress-copy">
                                                <div className="attendance-day-summary__progress-value">
                                                    {percent}%
                                                </div>
                                                <div className="attendance-day-summary__progress-label">
                                                    Attendance Rate
                                                </div>
                                            </div>
                                        )}
                                    />
                                </div>
                            </Col>
                            <Col xs={24} md={12}>
                                <div className="attendance-day-summary__overview-list">
                                    {overviewStats.map((item, index) => (
                                        <div
                                            key={index}
                                            className={cx(
                                                "attendance-day-summary__overview-item",
                                                `attendance-day-summary__overview-item--${item.tone}`,
                                            )}
                                        >
                                            <div className="attendance-day-summary__overview-item-main">
                                                <div className="attendance-day-summary__overview-item-icon">
                                                    {item.icon}
                                                </div>
                                                <div className="attendance-day-summary__overview-item-copy">
                                                    <div className="attendance-day-summary__overview-item-label">
                                                        {item.label}
                                                    </div>
                                                    <div className="attendance-day-summary__overview-item-description">
                                                        {item.description || ""}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="attendance-day-summary__overview-item-value">
                                                {item.value}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </Col>
                        </Row>
                    </Card>

                    {/* Student Lists Section */}
                    <Card className="attendance-day-summary__students-card">
                        {/* Tab Navigation */}
                        <div className="attendance-day-summary__tabs">
                            {attendanceTabs.map((tab) => (
                                <Button
                                    key={tab.key}
                                    type={
                                        activeTab === tab.key
                                            ? "primary"
                                            : "text"
                                    }
                                    onClick={() => setActiveTab(tab.key)}
                                    className={cx(
                                        "attendance-day-summary__tab-btn",
                                        `attendance-day-summary__tab-btn--${tab.tone}`,
                                        activeTab === tab.key &&
                                            "attendance-day-summary__tab-btn--active",
                                    )}
                                >
                                    {tab.icon}
                                    <span>{tab.label}</span>
                                    <Badge
                                        count={tab.count}
                                        className={cx(
                                            "attendance-day-summary__tab-badge",
                                            `attendance-day-summary__tab-badge--${tab.tone}`,
                                        )}
                                    />
                                </Button>
                            ))}
                        </div>

                        {/* Tab Content */}
                        <div className="attendance-day-summary__tab-panel">
                            {isSearchActive && displayStudents.length === 0 ? (
                                <div className="attendance-day-summary__empty-state">
                                    <SearchOutlined className="attendance-day-summary__empty-icon attendance-day-summary__empty-icon--search" />
                                    <div className="attendance-day-summary__empty-title">
                                        No {activeTab} students found
                                    </div>
                                    <div className="attendance-day-summary__empty-copy">
                                        No {activeTab} students match your
                                        search for "{searchQuery}"
                                    </div>
                                    <Button
                                        onClick={clearSearch}
                                        className="attendance-day-summary__empty-action"
                                    >
                                        Clear Search
                                    </Button>
                                </div>
                            ) : displayStudents.length > 0 ? (
                                <Row gutter={[16, 16]}>
                                    {displayStudents.map((item, index) => {
                                        let student,
                                            att,
                                            hasNotes,
                                            name,
                                            statusConfig,
                                            time,
                                            isMarkedAbsent;

                                        if (activeTab === "present") {
                                            att = isSearchActive
                                                ? item.data
                                                : item;
                                            student = isSearchActive
                                                ? item.student
                                                : students?.find(
                                                      (s) =>
                                                          s.student.id ===
                                                          att.student_id,
                                                  );
                                            hasNotes =
                                                att.notes &&
                                                att.notes.trim() !== "";
                                            name = student
                                                ? `${student.student.lname}, ${student.student.fname}`
                                                : "Unknown Student";
                                            statusConfig = getStatusConfig(
                                                att.status,
                                            );
                                            time = dayjs(att.date_time).format(
                                                "h:mm A",
                                            );
                                        } else {
                                            const studentData = isSearchActive
                                                ? item.data
                                                : item;
                                            student = studentData.student;
                                            att = studentData.attendanceRecord;
                                            hasNotes = studentData.hasNotes;
                                            isMarkedAbsent =
                                                studentData.isMarkedAbsent;
                                            name = student
                                                ? `${student.lname}, ${student.fname}`
                                                : "Unknown Student";
                                            statusConfig =
                                                getStatusConfig("absent");
                                        }

                                        return (
                                            <Col xs={24} md={12} key={index}>
                                                <Card
                                                    className={cx(
                                                        "attendance-day-summary__student-card",
                                                        `attendance-day-summary__student-card--${activeTab === "present" ? att?.status?.toLowerCase() || "default" : "absent"}`,
                                                        hasNotes &&
                                                            "attendance-day-summary__student-card--with-notes",
                                                    )}
                                                >
                                                    <div className="attendance-day-summary__student-head">
                                                        <Avatar
                                                            size={40}
                                                            className={cx(
                                                                "attendance-day-summary__student-avatar",
                                                                `attendance-day-summary__student-avatar--${activeTab === "present" ? att?.status?.toLowerCase() || "default" : "absent"}`,
                                                            )}
                                                            icon={
                                                                statusConfig.icon
                                                            }
                                                        />
                                                        <div className="attendance-day-summary__student-meta">
                                                            <div className="attendance-day-summary__student-topline">
                                                                <span className="attendance-day-summary__student-name">
                                                                    {name}
                                                                </span>
                                                                <TypeChip
                                                                    color={
                                                                        statusConfig.color
                                                                    }
                                                                >
                                                                    {activeTab ===
                                                                        "absent" &&
                                                                    isMarkedAbsent
                                                                        ? "Marked Absent"
                                                                        : statusConfig.label}
                                                                </TypeChip>
                                                            </div>
                                                            {activeTab ===
                                                            "present" ? (
                                                                <div className="attendance-day-summary__student-subline">
                                                                    <span className="attendance-day-summary__student-subitem">
                                                                        <ClockCircleOutlined />
                                                                        {time}
                                                                    </span>
                                                                    {att.notes && (
                                                                        <span className="attendance-day-summary__student-subitem">
                                                                            <FileTextOutlined />
                                                                            Has
                                                                            notes
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <div className="attendance-day-summary__student-subline">
                                                                    {isMarkedAbsent ? (
                                                                        <span className="attendance-day-summary__student-subitem">
                                                                            <CloseCircleOutlined />
                                                                            Officially
                                                                            marked
                                                                            as
                                                                            absent
                                                                        </span>
                                                                    ) : (
                                                                        <span className="attendance-day-summary__student-subitem">
                                                                            <EyeInvisibleOutlined />
                                                                            No
                                                                            attendance
                                                                            record
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {hasNotes && att?.notes ? (
                                                        <div className="attendance-day-summary__notes-block">
                                                            <div className="attendance-day-summary__notes-row">
                                                                <FileTextOutlined className="attendance-day-summary__notes-icon" />
                                                                <div className="attendance-day-summary__notes-copy">
                                                                    <div className="attendance-day-summary__notes-label">
                                                                        {activeTab ===
                                                                        "present"
                                                                            ? "Attendance Notes:"
                                                                            : "Absence Notes:"}
                                                                    </div>
                                                                    <div className="attendance-day-summary__notes-text">
                                                                        {
                                                                            att.notes
                                                                        }
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <Button
                                                            type="dashed"
                                                            block
                                                            icon={
                                                                <FileTextOutlined />
                                                            }
                                                            onClick={() =>
                                                                handleOpenNotesModal(
                                                                    activeTab ===
                                                                        "present"
                                                                        ? student
                                                                        : {
                                                                              student,
                                                                          },
                                                                    att,
                                                                    activeTab ===
                                                                        "absent",
                                                                )
                                                            }
                                                            className="attendance-day-summary__notes-btn"
                                                        >
                                                            {activeTab ===
                                                            "present"
                                                                ? "Add Attendance Notes"
                                                                : "Add Absence Notes"}
                                                        </Button>
                                                    )}
                                                </Card>
                                            </Col>
                                        );
                                    })}
                                </Row>
                            ) : (
                                <div className="attendance-day-summary__empty-state">
                                    {activeTab === "present" ? (
                                        <>
                                            <CheckCircleOutlined className="attendance-day-summary__empty-icon attendance-day-summary__empty-icon--muted" />
                                            <div className="attendance-day-summary__empty-title">
                                                No Students Present Today
                                            </div>
                                            <div className="attendance-day-summary__empty-copy">
                                                No students have attended on
                                                this date
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircleOutlined className="attendance-day-summary__empty-icon attendance-day-summary__empty-icon--success" />
                                            <div className="attendance-day-summary__empty-title attendance-day-summary__empty-title--success">
                                                Perfect Attendance! 🎉
                                            </div>
                                            <div className="attendance-day-summary__empty-copy">
                                                All students are present and
                                                accounted for today
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    </Card>
                </div>
            </Drawer>

            {/* Notes Modal */}
            <Modal
                title={
                    <div className="attendance-day-summary__modal-title">
                        <FileTextOutlined className="attendance-day-summary__modal-title-icon" />
                        <span>
                            {notesModal.isAbsent
                                ? "Absence Notes"
                                : "Attendance Notes"}
                        </span>
                    </div>
                }
                visible={notesModal.visible}
                onCancel={handleCloseNotesModal}
                onOk={handleSaveNotes}
                okText="Save Notes"
                cancelText="Cancel"
                width={500}
                centered
            >
                <div className="attendance-day-summary__modal-field">
                    <div className="attendance-day-summary__modal-label">
                        Student:
                    </div>
                    <div className="attendance-day-summary__modal-student">
                        {notesModal.studentInfo
                            ? `${notesModal.studentInfo.lname}, ${notesModal.studentInfo.fname}`
                            : "Unknown Student"}
                    </div>
                </div>
                <div className="attendance-day-summary__modal-field attendance-day-summary__modal-field--compact">
                    <div className="attendance-day-summary__modal-label">
                        Notes:
                    </div>
                    <Input.TextArea
                        value={notesModal.notes}
                        onChange={(e) =>
                            setNotesModal((prev) => ({
                                ...prev,
                                notes: e.target.value,
                            }))
                        }
                        placeholder={
                            notesModal.isAbsent
                                ? "Enter notes about this student's absence..."
                                : "Enter notes about this student's attendance..."
                        }
                        rows={5}
                        maxLength={500}
                        showCount
                        className="attendance-day-summary__modal-textarea"
                    />
                </div>
                <div className="attendance-day-summary__modal-hint">
                    <InfoCircleOutlined className="attendance-day-summary__modal-hint-icon" />
                    Notes will be visible to instructors and administrators.
                </div>
            </Modal>
        </>
    );
};

const useAttendanceTableColumns = ({
    attendanceDates,
    filteredAttendances,
    handleViewDetails,
    isXsScreen,
    getColumnSearchProps,
    onShowDaySummary,
}) => {
    return useMemo(() => {
        const dateColumns = (attendanceDates || []).map((date) => {
            // Calculate attendance stats for this date
            const dayAttendance =
                filteredAttendances?.filter(
                    (att) =>
                        dayjs(att?.date_time).isValid() &&
                        dayjs(att?.date_time).format("YYYY-MM-DD") ===
                            dayjs(date).format("YYYY-MM-DD"),
                ) || [];

            const presentCount = dayAttendance.length;
            const lateCount = dayAttendance.filter(
                (att) => att.status === "late",
            ).length;

            const headTone =
                presentCount > 0
                    ? lateCount > 0
                        ? "is-late"
                        : "is-present"
                    : "is-empty";

            return {
                title: (
                    <Tooltip
                        title={
                            dayjs(date).isValid()
                                ? `View ${dayjs(date).format(" MMM D, YYYY")}`
                                : "View daily summary"
                        }
                    >
                        <div
                            className="att-day-head"
                            onClick={() => onShowDaySummary(date)}
                        >
                            <span className="att-day-head__date">
                                {dayjs(date).isValid()
                                    ? dayjs(date).format("MMM D")
                                    : "Invalid Date"}
                            </span>
                            <span
                                className={cx("att-day-head__badge", headTone)}
                            >
                                <BarChartOutlined />
                            </span>
                            <span className="att-day-head__count">
                                {presentCount > 0
                                    ? `${presentCount} present${
                                          lateCount > 0
                                              ? ` · ${lateCount} late`
                                              : ""
                                      }`
                                    : "No attendance"}
                            </span>
                        </div>
                    </Tooltip>
                ),
                key: date,
                align: "center",
                width: isXsScreen ? 80 : 100,
                render: (_, record) => {
                    const studentId = record?.student?.id;
                    if (!studentId) return null;

                    const attendanceRecord = filteredAttendances?.find(
                        (att) =>
                            att?.student_id === studentId &&
                            dayjs(att?.date_time).isValid() &&
                            dayjs(date).isValid() &&
                            dayjs(att?.date_time).format("YYYY-MM-DD") ===
                                dayjs(date).format("YYYY-MM-DD"),
                    );

                    if (!attendanceRecord) {
                        return (
                            <Tooltip title="Absent — no attendance record">
                                <span className="att-x-pill">
                                    <CloseOutlined />
                                </span>
                            </Tooltip>
                        );
                    }

                    return (
                        <AttendancePopover
                            attendanceRecord={attendanceRecord}
                            onViewDetails={handleViewDetails}
                        />
                    );
                },
            };
        });

        return [
            {
                title: "No.",
                key: "index",
                width: 60,
                align: "center",
                render: (_, __, index) => (
                    <div className="numbering-label">{index + 1}.</div>
                ),
            },
            {
                title: "Name",
                key: "name",
                fixed: isXsScreen ? "left" : false,
                width: isXsScreen ? 150 : undefined,
                ...getColumnSearchProps("name"),
                ellipsis: true,
                fixed: true,
            },
            ...dateColumns,
            {
                title: "Summary",
                key: "summary",
                align: "center",
                fixed: isXsScreen ? "right" : false,
                width: isXsScreen ? 100 : 150,
                render: (_, record) => {
                    const studentId = record?.student?.id;
                    if (!studentId) return null;

                    const presentCount = filteredAttendances?.filter(
                        (att) => att?.student_id === studentId,
                    ).length;
                    const totalDays = (attendanceDates || []).length;
                    const attendanceRate =
                        totalDays > 0 ? (presentCount / totalDays) * 100 : 0;

                    const tone =
                        presentCount === totalDays && totalDays > 0
                            ? "green"
                            : presentCount > 0
                              ? "orange"
                              : "red";

                    return (
                        <div className="att-summary-cell">
                            <div className="att-summary-cell__top">
                                <TypeChip color={tone}>
                                    {presentCount}/{totalDays}
                                </TypeChip>
                                <span
                                    className={cx(
                                        "att-summary-cell__pct",
                                        `att-summary-cell__pct--${tone}`,
                                    )}
                                >
                                    {Math.round(attendanceRate)}%
                                </span>
                            </div>
                            <Progress
                                percent={Math.round(attendanceRate)}
                                size="small"
                                showInfo={false}
                                status={
                                    attendanceRate >= 80
                                        ? "success"
                                        : attendanceRate >= 60
                                          ? "normal"
                                          : "exception"
                                }
                                className="att-summary-cell__bar"
                            />
                        </div>
                    );
                },
            },
        ];
    }, [
        attendanceDates,
        filteredAttendances,
        handleViewDetails,
        isXsScreen,
        getColumnSearchProps,
        onShowDaySummary,
    ]);
};

const ManualAttendanceForm = ({
    visible,
    onCancel,
    onSave,
    students,
    loading,
    attendance,
}) => {
    const [form] = Form.useForm();
    const [attendanceRecords, setAttendanceRecords] = useState([]);
    const [searchText, setSearchText] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [tablePageSize, setTablePageSize] = useState(10); // Pagination state

    // Initialize form with current date when drawer opens
    useEffect(() => {
        if (visible) {
            form.setFieldsValue({
                date: dayjs(), // Always set to current date when opening
            });
            // Initialize records with current date
            initializeAttendanceRecords(dayjs());
        }
    }, [visible, form]);

    // Function to initialize attendance records for a specific date
    const initializeAttendanceRecords = (selectedDate) => {
        if (!students) return;

        const dateString = selectedDate.format("YYYY-MM-DD");

        const initialRecords = students.map((student) => {
            // Find existing attendance record for this student and date
            const existingAttendance = attendance?.find((att) => {
                return (
                    att.student_id === student.student.id &&
                    dayjs(att.date_time).format("YYYY-MM-DD") === dateString
                );
            });

            // Get notes from existing attendance record if it exists
            const existingNotes = existingAttendance
                ? existingAttendance.notes
                : "";

            return {
                studentId: student.student.id,
                name: `${student.student.lname}, ${student.student.fname} ${student.student.mname}`,
                time: existingAttendance
                    ? dayjs(existingAttendance.date_time)
                    : dayjs(),
                status: existingAttendance
                    ? existingAttendance.status || "present"
                    : "absent",
                checked: !!existingAttendance,
                notes: existingNotes, // Set notes from existing record
            };
        });

        setAttendanceRecords(initialRecords);
    };

    // Handle date change
    const handleDateChange = (date) => {
        if (date) {
            initializeAttendanceRecords(date);
        }
    };

    // Handle notes change for a specific student
    const handleNotesChange = (studentId, notes) => {
        setAttendanceRecords((prev) =>
            prev.map((record) =>
                record.studentId === studentId ? { ...record, notes } : record,
            ),
        );
    };

    // Rest of your component remains the same...
    const filteredRecords = useMemo(() => {
        return attendanceRecords.filter((record) => {
            const matchesSearch =
                searchText === "" ||
                record.name.toLowerCase().includes(searchText.toLowerCase());

            let matchesStatus = true;
            if (statusFilter !== "all") {
                matchesStatus =
                    statusFilter === "checked"
                        ? record.checked
                        : !record.checked;
            }

            return matchesSearch && matchesStatus;
        });
    }, [attendanceRecords, searchText, statusFilter]);

    const handleCheckAll = (checked) => {
        setAttendanceRecords((prev) =>
            prev.map((record) => ({
                ...record,
                checked,
                status: checked ? "present" : "absent",
            })),
        );
    };

    const handleCheckboxChange = (studentId, checked) => {
        setAttendanceRecords((prev) =>
            prev.map((record) =>
                record.studentId === studentId
                    ? {
                          ...record,
                          checked,
                          status: checked ? "present" : "absent",
                      }
                    : record,
            ),
        );
    };

    const handleTimeChange = (studentId, time) => {
        setAttendanceRecords((prev) =>
            prev.map((record) =>
                record.studentId === studentId ? { ...record, time } : record,
            ),
        );
    };

    const handleStatusChange = (studentId, status) => {
        setAttendanceRecords((prev) =>
            prev.map((record) =>
                record.studentId === studentId ? { ...record, status } : record,
            ),
        );
    };

    const resetFormState = () => {
        form.resetFields();
        setAttendanceRecords([]);
        setSearchText("");
        setStatusFilter("all");
        setTablePageSize(10);
    };

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            const presentRecords = attendanceRecords
                .filter((record) => record.checked)
                .map((record) => ({
                    studentId: record.studentId,
                    time: record.time.format("HH:mm:ss"),
                    status: record.status,
                    date: values.date.format("YYYY-MM-DD"),
                    notes: record.notes, // Include individual student notes
                }));

            if (presentRecords.length === 0) {
                message.warning("No students marked as present");
                return;
            }

            const saved = await onSave({
                date: values.date.format("YYYY-MM-DD"),
                records: presentRecords,
            });
            if (saved) {
                resetFormState();
            }
        } catch (error) {
            console.error("Validation failed:", error);
        }
    };

    const presentCount = attendanceRecords.filter((r) => r.checked).length;
    const absentCount = attendanceRecords.length - presentCount;
    const visibleRate = attendanceRecords.length
        ? Math.round((filteredRecords.length / attendanceRecords.length) * 100)
        : 0;

    return (
        <Drawer
            className="manual-attendance-drawer manual-attendance-drawer-root"
            title={
                <div className="manual-attendance-drawer__title">
                    <UserAddOutlined className="manual-attendance-drawer__title-icon" />
                    <span>Add Attendance</span>
                </div>
            }
            visible={visible}
            onClose={onCancel}
            width="100%"
            footer={
                <div className="manual-attendance-drawer__footer">
                    <div className="manual-attendance-drawer__footer-copy">
                        {presentCount} of {attendanceRecords.length} students
                        marked present
                    </div>
                    <div className="manual-attendance-drawer__footer-actions">
                        <Button onClick={onCancel}>Cancel</Button>
                        <Button
                            type="primary"
                            onClick={handleSubmit}
                            loading={loading}
                        >
                            Save Attendance
                        </Button>
                    </div>
                </div>
            }
        >
            {/* Header Section */}
            <div className="manual-attendance-drawer__hero">
                <div className="manual-attendance-drawer__hero-inner">
                    <div>
                        <div className="manual-attendance-drawer__hero-title">
                            Attendance Entry
                        </div>
                        <div className="manual-attendance-drawer__hero-copy">
                            Mark attendance for selected students
                        </div>
                    </div>
                    <div className="manual-attendance-drawer__hero-date">
                        {dayjs().format("dddd, MMMM D, YYYY")}
                    </div>
                </div>
            </div>

            <Form
                form={form}
                layout="vertical"
                className="manual-attendance-drawer__form"
            >
                <div className="manual-attendance-drawer__form-row">
                    <Form.Item
                        name="date"
                        label={
                            <span className="manual-attendance-drawer__field-label">
                                <CalendarOutlined className="manual-attendance-drawer__field-label-icon" />
                                Select Date
                            </span>
                        }
                        rules={[
                            { required: true, message: "Please select date" },
                        ]}
                        initialValue={dayjs()}
                        className="manual-attendance-drawer__date-field"
                    >
                        <DatePicker
                            className="manual-attendance-drawer__date-picker"
                            suffixIcon={<CalendarOutlined />}
                            format="MMM DD, YYYY"
                            onChange={handleDateChange}
                        />
                    </Form.Item>

                    <div className="manual-attendance-drawer__form-spacer"></div>

                    <div className="manual-attendance-drawer__quick-stats">
                        <div className="manual-attendance-drawer__quick-stat">
                            <div className="manual-attendance-drawer__quick-stat-label">
                                Total Students
                            </div>
                            <div className="manual-attendance-drawer__quick-stat-value">
                                {attendanceRecords.length}
                            </div>
                        </div>
                        <div className="manual-attendance-drawer__quick-stat manual-attendance-drawer__quick-stat--present">
                            <div className="manual-attendance-drawer__quick-stat-label">
                                Present
                            </div>
                            <div className="manual-attendance-drawer__quick-stat-value">
                                {presentCount}
                            </div>
                        </div>
                        <div className="manual-attendance-drawer__quick-stat manual-attendance-drawer__quick-stat--absent">
                            <div className="manual-attendance-drawer__quick-stat-label">
                                Absent
                            </div>
                            <div className="manual-attendance-drawer__quick-stat-value">
                                {absentCount}
                            </div>
                        </div>
                    </div>
                </div>
            </Form>

            {/* Controls Section */}
            <div className="manual-attendance-drawer__controls">
                <div className="manual-attendance-drawer__controls-row">
                    <div className="manual-attendance-drawer__action-group">
                        <Button
                            type="primary"
                            size="middle"
                            onClick={() => handleCheckAll(true)}
                            icon={<CheckCircleOutlined />}
                            className="manual-attendance-drawer__bulk-btn manual-attendance-drawer__bulk-btn--present"
                        >
                            Mark All Present
                        </Button>
                        <Button
                            size="middle"
                            onClick={() => handleCheckAll(false)}
                            icon={<CloseCircleOutlined />}
                            className="manual-attendance-drawer__bulk-btn manual-attendance-drawer__bulk-btn--absent"
                        >
                            Mark All Absent
                        </Button>
                    </div>

                    <div className="manual-attendance-drawer__filter-group">
                        <Search
                            placeholder="Search students..."
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            className="manual-attendance-drawer__search"
                            allowClear
                            prefix={<SearchOutlined />}
                        />
                        <Select
                            value={statusFilter}
                            onChange={setStatusFilter}
                            className="manual-attendance-drawer__status-filter"
                            placeholder="Filter status"
                            suffixIcon={<FilterOutlined />}
                        >
                            <Option value="all">All Students</Option>
                            <Option value="checked">Present Only</Option>
                            <Option value="unchecked">Absent Only</Option>
                        </Select>
                    </div>
                </div>

                {/* Summary Bar */}
                <div className="manual-attendance-drawer__summary-bar">
                    <span className="manual-attendance-drawer__summary-copy">
                        <TeamOutlined className="manual-attendance-drawer__summary-icon" />
                        Showing {filteredRecords.length} of{" "}
                        {attendanceRecords.length} students
                    </span>
                    <span
                        className={`manual-attendance-drawer__summary-rate ${
                            filteredRecords.length === attendanceRecords.length
                                ? "manual-attendance-drawer__summary-rate--complete"
                                : "manual-attendance-drawer__summary-rate--partial"
                        }`}
                    >
                        <InfoCircleOutlined className="manual-attendance-drawer__summary-icon" />
                        {visibleRate}% of students visible
                    </span>
                </div>
            </div>

            <div className="manual-attendance-drawer__table-wrap">
                <Table
                    dataSource={filteredRecords}
                    rowKey="studentId"
                    // pagination={{
                    //     pageSize: tablePageSize,
                    //     showSizeChanger: true,
                    //     showQuickJumper: true,
                    //     showTotal: (total, range) =>
                    //         `${range[0]}-${range[1]} of ${total} students`,
                    //     pageSizeOptions: ['10', '20', '50', '100'],
                    //     onShowSizeChange: (current, size) => setTablePageSize(size),
                    // }}
                    pagination={false}
                    size="middle"
                    className="custom-table-attendance manual-attendance-drawer__table"
                    scroll={{
                        x: "max-content", // Horizontal scroll for small screens
                    }}
                    rowClassName={(record) =>
                        record.checked
                            ? "attendance-row-present"
                            : "attendance-row-absent"
                    }
                    columns={[
                        {
                            title: "#",
                            key: "number",
                            align: "center",
                            width: 60,
                            fixed: "left",
                            render: (_, __, index) => (
                                <div className="numbering-label">
                                    {index + 1}.
                                </div>
                            ),
                        },
                        {
                            title: "Status",
                            dataIndex: "checked",
                            key: "select",
                            width: 80,
                            align: "center",
                            fixed: "left",
                            render: (checked, record) => (
                                <Checkbox
                                    checked={checked}
                                    onChange={(e) =>
                                        handleCheckboxChange(
                                            record.studentId,
                                            e.target.checked,
                                        )
                                    }
                                    style={{
                                        transform: "scale(1.2)",
                                    }}
                                />
                            ),
                        },
                        {
                            title: "Student Name",
                            dataIndex: "name",
                            key: "name",
                            width: 200,
                            fixed: "left",
                            render: (name, record) => (
                                <div className="manual-attendance-drawer__student-cell">
                                    <Avatar
                                        size="small"
                                        className={`manual-attendance-drawer__student-avatar ${
                                            record.checked
                                                ? "manual-attendance-drawer__student-avatar--present"
                                                : "manual-attendance-drawer__student-avatar--absent"
                                        }`}
                                        icon={
                                            record.checked ? (
                                                <CheckOutlined />
                                            ) : (
                                                <CloseOutlined />
                                            )
                                        }
                                    />
                                    <span className="manual-attendance-drawer__student-name">
                                        {searchText ? (
                                            <Highlighter
                                                highlightStyle={{
                                                    backgroundColor: "#ffc069",
                                                    padding: 0,
                                                    borderRadius: "2px",
                                                }}
                                                searchWords={[searchText]}
                                                autoEscape
                                                textToHighlight={name || ""}
                                            />
                                        ) : (
                                            name
                                        )}
                                    </span>
                                </div>
                            ),
                        },
                        {
                            title: "Arrival Time",
                            dataIndex: "time",
                            key: "time",
                            width: 140,
                            render: (time, record) => (
                                <TimePicker
                                    value={time}
                                    onChange={(time) =>
                                        handleTimeChange(record.studentId, time)
                                    }
                                    format="HH:mm"
                                    style={{ width: "100%" }}
                                    disabled={!record.checked}
                                    placeholder="Select time"
                                    suffixIcon={<ClockCircleOutlined />}
                                />
                            ),
                        },
                        {
                            title: "Attendance Type",
                            dataIndex: "status",
                            key: "status",
                            width: 150,
                            render: (status, record) => (
                                <Select
                                    value={status}
                                    onChange={(status) =>
                                        handleStatusChange(
                                            record.studentId,
                                            status,
                                        )
                                    }
                                    style={{ width: "100%" }}
                                    disabled={!record.checked}
                                    suffixIcon={<DownOutlined />}
                                >
                                    <Option value="present">
                                        <div
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 8,
                                            }}
                                        >
                                            <CheckCircleOutlined
                                                style={{ color: "#52c41a" }}
                                            />
                                            Present
                                        </div>
                                    </Option>
                                    <Option value="late">
                                        <div
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 8,
                                            }}
                                        >
                                            <ClockCircleOutlined
                                                style={{ color: "#faad14" }}
                                            />
                                            Late Arrival
                                        </div>
                                    </Option>
                                    <Option value="absent">
                                        <div
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 8,
                                            }}
                                        >
                                            <CheckCircleOutlined
                                                style={{ color: "#ff4d4f" }}
                                            />
                                            Absent
                                        </div>
                                    </Option>
                                </Select>
                            ),
                        },
                        {
                            title: "Notes",
                            dataIndex: "notes",
                            key: "notes",
                            width: 250,
                            render: (notes, record) => (
                                <Input.TextArea
                                    value={notes}
                                    onChange={(e) =>
                                        handleNotesChange(
                                            record.studentId,
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Add notes..."
                                    rows={2}
                                    maxLength={200}
                                    showCount
                                    autoSize={{ minRows: 2, maxRows: 4 }}
                                    className="manual-attendance-drawer__notes"
                                    disabled={!record.checked}
                                />
                            ),
                        },
                        {
                            title: "Actions",
                            key: "actions",
                            width: 120,
                            align: "center",
                            fixed: "right",
                            render: (_, record) => (
                                <Button
                                    type="link"
                                    size="small"
                                    onClick={() => {
                                        handleCheckboxChange(
                                            record.studentId,
                                            !record.checked,
                                        );
                                    }}
                                    className={`manual-attendance-drawer__row-toggle ${
                                        record.checked
                                            ? "manual-attendance-drawer__row-toggle--absent"
                                            : "manual-attendance-drawer__row-toggle--present"
                                    }`}
                                >
                                    {record.checked
                                        ? "Mark Absent"
                                        : "Mark Present"}
                                </Button>
                            ),
                        },
                    ]}
                />
            </div>
        </Drawer>
    );
};

const AttendanceTab = () => {
    const isXsScreen = false;
    const { id } = useParams();
    const {
        data: attendance = {},
        isFetching,
        error,
    } = useClassroomAttendance(id, {
        enabled: !!id,
    });
    const { manualAttendance } = useClassroomStore();
    const queryClient = useQueryClient();
    const [searchText, setSearchText] = useState("");
    const [searchedColumn, setSearchedColumn] = useState("");
    const [imageData, setImageData] = useState("");
    const [filters, setFilters] = useState({});
    const [termFilter, setTermFilter] = useState("all");
    const [showManualForm, setShowManualForm] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [daySummaryModal, setDaySummaryModal] = useState({
        visible: false,
        date: null,
    });
    const [globalSearch, setGlobalSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [showExcuses, setShowExcuses] = useState(false);
    const { data: excusesMeta } = useAttendanceExcuses(id, "pending", {
        enabled: !!id,
    });
    const pendingExcuses = excusesMeta?.pending_count ?? 0;

    const handleSearch = useCallback(
        (selectedKeys, confirm, dataIndex) => {
            confirm?.();
            setSearchText(selectedKeys?.[0] || "");
            setSearchedColumn(dataIndex || "");
            setFilters({ ...filters, [dataIndex]: selectedKeys?.[0] });
        },
        [filters],
    );

    const handleReset = useCallback(
        (clearFilters, dataIndex) => {
            clearFilters?.();
            setSearchText("");
            setSearchedColumn("");
            const newFilters = { ...filters };
            delete newFilters[dataIndex];
            setFilters(newFilters);
        },
        [filters],
    );

    const getColumnSearchProps = useCallback(
        (dataIndex) => ({
            filterDropdown: ({
                setSelectedKeys,
                selectedKeys,
                confirm,
                clearFilters,
            }) => (
                <div style={{ padding: 8 }}>
                    <Input
                        placeholder={`Search ${dataIndex}`}
                        value={selectedKeys?.[0] || ""}
                        onChange={(e) => {
                            setSelectedKeys(
                                e.target.value ? [e.target.value] : [],
                            );
                            if (!e.target.value) {
                                handleReset(clearFilters, dataIndex);
                            }
                        }}
                        onPressEnter={() =>
                            handleSearch(selectedKeys, confirm, dataIndex)
                        }
                        style={{ marginBottom: 8, display: "block" }}
                    />
                    <Space>
                        <Button
                            type="primary"
                            onClick={() =>
                                handleSearch(selectedKeys, confirm, dataIndex)
                            }
                            icon={<SearchOutlined />}
                            size="small"
                            style={{ width: 90 }}
                        >
                            Search
                        </Button>
                        <Button
                            onClick={() => handleReset(clearFilters, dataIndex)}
                            size="small"
                            style={{ width: 90 }}
                        >
                            Reset
                        </Button>
                    </Space>
                </div>
            ),
            filterIcon: (filtered) => (
                <SearchOutlined
                    style={{ color: filtered ? "#1890ff" : undefined }}
                />
            ),
            onFilter: (value, record) => {
                const student = record?.student || {};
                const fullName = `${student.lname || ""}, ${
                    student.fname || ""
                } ${student.mname || ""}`.toLowerCase();
                return fullName.includes((value || "").toLowerCase());
            },
            render: (text, record) => {
                const student = record?.student || {};
                const fullName = `${student.lname || ""}, ${
                    student.fname || ""
                } ${student.mname || ""}`;

                return searchedColumn === "name" && searchText ? (
                    <Highlighter
                        highlightStyle={{
                            backgroundColor: "#ffc069",
                            padding: 0,
                        }}
                        searchWords={[searchText]}
                        autoEscape
                        textToHighlight={fullName || ""}
                    />
                ) : (
                    fullName || "N/A"
                );
            },
            filteredValue: filters[dataIndex] ? [filters[dataIndex]] : [],
        }),
        [handleReset, handleSearch, filters, searchText, searchedColumn],
    );

    const handleViewDetails = useCallback((details) => {
        if (!details) return;
        setImageData({
            url: details?.attendance_image
                ? `${ATTENDANCE_IMAGE}${details.attendance_image}`
                : null,
            time: details?.date_time
                ? dayjs(details.date_time).format("h:mm A")
                : null,
        });
    }, []);

    const handleShowDaySummary = useCallback((date) => {
        setDaySummaryModal({
            visible: true,
            date: date,
        });
    }, []);

    const handleCloseDaySummary = useCallback(() => {
        setDaySummaryModal({
            visible: false,
            date: null,
        });
    }, []);

    const attendances = Array.isArray(attendance?.attendances)
        ? attendance?.attendances
        : [];

    const filteredAttendances = useMemo(() => {
        return attendances?.filter((att) => {
            if (!att) return false;
            if (termFilter === "all") return true;
            return (
                att?.term?.toString().toLowerCase() ===
                termFilter?.toString().toLowerCase()
            );
        });
    }, [attendances, termFilter]);

    // Filter students based on global search and status filter
    const filteredStudents = useMemo(() => {
        if (!attendance?.students) return [];

        return attendance.students.filter((studentRecord) => {
            const student = studentRecord.student;
            const fullName = `${student.lname || ""}, ${student.fname || ""} ${
                student.mname || ""
            }`.toLowerCase();

            // Global search filter
            const matchesSearch =
                globalSearch === "" ||
                fullName.includes(globalSearch.toLowerCase());

            // Status filter
            let matchesStatus = true;
            if (statusFilter !== "all") {
                const studentAttendances = filteredAttendances.filter(
                    (att) => att.student_id === student.id,
                );
                const presentCount = studentAttendances.length;
                const totalDays = (attendance?.attendance_dates || []).length;

                switch (statusFilter) {
                    case "present":
                        matchesStatus = presentCount > 0;
                        break;
                    case "absent":
                        matchesStatus = presentCount === 0;
                        break;
                    case "good":
                        matchesStatus = presentCount === totalDays;
                        break;
                    case "poor":
                        matchesStatus = presentCount < totalDays * 0.5;
                        break;
                    default:
                        matchesStatus = true;
                }
            }

            return matchesSearch && matchesStatus;
        });
    }, [
        attendance?.students,
        attendance?.attendance_dates,
        globalSearch,
        statusFilter,
        filteredAttendances,
    ]);

    const attendanceOverview = useMemo(() => {
        const students = Array.isArray(attendance?.students)
            ? attendance.students
            : [];
        const totalStudents = students.length;
        const totalSessions = Array.isArray(attendance?.attendance_dates)
            ? attendance.attendance_dates.length
            : 0;
        const latestSession = totalSessions
            ? attendance.attendance_dates[totalSessions - 1]
            : null;

        const studentSummaries = students.map((studentRecord) => {
            const studentId = studentRecord?.student?.id;
            const studentAttendances = filteredAttendances.filter(
                (att) => att?.student_id === studentId,
            );

            return {
                totalLogs: studentAttendances.length,
                allPresent:
                    totalSessions > 0 &&
                    studentAttendances.length === totalSessions,
                atRisk:
                    totalSessions > 0 &&
                    studentAttendances.length / totalSessions < 0.5,
            };
        });

        const activeStudents = studentSummaries.filter(
            (summary) => summary.totalLogs > 0,
        ).length;
        const perfectAttendance = studentSummaries.filter(
            (summary) => summary.allPresent,
        ).length;
        const atRiskCount = studentSummaries.filter(
            (summary) => summary.atRisk,
        ).length;

        return {
            totalStudents,
            totalSessions,
            activeStudents,
            perfectAttendance,
            atRiskCount,
            latestSessionLabel:
                latestSession && dayjs(latestSession).isValid()
                    ? dayjs(latestSession).format("MMMM D, YYYY")
                    : "No session recorded yet",
        };
    }, [
        attendance?.attendance_dates,
        attendance?.students,
        filteredAttendances,
    ]);

    const columns = useAttendanceTableColumns({
        attendanceDates: attendance?.attendance_dates,
        filteredAttendances,
        handleViewDetails,
        isXsScreen,
        getColumnSearchProps,
        onShowDaySummary: handleShowDaySummary,
    });

    if (error) {
        return (
            <Empty
                description={
                    <Typography.Text type="danger">
                        Failed to load attendance data
                    </Typography.Text>
                }
            />
        );
    }

    if (isFetching) {
        return (
            <div style={{ textAlign: "center", padding: "20px" }}>
                <Spin size="large" />
            </div>
        );
    }

    const tableScroll = {
        x: "max-content",
        y: 500,
        scrollToFirstRowOnChange: true,
    };

    const handleAddManualAttendance = () => {
        setShowManualForm(true);
    };

    const handleSaveManualAttendance = async (attendanceData) => {
        setIsSubmitting(true);
        attendanceData.class_id = id;
        try {
            const response = await manualAttendance(attendanceData);
            if (response?.status === 200) {
                queryClient.invalidateQueries("classroom-aattendance-list-all");
                queryClient.invalidateQueries("classwork-gradesheet-data", { refetchInactive: true });
                message.success("Attendance recorded successfully");
                setShowManualForm(false);
                return true;
            }
        } catch (error) {
            message.error("Failed to record attendance");
            console.error("Error saving manual attendance:", error);
            return false;
        } finally {
            setIsSubmitting(false);
        }
    };

    const faceAttendance = () => {
        setIsModalOpen(true);
    };

    return (
        <>
            {!attendance ||
            !Array.isArray(attendance?.attendance_dates) ||
            attendance?.attendance_dates?.length === 0 ||
            !Array.isArray(attendance?.students) ||
            attendance?.students?.length === 0 ? (
                <div className="attendance-tab attendance-tab--empty">
                    <Card
                        className="attendance-tab__empty-card glass-panel"
                        bordered={false}
                    >
                        <div className="attendance-tab__empty-icon">
                            <CalendarOutlined />
                        </div>
                        <Typography.Text className="attendance-tab__eyebrow">
                            Attendance Workspace
                        </Typography.Text>
                        <Typography.Title
                            level={2}
                            className="attendance-tab__empty-title"
                        >
                            Build your first attendance record
                        </Typography.Title>
                        <Typography.Paragraph className="attendance-tab__empty-copy">
                            Start this page with a manual attendance entry to
                            unlock session tracking, daily summaries, and
                            student attendance insights for this classroom.
                        </Typography.Paragraph>
                        <Space>
                            <Button
                                type="primary"
                                size="large"
                                icon={<UserAddOutlined />}
                                onClick={() => handleAddManualAttendance()}
                            >
                                Create Manual Attendance
                            </Button>
                        </Space>
                    </Card>
                    <ManualAttendanceForm
                        visible={showManualForm}
                        onCancel={() => setShowManualForm(false)}
                        onSave={handleSaveManualAttendance}
                        students={attendance?.students || []}
                        loading={isSubmitting}
                        attendance={attendance?.attendances || []}
                    />
                </div>
            ) : (
                <div className="attendance-tab">
                    <div className="tab-header">
                        <div className="tab-header__content">
                            <Text className="tab-header__eyebrow">
                                Session Tracking
                            </Text>
                            <Paragraph className="tab-header__description">
                                Monitor student attendance, track daily
                                sessions, and maintain comprehensive attendance
                                records for performance insights.
                            </Paragraph>
                        </div>
                        <div className="tab-header__actions">
                            <Button
                                type="primary"
                                size="large"
                                icon={<UserAddOutlined />}
                                onClick={() => handleAddManualAttendance()}
                            >
                                Manual Attendance
                            </Button>
                        </div>
                    </div>

                    <div className="app-page-stats">
                        {[
                            {
                                label: "Enrolled Students",
                                value: attendanceOverview.totalStudents,
                                tone: "blue",
                                icon: <TeamOutlined />,
                            },
                            {
                                label: "Recorded Sessions",
                                value: attendanceOverview.totalSessions,
                                tone: "violet",
                                icon: <CalendarOutlined />,
                            },
                            {
                                label: "Students With Logs",
                                value: attendanceOverview.activeStudents,
                                tone: "green",
                                icon: <CheckCircleOutlined />,
                            },
                            {
                                label: "Perfect Attendance",
                                value: attendanceOverview.perfectAttendance,
                                tone: "cyan",
                                icon: <TrophyOutlined />,
                            },
                            {
                                label: "Needs Attention",
                                value: attendanceOverview.atRiskCount,
                                tone: "red",
                                icon: <ExclamationCircleOutlined />,
                            },
                        ].map((item) => (
                            <div
                                key={item.label}
                                className={`app-page-stat app-page-stat--${item.tone}`}
                            >
                                {item.icon}
                                <div>
                                    <strong>{item.value}</strong>
                                    <span>{item.label}</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <Card
                        className="panel-card attendance-management-card"
                        bordered={false}
                    >

                        <div className="attendance-management-card__filters">
                            <div className="attendance-management-card__filter-group">
                                <Segmented
                                    value={termFilter}
                                    onChange={(val) => setTermFilter(val)}
                                    options={[
                                        { label: "All Quarters", value: "all" },
                                        ...QUARTERS.map((q) => ({
                                            label: q.short,
                                            value: q.key,
                                        })),
                                    ]}
                                    className="attendance-tab__term-filter"
                                />
                            </div>

                            <div className="attendance-management-card__filter-group attendance-management-card__filter-group--search">
                                <Input
                                    allowClear
                                    size="large"
                                    value={globalSearch}
                                    prefix={<SearchOutlined />}
                                    placeholder="Search by student name..."
                                    onChange={(e) =>
                                        setGlobalSearch(e.target.value)
                                    }
                                    className="attendance-tab__search attendance-management-card__search"
                                />
                            </div>
                        </div>

                        <ManualAttendanceForm
                            visible={showManualForm}
                            onCancel={() => setShowManualForm(false)}
                            onSave={handleSaveManualAttendance}
                            students={attendance?.students || []}
                            loading={isSubmitting}
                            attendance={attendance?.attendances || []}
                        />

                        <DaySummaryModal
                            visible={daySummaryModal.visible}
                            onClose={handleCloseDaySummary}
                            date={daySummaryModal.date}
                            attendanceData={filteredAttendances}
                            students={attendance?.students}
                        />

                        <div className="attendance-management-card__table-wrapper">
                            <Table
                                columns={columns}
                                dataSource={filteredStudents}
                                className="attendance-tab__table"
                                rowKey={(record) =>
                                    record?.student?.id || Math.random()
                                }
                                bordered
                                pagination={false}
                                scroll={tableScroll}
                                size={isXsScreen ? "small" : "middle"}
                                onChange={(pagination, filters, sorter) => {
                                    if (
                                        !filters ||
                                        Object.keys(filters).length === 0
                                    ) {
                                        setSearchText("");
                                        setSearchedColumn("");
                                        setFilters({});
                                    }
                                }}
                                locale={{
                                    emptyText: (
                                        <Empty description="No students found. Try adjusting your filters." />
                                    ),
                                }}
                                sticky
                            />
                        </div>
                    </Card>
                </div>
            )}
            <AttendanceExcuses
                visible={showExcuses}
                onClose={() => setShowExcuses(false)}
                classSlug={id}
            />
        </>
    );
};

export default React.memo(AttendanceTab);
