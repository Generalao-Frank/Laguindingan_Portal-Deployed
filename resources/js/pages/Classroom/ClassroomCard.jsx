import React, { useState } from "react";
import {
    Avatar,
    Button,
    Tooltip,
    Typography,
} from "antd";
import {
    ArrowRightOutlined,
    BookOutlined,
    CheckCircleFilled,
    CheckCircleOutlined,
    ClockCircleOutlined,
    EnvironmentOutlined,
    FileTextOutlined,
    InboxOutlined,
    LockFilled,
    RocketOutlined,
    TeamOutlined,
    UserOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { PROFILE } from "~/utils/constant";
import { getStorage } from "~/utils/helper";
import "./ClassroomRow.scss";

const { Title, Text } = Typography;

/* Resolve faculty name/image from any of the supported raw shapes */
export const getFacultyInfo = (item) => {
    const faculty = item?.faculty || item?.teacher || item?.instructor || {};
    const user = faculty?.user || item?.user || {};
    const firstName = faculty?.fname || faculty?.first_name || "";
    const middleName = faculty?.mname ? `${faculty.mname.charAt(0)}.` : "";
    const lastName = faculty?.lname || faculty?.last_name || "";
    const name =
        [firstName, middleName, lastName].filter(Boolean).join(" ") ||
        faculty?.name ||
        user?.name ||
        getStorage("name") ||
        "Faculty";
    const image = user?.image ? `${PROFILE}${user.image}` : undefined;

    return { id: user?.id || faculty?.id, name, image, initial: name?.[0] || "F" };
};

/* `section` is an eager-loaded relation on the active list and a plain string
 * on the archive payload — always resolve it to a printable name. */
export const getSectionName = (item) => {
    const section = item?.section;
    if (!section) return item?.section_name || "";
    if (typeof section === "string") return section;
    return section?.name || section?.section_name || "";
};

/**
 * Normalize a raw classroom record (from either the active classroom list or
 * the archive payload) into the single shape ClassroomCard renders.
 */
export const normalizeClassroom = (item, index = 0, opts = {}) => {
    const { archive = false } = opts;

    const assignments = Number(item?.classworks_count) || 0;
    const completed = Number(item?.published_classworks_count) || 0;
    const topicsCount = Number(item?.topics_count) || 0;
    const stats = { assignments, completed, topics: topicsCount };

    const studentCount =
        Number(item?.students_count) ||
        (Array.isArray(item?.students) ? item.students.length : 0);
    const maxStudents = Number(item?.max_students) || 0;
    const completionRate =
        assignments > 0 ? Math.round((completed / assignments) * 100) : 0;
    const isFull = maxStudents > 0 && studentCount >= maxStudents;

    const formattedSchedule =
        item?.time_in && item?.time_out
            ? `${item.day || "TBA"} • ${dayjs(item.time_in, "HH:mm:ss").format("h:mm A")} - ${dayjs(item.time_out, "HH:mm:ss").format("h:mm A")}`
            : `${item.day || "TBA"} • Schedule pending`;

    const status = archive
        ? { label: "Archived", tone: "archived" }
        : item?.is_locked
            ? { label: "Locked", tone: "locked" }
            : isFull
                ? { label: "Full", tone: "full" }
                : { label: "Active", tone: "active" };

    // `subject` is an object on the active list, a plain string on the archive.
    const subjectName =
        item?.subject?.subject_name ||
        (typeof item?.subject === "string" ? item.subject : null) ||
        item?.subjectName ||
        "Untitled Subject";
    const subjectCode =
        item?.subject?.subject_code ||
        item?.course_code ||
        item?.subjectCode ||
        "NO-CODE";

    const archiveTerm = [item?.year, item?.quarter].filter(Boolean).join(" • ");

    return {
        ...item,
        key: item?.id ?? index,
        stats,
        studentCount,
        maxStudents,
        completionRate,
        subjectName,
        subjectCode,
        title: item?.class_name || subjectName || "Class Section",
        sectionLabel: getSectionName(item) || "N/A",
        roomLabel: item?.room || item?.section?.room || "TBA",
        scheduleLabel: archive ? archiveTerm || formattedSchedule : formattedSchedule,
        status,
    };
};

const renderStatusPill = (status = {}) => {
    const iconMap = {
        active: <RocketOutlined />,
        full: <TeamOutlined />,
        locked: <LockFilled />,
        archived: <InboxOutlined />,
    };
    return (
        <span className={`classroom-card-status-pill classroom-card-status-pill--${status.tone}`}>
            {iconMap[status.tone] || <CheckCircleFilled />}
            {status.label}
        </span>
    );
};

/**
 * Shared classroom card used by both the active Classroom board and the
 * Archive board. Pass a `normalizeClassroom`-shaped `item`.
 */
export const ClassroomCard = ({
    item,
    onOpen,
    showStats = true,
    openLabel = "Open",
}) => {
    const [imgFailed, setImgFailed] = useState(false);
    const faculty = getFacultyInfo(item);
    const showFacultyImg = faculty.image && !imgFailed;

    return (
        <div
            className="classroom-row"
            onClick={() => onOpen?.(item.slug)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onOpen?.(item.slug);
                }
            }}
        >
            <span className="classroom-row__icon" aria-hidden="true">
                <BookOutlined />
            </span>

            <div className="classroom-row__main">
                <div className="classroom-row__titles">
                    <Title level={4} className="classroom-row__title">
                        {item.subjectName}
                    </Title>
                    <span className="classroom-row__code">
                        {item.subjectCode}
                    </span>
                    {renderStatusPill(item.status)}
                </div>

                <Text className="classroom-row__subtitle">
                    {item.class_name || "Class Section"} • Sec{" "}
                    {item.sectionLabel}
                </Text>

                <div className="classroom-row__meta">
                    <span>
                        <ClockCircleOutlined />
                        {item.scheduleLabel}
                    </span>
                    <span>
                        <EnvironmentOutlined />
                        Rm {item.roomLabel}
                    </span>
                    <Tooltip title={faculty.name}>
                        <span className="classroom-row__faculty">
                            <Avatar
                                size={22}
                                src={showFacultyImg ? faculty.image : undefined}
                                icon={!showFacultyImg && <UserOutlined />}
                                onError={() => setImgFailed(true)}
                            />
                            {faculty.name}
                        </span>
                    </Tooltip>
                </div>
            </div>

            {showStats && (
                <div className="classroom-row__stats">
                    <div className="classroom-row__stat">
                        <TeamOutlined />
                        <strong>{item.studentCount}</strong>
                        <span>Learners</span>
                    </div>
                    <div className="classroom-row__stat">
                        <FileTextOutlined />
                        <strong>{item.stats.assignments}</strong>
                        <span>Activities</span>
                    </div>
                    <div className="classroom-row__stat">
                        <CheckCircleOutlined />
                        <strong>{item.completionRate}%</strong>
                        <span>Published</span>
                    </div>
                </div>
            )}

            <Button
                type="primary"
                className="classroom-row__open"
                icon={<ArrowRightOutlined />}
                onClick={(e) => {
                    e.stopPropagation();
                    onOpen?.(item.slug);
                }}
            >
                {openLabel}
            </Button>
        </div>
    );
};


export default ClassroomCard;
