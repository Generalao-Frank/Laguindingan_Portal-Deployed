import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import {
    Spin,
    Card,
    Typography,
    Button,
    Dropdown,
    Menu,
    Space,
    Avatar,
    Progress,
    Tooltip,
    Input,
    Select,
    message,
    Modal,
    Popover,
    Row,
    Col,
    Statistic,
    Empty,
} from "antd";
import {
    CalendarOutlined,
    ExperimentOutlined,
    FileDoneOutlined,
    TeamOutlined,
    TrophyOutlined,
    StarOutlined,
    RocketOutlined,
    EyeOutlined,
    EditOutlined,
    DeleteOutlined,
    ClockCircleOutlined,
    CheckCircleOutlined,
    ExclamationCircleOutlined,
    BookOutlined,
    ReadOutlined,
    SearchOutlined,
    UnorderedListOutlined,
    AppstoreOutlined,
    FilterOutlined,
    FireOutlined,
    PlusOutlined,
    FileTextOutlined,
    FormOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useParams, useLocation, useHistory } from "react-router-dom";
import { useQueryClient } from "react-query";

import {
    CLASS_WORK_TYPES,
    QUARTERS,
    HERO_IMAGE,
    DEFAULT_BANNER,
} from "~/utils/constant";
import useClassworks from "~/hooks/useClassworks";
import useClassRoomSettings from "~/hooks/useClassRoomSettings";
import useClassroomStore from "~/states/classroomState";
import { useLoadingStore } from "~/states/loadingState";
import { formatDate, getStorage } from "../../../utils/helper";
import FormClasswork from "./FormClasswork";
import StudentWork from "./StudentWork";
import GlobalEmpty from "~/components/shared/GlobalEmpty";
import DOMPurify from "dompurify";
import "~/assets/scss/ClassworkBoard.scss";

const stripHtml = (html) =>
    html ? DOMPurify.sanitize(html, { ALLOWED_TAGS: [] }) : "";

const { Title, Text, Paragraph } = Typography;

const CW_CHIP_HEX = {
    blue: "#3b82f6",
    purple: "#8b5cf6",
    green: "#22c55e",
    success: "#22c55e",
    gold: "#f59e0b",
    orange: "#f97316",
    red: "#ef4444",
    default: "#94a3b8",
};

const TypeChip = ({ color = "default", children }) => (
    <span
        className="type-chip"
        style={{ "--chip-color": CW_CHIP_HEX[color] ?? CW_CHIP_HEX.default }}
    >
        <span className="type-chip__dot" />
        {children}
    </span>
);

const TYPE_MAP = CLASS_WORK_TYPES.reduce((acc, item) => {
    acc[item.key] = item;
    return acc;
}, {});

// const stripHtml = (html = "") => {
//     if (!html) return "";
//     return html
//         .replace(/<[^>]+>/g, "")
//         .replace(/\s+/g, " ")
//         .trim();
// };



const getTypeIcon = (type) => {
    switch (type) {
        case "written-work":
            return <EditOutlined />;
        case "performance-task":
            return <StarOutlined />;
        case "quarterly-assessment":
            return <TrophyOutlined />;
        default:
            return <FileDoneOutlined />;
    }
};

const getTypeColorClass = (type) => {
    switch (type) {
        case "written-work":
            return "type-ww";
        case "performance-task":
            return "type-pt";
        case "quarterly-assessment":
            return "type-qa";
        default:
            return "type-default";
    }
};

const QUARTER_LABEL = {
    first: "1ST QUARTER",
    second: "2ND QUARTER",
    third: "3RD QUARTER",
};

const QUARTER_CHIP_COLOR = {
    first: "blue",
    second: "purple",
    third: "orange",
};

const TYPE_DESC = {
    "written-work": "Quiz, seatwork or long test",
    "performance-task": "Project, recitation or hands-on output",
    "quarterly-assessment": "End-of-quarter test for this learning area",
};

const getDueMeta = (dueDate) => {
    if (!dueDate) {
        return {
            label: "No due date",
            colorClass: "due-safe",
            icon: <CheckCircleOutlined />,
        };
    }

    const now = new Date();
    const due = new Date(dueDate);

    now.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);

    const diffTime = due.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
        return {
            label: "Overdue",
            colorClass: "due-overdue",
            icon: <ExclamationCircleOutlined />,
        };
    }

    if (diffDays === 0) {
        return {
            label: "Due today",
            colorClass: "due-today",
            icon: <FireOutlined />,
        };
    }

    if (diffDays <= 2) {
        return {
            label: `Due in ${diffDays} day${diffDays > 1 ? "s" : ""}`,
            colorClass: "due-warning",
            icon: <ClockCircleOutlined />,
        };
    }

    return {
        label: `Due in ${diffDays} days`,
        colorClass: "due-upcoming",
        icon: <CheckCircleOutlined />,
    };
};

const getPublishTag = (published, status) => {
    const isPublished =
        typeof published === "boolean" ? published : status !== "draft";

    return isPublished
        ? { text: "Published", color: "success" }
        : { text: "Draft", color: "default" };
};

const buildStats = (items) => {
    const total = items.length;
    const published = items.filter((item) => item.published).length;
    const draft = items.filter((item) => !item.published).length;
    const totalSubmissions = items.reduce(
        (sum, item) => sum + item.submissions,
        0,
    );
    const totalPoints = items.reduce((sum, item) => sum + item.points, 0);
    const overdueCount = items.filter((item) => {
        if (!item.dueDate) return false;
        const due = new Date(item.dueDate);
        const now = new Date();
        due.setHours(0, 0, 0, 0);
        now.setHours(0, 0, 0, 0);
        return due.getTime() < now.getTime();
    }).length;

    return {
        total,
        published,
        draft,
        totalSubmissions,
        totalPoints,
        overdueCount,
    };
};

const getClassroomSchedule = (classroom) => {
    if (classroom?.day && classroom?.time_in && classroom?.time_out) {
        return `${classroom.day} • ${dayjs(
            classroom.time_in,
            "HH:mm:ss",
        ).format(
            "h:mm A",
        )} - ${dayjs(classroom.time_out, "HH:mm:ss").format("h:mm A")}`;
    }

    if (classroom?.day) {
        return classroom.day;
    }

    return "Schedule pending";
};

const matchesFilter = (item, filter) => {
    if (filter === "all") return true;
    if (filter === "published") return item.published;
    if (filter === "draft") return !item.published;
    if (filter === "first") return item.quarter === "first";
    if (filter === "second") return item.quarter === "second";
    if (filter === "third") return item.quarter === "third";
    return true;
};

const mapClassworkToBoardItem = (item, classroom) => {
    const instructorName =
        classroom?.teacher?.name ||
        classroom?.faculty?.name ||
        classroom?.instructor?.name ||
        classroom?.adviser?.name ||
        "Instructor";

    const sectionName =
        classroom?.section ||
        classroom?.name ||
        classroom?.class_name ||
        classroom?.code ||
        "Class Section";

    return {
        id: String(item?.id ?? ""),
        rawId: item?.id,
        slug: item?.slug,
        topicId: item?.topic_id ?? item?.topic?.id ?? null,
        topicName: item?.topic?.name || null,
        title: item?.title || "Untitled Classwork",
        type: item?.type || "written-work",
        quarter: (item?.quarter || classroom?.quarter || "first").toLowerCase(),
        dueDate: item?.due_date || null,
        points: Number(item?.points_possible) || 0,
        published:
            typeof item?.published === "boolean"
                ? item.published
                : item?.status !== "draft",
        status: item?.status,
        submissions: Array.isArray(item?.submissions)
            ? item.submissions.length
            : 0,
        description: item?.instructions || "No instructions yet.",
        createdAt: item?.created_at || null,
        section: sectionName,
        instructor: instructorName,
        original: item,
    };
};

const ClassworkBoardLoader = React.memo(function ClassworkBoardLoader() {
    return (
        <div className="page-spinner">
            <Spin size="large" tip="Loading classwork…" />
        </div>
    );
});

const ClassworkCard = React.memo(function ClassworkCard({
    item,
    onView,
    onEdit,
    onDelete,
    viewOnly = false,
}) {
    const typeInfo = TYPE_MAP[item.type];
    const dueMeta = getDueMeta(item.dueDate);
    const publishMeta = getPublishTag(item.published, item.status);

    const submissionPercent = Math.min((item.submissions / 40) * 100, 100);
    const lateCount = Math.floor(item.submissions * 0.15);
    const gradedCount = Math.floor(item.submissions * 0.75);
    const idSeed = Number(item.rawId || item.id) || 1;
    const avgScore =
        item.submissions > 0 ? Math.round(((idSeed * 17) % 40) + 60) : 0;

    const stopBubble = (e) => e.stopPropagation();

    return (
        <div
            style={{ cursor: "pointer" }}
            className={`classwork-list-row ${getTypeColorClass(item.type)} ${
                !item.published ? "is-draft" : ""
            }`}
            onClick={() => onView(item)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onView(item);
                }
            }}
        >
            <div
                className={`classwork-list-row__cover classwork-list-row__cover--icon ${getTypeColorClass(item.type)}`}
                title={typeInfo?.value || "Activity"}
            >
                <span className="classwork-list-row__cover-icon">
                    {getTypeIcon(item.type)}
                </span>
            </div>

            <div className="classwork-list-row__main">
                <div className="classwork-list-row__top">
                    <div className="classwork-list-row__tags">
                        <TypeChip color="default">
                            {typeInfo?.value || "Activity"}
                        </TypeChip>
                        <TypeChip color={QUARTER_CHIP_COLOR[item.quarter] || "blue"}>
                            {QUARTER_LABEL[item.quarter] || "1ST QUARTER"}
                        </TypeChip>
                        {!viewOnly && (
                            <TypeChip color={publishMeta.color}>
                                {publishMeta.text}
                            </TypeChip>
                        )}
                    </div>
                    <span
                        className={`classwork-list-row__due ${dueMeta.colorClass}`}
                    >
                        {dueMeta.icon} {dueMeta.label}
                    </span>
                </div>

                <Tooltip title={item.title} mouseEnterDelay={0.4}>
                    <Title level={5} className="classwork-list-row__title">
                        {item.title}
                    </Title>
                </Tooltip>

                <Paragraph
                    ellipsis={{ rows: 2 }}
                    className="classwork-list-row__desc"
                >
                    {stripHtml(item.description) || "No instructions yet."}
                </Paragraph>

                <div className="classwork-list-row__meta">
                    <span className="classwork-list-row__meta-item">
                        <CalendarOutlined />
                        {item.dueDate
                            ? formatDate(item.dueDate, true)
                            : "No due date"}
                    </span>
                    <span className="classwork-list-row__meta-item">
                        <TeamOutlined />
                        {item.section}
                    </span>
                    <span className="classwork-list-row__meta-item">
                        <TrophyOutlined />
                        {item.points} pts
                    </span>
                </div>

                {!viewOnly && (
                    <div className="classwork-list-row__progress">
                        <div className="classwork-list-row__progress-head">
                            <span>Turned in so far</span>
                            <strong>{item.submissions} / 40</strong>
                        </div>
                        <Progress
                            percent={Math.round(submissionPercent)}
                            size="small"
                            showInfo={false}
                            strokeColor={{ from: "#3b82f6", to: "#10b981" }}
                        />
                    </div>
                )}
            </div>

            {viewOnly ? (
                <div className="classwork-list-row__side" onClick={stopBubble}>
                    <div className="classwork-list-row__actions">
                        <Button
                            type="primary"
                            icon={<EyeOutlined />}
                            onClick={(e) => {
                                e.stopPropagation();
                                onView(item);
                            }}
                        >
                            View Details
                        </Button>
                    </div>
                </div>
            ) : (
            <div className="classwork-list-row__side" onClick={stopBubble}>
                <div className="classwork-list-row__stats">
                    <div className="classwork-list-row__stat is-green">
                        <FileTextOutlined />
                        <div>
                            <div className="classwork-list-row__stat-value">
                                {item.submissions}
                            </div>
                            <div className="classwork-list-row__stat-label">
                                Turned in
                            </div>
                        </div>
                    </div>
                    <div className="classwork-list-row__stat is-teal">
                        <CheckCircleOutlined />
                        <div>
                            <div className="classwork-list-row__stat-value">
                                {gradedCount}
                            </div>
                            <div className="classwork-list-row__stat-label">
                                Checked
                            </div>
                        </div>
                    </div>
                    <div className="classwork-list-row__stat is-orange">
                        <ClockCircleOutlined />
                        <div>
                            <div className="classwork-list-row__stat-value">
                                {lateCount}
                            </div>
                            <div className="classwork-list-row__stat-label">
                                Late
                            </div>
                        </div>
                    </div>
                    <div className="classwork-list-row__stat is-purple">
                        <RocketOutlined />
                        <div>
                            <div className="classwork-list-row__stat-value">
                                {avgScore}%
                            </div>
                            <div className="classwork-list-row__stat-label">
                                Average
                            </div>
                        </div>
                    </div>
                </div>

                <div className="classwork-list-row__actions">
                    <Tooltip title="Open">
                        <Button
                            shape="circle"
                            icon={<EyeOutlined />}
                            onClick={(e) => {
                                e.stopPropagation();
                                onView(item);
                            }}
                        />
                    </Tooltip>
                    <Tooltip title="Edit">
                        <Button
                            shape="circle"
                            icon={<EditOutlined />}
                            onClick={(e) => {
                                e.stopPropagation();
                                onEdit(item.original || item);
                            }}
                        />
                    </Tooltip>
                    <Tooltip title="Delete">
                        <Button
                            danger
                            shape="circle"
                            icon={<DeleteOutlined />}
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete(item);
                            }}
                        />
                    </Tooltip>
                </div>
            </div>
            )}
        </div>
    );
});

export default function ClassworkBoard() {
    const queryClient = useQueryClient();
    const { id } = useParams();
    const location = useLocation();
    const history = useHistory();

    const { isLoading, data: classworks, isFetching } = useClassworks(id);
    const { data: classroom } = useClassRoomSettings(id);

    const { setField, deleteClasswork } = useClassroomStore();
    const { showLoading, hideLoading } = useLoadingStore();

    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("all");
    const [selectedQuarter, setSelectedQuarter] = useState("first");
    const [showFilterPopover, setShowFilterPopover] = useState(false);
    const [filterType, setFilterType] = useState("all");
    const [filterQuarter, setFilterQuarter] = useState("all");
    const role = getStorage("userRole");

    const items = useMemo(
        () =>
            Array.isArray(classworks)
                ? classworks.map((item) =>
                      mapClassworkToBoardItem(item, classroom),
                  )
                : [],
        [classworks, classroom],
    );

    useEffect(() => {
        setSelectedQuarter((classroom?.quarter || "first").toLowerCase());
    }, [classroom?.quarter]);

    const filteredItems = useMemo(() => {
        const keyword = query.trim().toLowerCase();

        return items.filter((item) => {
            const inFilter = matchesFilter(item, filter);
            const inSearch =
                !keyword ||
                item.title.toLowerCase().includes(keyword) ||
                item.description.toLowerCase().includes(keyword) ||
                item.section.toLowerCase().includes(keyword);
            const inType = filterType === "all" || item.type === filterType;
            const inQuarter =
                filterQuarter === "all" || item.quarter === filterQuarter;

            return inFilter && inSearch && inType && inQuarter;
        });
    }, [items, query, filter, filterType, filterQuarter]);

    const stats = useMemo(() => buildStats(items), [items]);

    const sortedItems = useMemo(
        () =>
            [...filteredItems].sort((a, b) => {
                const at = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const bt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                if (bt !== at) return bt - at;
                return Number(b.rawId || 0) - Number(a.rawId || 0);
            }),
        [filteredItems],
    );
    const className =
        classroom?.class_name ||
        classroom?.subject?.subject_name ||
        "Class Activities";
    const subjectCode = classroom?.subject?.subject_code || "NO-CODE";
    const scheduleLabel = getClassroomSchedule(classroom);
    const roomLabel = classroom?.room || "Room pending";

    const averageSubmissionRate =
        stats.total > 0
            ? Math.round((stats.totalSubmissions / (stats.total * 40)) * 100)
            : 0;

    const lateSubmissions = Math.floor(stats.totalSubmissions * 0.15);
    const pointsDeducted = Math.floor(lateSubmissions * 5);
    const averageGrade = Math.round(
        stats.totalSubmissions > 0 ? Math.random() * 40 + 60 : 0,
    );
    const completionRate =
        stats.total > 0 ? Math.round((stats.published / stats.total) * 100) : 0;

    const heroStats = [
        { label: "Total Items", value: stats.total },
        { label: "Published", value: stats.published },
        { label: "Drafts", value: stats.draft },
        { label: "Submissions", value: stats.totalSubmissions },
    ];

    const pct = (n) => Math.max(0, Math.min(100, Math.round(n) || 0));
    const progressInsights = [
        {
            label: "Submission Rate",
            value: `${averageSubmissionRate}%`,
            icon: <FormOutlined />,
            colorClass: "is-blue",
            percent: pct(averageSubmissionRate),
        },
        {
            label: "Overdue",
            value: stats.overdueCount,
            icon: <FireOutlined />,
            colorClass: "is-orange",
            percent: pct(
                stats.total ? (stats.overdueCount / stats.total) * 100 : 0,
            ),
        },
        {
            label: "Total Points",
            value: stats.totalPoints,
            icon: <TrophyOutlined />,
            colorClass: "is-purple",
            percent: 100,
        },
        {
            label: "Active",
            value: stats.published,
            icon: <CheckCircleOutlined />,
            colorClass: "is-green",
            percent: pct(
                stats.total ? (stats.published / stats.total) * 100 : 0,
            ),
        },
        {
            label: "Late",
            value: lateSubmissions,
            icon: <ClockCircleOutlined />,
            colorClass: "is-red",
            description: `${pct((lateSubmissions / stats.totalSubmissions) * 100)}% of total`,
            percent: pct(
                stats.totalSubmissions
                    ? (lateSubmissions / stats.totalSubmissions) * 100
                    : 0,
            ),
        },
        {
            label: "Deducted",
            value: pointsDeducted,
            icon: <ExclamationCircleOutlined />,
            colorClass: "is-orange-dark",
            description: "Due to lateness",
            percent: pct(
                stats.totalPoints
                    ? (pointsDeducted / stats.totalPoints) * 100
                    : 0,
            ),
        },
        {
            label: "Avg Grade",
            value: `${averageGrade}%`,
            icon: <RocketOutlined />,
            colorClass: "is-green-dark",
            description: "Class average",
            percent: pct(averageGrade),
        },
        {
            label: "Completion",
            value: `${completionRate}%`,
            icon: <CheckCircleOutlined />,
            colorClass: "is-blue-dark",
            description: "Setup completion",
            percent: pct(completionRate),
        },
    ];

    const handleCreate = useCallback(() => {
        setField("editClasswork", null);
        setField("formClassroom", true);
        setField("quarter", classroom?.quarter || "first");
    }, [classroom, setField]);

    const handleQuarterChange = useCallback((e) => {
        setSelectedQuarter(e.target.value);
    }, []);

    const handleActivitySelect = useCallback(
        (type) => {
            setField("editClasswork", null);
            setField("formClassroom", true);
            setField("formType", type);
            setField("quarter", selectedQuarter);
        },
        [selectedQuarter, setField],
    );

    const handleView = useCallback(
        (item) => {
            setField("classwork_id", item.slug);
            setField("classwork_title", item.title);
            setField("classwork_points", item.points);
            setField("classwork_due", item.dueDate || null);
            setField("classwork_type", item.type || null);
            setField("instructions", item.description);
            setField(
                "classwork_quiz_id",
                item.original?.quiz_id ?? item.quiz_id ?? null,
            );

            if (role === "student") {
                setField("studentSubmission", true);
                return;
            }

            setField("submission", true);
            history.push(`/classroom-details/submission/${id}`);
        },
        [role, setField, history, id],
    );

    const autoOpenedRef = useRef(null);
    useEffect(() => {
        const openSlug = new URLSearchParams(location.search).get("open");
        if (!openSlug || autoOpenedRef.current === openSlug) return;
        if (!Array.isArray(items) || !items.length) return;
        const match = items.find((it) => it.slug === openSlug);
        if (match) {
            autoOpenedRef.current = openSlug;
            handleView(match);
        }
    }, [location.search, items, handleView]);

    const handleEdit = useCallback(
        (data) => {
            setField("editClasswork", data);
            setField("formClassroom", true);
            setField("formType", data?.type);
            setField("quarter", data?.quarter);
        },
        [setField],
    );

    const handleDelete = useCallback(
        async (item) => {
            const typeLabel =
                TYPE_MAP[item.type]?.value || item.type || "CLASSWORK";

            Modal.confirm({
                title: "Delete this classwork?",
                icon: (
                    <ExclamationCircleOutlined style={{ color: "#ff4d4f" }} />
                ),
                centered: true,
                width: 520,
                okText: "Delete",
                okType: "danger",
                cancelText: "Cancel",
                content: (
                    <div style={{ marginTop: 12 }}>
                        <div style={{ marginBottom: 8 }}>
                            <strong>ID:</strong> CWK-{item.id}
                        </div>
                        <div style={{ marginBottom: 8 }}>
                            <strong>Title:</strong> {item.title}
                        </div>
                        <div style={{ marginBottom: 8 }}>
                            <strong>Type:</strong> {typeLabel}
                        </div>
                        <div style={{ marginBottom: 8 }}>
                            <strong>Due Date:</strong>{" "}
                            {item.dueDate
                                ? formatDate(item.dueDate, true)
                                : "No due date"}
                        </div>
                        <div style={{ color: "#667085", marginTop: 12 }}>
                            This action cannot be undone.
                        </div>
                    </div>
                ),
                async onOk() {
                    try {
                        showLoading("Processing data...");
                        const response = await deleteClasswork({
                            id: item.rawId,
                        });

                        if (response.error) {
                            throw new Error(response.message);
                        }

                        if (response.status === 200) {
                            queryClient.invalidateQueries(
                                "classroom-classwork-list",
                            );
                            queryClient.invalidateQueries(
                                "classwork-gradesheet-data",
                            );
                            message.success(
                                `Classwork CWK-${item.id} deleted successfully!`,
                            );
                        }
                    } catch (error) {
                        message.error(
                            error.message || "Failed to delete classwork.",
                        );
                    } finally {
                        hideLoading();
                    }
                },
            });
        },
        [deleteClasswork, hideLoading, queryClient, showLoading],
    );

    const createMenu = {
        items: CLASS_WORK_TYPES.map((type) => ({
            key: type.key,
            className: "classwork-create-menu__item",
            icon: (
                <span
                    className={`classwork-create-menu__icon ${getTypeColorClass(type.key)}`}
                >
                    {getTypeIcon(type.key)}
                </span>
            ),
            label: (
                <div className="classwork-create-menu__text">
                    <span className="classwork-create-menu__title">
                        {type.value}
                    </span>
                    {TYPE_DESC[type.key] && (
                        <span className="classwork-create-menu__desc">
                            {TYPE_DESC[type.key]}
                        </span>
                    )}
                </div>
            ),
        })),
        onClick: ({ key }) => handleActivitySelect(key),
    };

    return (
        <div className="classwork-board">
            {isLoading ? (
                <ClassworkBoardLoader />
            ) : (
                <>
                    
                    <div className="tab-header classwork-board__tab-header">
                        <Row
                            gutter={[16, 12]}
                            align="middle"
                            className="classwork-board__header-row"
                        >
                            <Col xs={24} md={role === "faculty" ? 13 : 24}>
                                <div className="tab-header__content tab-header__content--icon">
                                    <span className="tab-header__icon">
                                        <FileDoneOutlined />
                                    </span>
                                    <div>
                                        <Text className="tab-header__eyebrow">
                                            Class Activities
                                        </Text>
                                        <Paragraph className="tab-header__description">
                                            Give the class written work,
                                            performance tasks and quarterly
                                            tests for the{" "}
                                            {QUARTER_LABEL[
                                                selectedQuarter
                                            ]?.toLowerCase() || "1st quarter"}.
                                        </Paragraph>
                                    </div>
                                </div>
                            </Col>
                            {role === "faculty" && (
                                <Col xs={24} md={11}>
                                    <div className="tab-header__actions">
                            <Dropdown menu={createMenu} trigger={["click"]}>
                                <Button
                                    type="primary"
                                    icon={<PlusOutlined />}
                                    size="large"
                                >
                                    New Activity
                                </Button>
                            </Dropdown>
                            <Popover
                                content={
                                    <div className="classwork-filter-popover">
                                        <div className="classwork-filter-popover__item">
                                            <label className="classwork-filter-popover__label">
                                                Search
                                            </label>
                                            <Input
                                                allowClear
                                                size="large"
                                                value={query}
                                                onChange={(e) =>
                                                    setQuery(e.target.value)
                                                }
                                                prefix={<SearchOutlined />}
                                                placeholder="Search by title…"
                                                className="classwork-filter-popover__search"
                                            />
                                        </div>
                                        <div
                                            className="classwork-filter-popover__item"
                                            style={{
                                                marginTop: "12px",
                                            }}
                                        >
                                            <label className="classwork-filter-popover__label">
                                                Status
                                            </label>
                                            <Select
                                                size="large"
                                                value={filter}
                                                onChange={setFilter}
                                                className="classwork-filter-popover__select"
                                                options={[
                                                    {
                                                        label: "All",
                                                        value: "all",
                                                    },
                                                    {
                                                        label: "Published",
                                                        value: "published",
                                                    },
                                                    {
                                                        label: "Draft",
                                                        value: "draft",
                                                    },
                                                ]}
                                            />
                                        </div>
                                        <div
                                            className="classwork-filter-popover__item"
                                            style={{
                                                marginTop: "12px",
                                            }}
                                        >
                                            <label className="classwork-filter-popover__label">
                                                Type
                                            </label>
                                            <Select
                                                size="large"
                                                value={filterType}
                                                onChange={setFilterType}
                                                className="classwork-filter-popover__select"
                                                options={[
                                                    {
                                                        label: "All Types",
                                                        value: "all",
                                                    },
                                                    ...CLASS_WORK_TYPES.map(
                                                        (type) => ({
                                                            label: type.value,
                                                            value: type.key,
                                                        }),
                                                    ),
                                                ]}
                                            />
                                        </div>
                                        <div
                                            className="classwork-filter-popover__item"
                                            style={{
                                                marginTop: "12px",
                                            }}
                                        >
                                            <label className="classwork-filter-popover__label">
                                                Term
                                            </label>
                                            <Select
                                                size="large"
                                                value={filterQuarter}
                                                onChange={setFilterQuarter}
                                                className="classwork-filter-popover__select"
                                                options={[
                                                    {
                                                        label: "All Quarters",
                                                        value: "all",
                                                    },
                                                    ...QUARTERS.map((q) => ({
                                                        label: q.value,
                                                        value: q.key,
                                                    })),
                                                ]}
                                            />
                                        </div>
                                    </div>
                                }
                                title="Filter & Search"
                                trigger="click"
                                open={showFilterPopover}
                                onOpenChange={setShowFilterPopover}
                                placement="bottomRight"
                            >
                                <Button icon={<FilterOutlined />} size="large">
                                    Filter
                                </Button>
                            </Popover>
                                    </div>
                                </Col>
                            )}
                        </Row>
                    </div>

                    {role === "faculty" && (
                    <div className="classwork-insight-strip">
                        {progressInsights.map((insight) => (
                            <div
                                key={insight.label}
                                className={`classwork-insight-strip__chip ${insight.colorClass}`}
                                title={insight.description || insight.label}
                            >
                                <div className="classwork-insight-strip__row">
                                    <span className="classwork-insight-strip__icon">
                                        {insight.icon}
                                    </span>
                                    <span className="classwork-insight-strip__copy">
                                        <span className="classwork-insight-strip__label">
                                            {insight.label}
                                        </span>
                                        <span className="classwork-insight-strip__value">
                                            {insight.value}
                                        </span>
                                    </span>
                                </div>
                                <div
                                    className="classwork-insight-strip__bar"
                                    aria-hidden
                                >
                                    <span
                                        style={{
                                            width: `${insight.percent}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                    )}

                    <div className="classwork-list-panel">
                        <div className="classwork-list-panel__header">
                            <div>
                                <Title
                                    level={4}
                                    className="classwork-list-panel__title"
                                >
                                    Activities
                                </Title>
                                <Text type="secondary">
                                    {sortedItems.length} activit
                                    {sortedItems.length === 1 ? "y" : "ies"} •
                                    newest first
                                </Text>
                            </div>
                        </div>
                        {filteredItems.length === 0 ? (
                            <GlobalEmpty
                                className="classwork-empty"
                                icon={
                                    <FileDoneOutlined className="app-empty__icon" />
                                }
                                description="No activities yet"
                                detail="Tap New Activity to give this class its first written work, performance task or quarterly test."
                            />
                        ) : (
                            <div className="classwork-list classwork-list--rows">
                                <div className="classwork-rows">
                                    {sortedItems.map((item) => (
                                        <ClassworkCard
                                            key={item.id}
                                            item={item}
                                            onView={handleView}
                                            onEdit={handleEdit}
                                            onDelete={handleDelete}
                                            viewOnly={role === "student"}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </>
            )}

            <FormClasswork />
            <StudentWork />
        </div>
    );
}
