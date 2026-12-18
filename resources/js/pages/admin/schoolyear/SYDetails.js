import {
    AlertOutlined,
    ApartmentOutlined,
    ArrowDownOutlined,
    ArrowLeftOutlined,
    ArrowUpOutlined,
    BankOutlined,
    BarChartOutlined,
    BookOutlined,
    CalendarOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    CloseCircleOutlined,
    CrownOutlined,
    DownloadOutlined,
    EditOutlined,
    EyeOutlined,
    ExclamationCircleOutlined,
    FieldTimeOutlined,
    FileExcelOutlined,
    FilterOutlined,
    FireOutlined,
    MinusOutlined,
    PieChartOutlined,
    PlusOutlined,
    PrinterOutlined,
    ReloadOutlined,
    RiseOutlined,
    StarOutlined,
    SwapOutlined,
    TeamOutlined,
    ThunderboltOutlined,
    TrophyOutlined,
    UsergroupAddOutlined,
    UserOutlined,
    WarningOutlined,
} from "@ant-design/icons";
import {
    Alert,
    Badge,
    Button,
    Card,
    Col,
    Dropdown,
    Empty,
    Modal,
    Progress,
    Row,
    Select,
    Space,
    Table,
    Tooltip,
    Typography,
    message,
} from "antd";
import React, { useEffect, useMemo, useState } from "react";
import { useHistory, useLocation, useParams } from "react-router-dom";
import { Breadcrumb, Layout, UserAvatar } from "~/components";
import { useSYDetails } from "~/hooks";
import { PROFILE, QUARTERS } from "~/utils/constant";
import axiosConfig from "~/utils/axiosConfig";
import FormSYClassroom from "./FormSYClassroom";
import AssignStudentsDrawer from "./AssignStudentsDrawer";
import {
    ClassSummaryDrawer,
    StudentSummaryDrawer,
} from "./ScheduleViews";
import { exportSheet, exportWorkbook } from "~/utils/exportExcel";
import "~/assets/scss/OverviewBoard.scss";

const { Text, Title, Paragraph } = Typography;
const { Option } = Select;

// ── DepEd grading: 60–100, higher is better, ≥ 75 = PASSED ───────────────
const PASSING_GRADE = 75;

const CHIP_HEX = {
    blue: "#3b82f6", green: "#22c55e", orange: "#f59e0b",
    red: "#ef4444",  gray: "#94a3b8",  violet: "#8b5cf6", cyan: "#06b6d4",
};
const Chip = ({ color = "gray", children }) => (
    <span className="type-chip" style={{ "--chip-color": CHIP_HEX[color] ?? color }}>
        <span className="type-chip__dot" />
        {children}
    </span>
);

const quarterChip = (q) => {
    const label = QUARTERS.find((item) => item.key === q)?.value;
    const m = { first: "blue", second: "green", third: "orange" };
    return <Chip color={m[q] ?? "gray"}>{label ?? "—"}</Chip>;
};

// Colour for a DepEd grade (higher = better)
const gradeColor = (g) => {
    if (g == null) return "gray";
    if (g >= 90) return "violet";
    if (g >= 85) return "blue";
    if (g >= PASSING_GRADE) return "green";
    return "red";
};

const gradeChip = (g) => g != null
    ? <Chip color={gradeColor(g)}>{Math.round(Number(g))}</Chip>
    : <Chip color="gray">—</Chip>;

// A RISE in grade across quarters is an improvement.
const DeltaPill = ({ value }) => {
    if (value == null || Math.abs(value) < 0.01) return <Chip color="gray"><MinusOutlined /> 0.00</Chip>;
    const improved = value > 0; // q3 - q1 > 0 ⇒ the grade went up ⇒ better
    return (
        <Chip color={improved ? "green" : "red"}>
            {improved ? <ArrowUpOutlined /> : <ArrowDownOutlined />} {Math.abs(value).toFixed(2)}
        </Chip>
    );
};

/* ── pure-CSS donut (copied from OverviewTab) ───────────────────────────── */
const SYDonut = ({ segments = [], total = 0, centerLabel = "", subLabel = "" }) => {
    const sum = segments.reduce((a, b) => a + b.value, 0) || 1;
    let acc = 0;
    const stops = segments.map((s) => {
        const start = (acc / sum) * 100;
        acc += s.value;
        return `${s.color} ${start}% ${(acc / sum) * 100}%`;
    }).join(", ");
    return (
        <div className="ov-donut">
            <div className="ov-donut__ring" style={{ background: `conic-gradient(${stops})` }}>
                <div className="ov-donut__hole">
                    <div className="ov-donut__total">{total}</div>
                    <div className="ov-donut__caption">{centerLabel}</div>
                    {subLabel && <div className="ov-donut__sub">{subLabel}</div>}
                </div>
            </div>
            <div className="ov-donut__legend">
                {segments.map((s) => (
                    <div key={s.label} className="ov-donut__legend-item">
                        <span className="ov-donut__dot" style={{ background: s.color }} />
                        <span className="ov-donut__legend-label">{s.label}</span>
                        <strong>{s.value}</strong>
                    </div>
                ))}
            </div>
        </div>
    );
};

/* ── pure-CSS vertical bars (copied from OverviewTab) ───────────────────── */
const SYVBars = ({ data = [], height = 120 }) => {
    if (!data.length) return null;
    const max = Math.max(...data.map((d) => d.value), 1);
    return (
        <div className="ov-vbars" style={{ height }}>
            {data.map((d, i) => (
                <Tooltip key={i} title={`${d.label}: ${d.value}`}>
                    <div className="ov-vbars__col">
                        <div className="ov-vbars__bar-wrap">
                            <div className="ov-vbars__bar" style={{ height: `${(d.value / max) * 100}%`, background: d.color || "linear-gradient(180deg,#6366f1,#3b82f6)" }} />
                        </div>
                        <div className="ov-vbars__label">{d.label}</div>
                        <div className="ov-vbars__value">{d.value}</div>
                    </div>
                </Tooltip>
            ))}
        </div>
    );
};

/* ── Leaderboard row ─────────────────────────────────────────────────────── */
const MEDALS = ["gold", "silver", "bronze"];
const LeaderRow = ({ student, rank, mode }) => (
    <div className="overview-leaderboard__item">
        <div className="overview-leaderboard__avatar-wrap">
            <UserAvatar size={42} imageUrl={student.image ? `${PROFILE}${student.image}` : undefined} />
            <span className={`overview-leaderboard__medal ${
                mode === "top" && rank <= 3
                    ? `overview-leaderboard__medal--${MEDALS[rank - 1]}`
                    : rank === 1 ? "overview-leaderboard__medal--alert1"
                    : rank === 2 ? "overview-leaderboard__medal--alert2"
                    : "overview-leaderboard__medal--alert3"
            }`}>
                {mode === "top" && rank <= 3
                    ? rank === 1 ? <CrownOutlined style={{ fontSize: 11 }} /> : <StarOutlined style={{ fontSize: 11 }} />
                    : rank}
            </span>
        </div>
        <div className="overview-leaderboard__student">
            <div className="overview-leaderboard__name">{student.name}</div>
            <div className="overview-leaderboard__id">{student.student_id || "—"} · {student.section || "—"}</div>
        </div>
        <div className="overview-leaderboard__grade">
            {gradeChip(student.avg)}
        </div>
    </div>
);

/* ── Activity row ─────────────────────────────────────────────────────────── */
const ActivityRow = ({ item }) => (
    <div className="ov-activity__row">
        <span className="ov-activity__icon" style={{ background: `${item.color}1f`, color: item.color }}>{item.icon}</span>
        <div className="ov-activity__body">
            <strong>{item.title}</strong>
            <span>{item.subtitle}</span>
        </div>
        <span className="ov-activity__when">{item.chip}</span>
    </div>
);

/* ════════════════════════════════════════════════════════════════════════════
   Main Page
   ════════════════════════════════════════════════════════════════════════════ */
const SYDetails = () => {
    const { id } = useParams();
    const history = useHistory();
    const location = useLocation();

    // Initial filter/tab state hydrated from the URL query (shareable/bookmarkable).
    const initialParams = useMemo(() => new URLSearchParams(location.search), []); // eslint-disable-line react-hooks/exhaustive-deps
    const numParam = (k) => { const v = initialParams.get(k); return v ? Number(v) : null; };

    // Quarter filter drives the re-fetch — the backend scopes classrooms by it.
    // Null falls back to the current quarter from Settings.
    const [reqQuarter, setReqQuarter] = useState(initialParams.get("quarter") || null);

    const { data, isFetching, refetch } = useSYDetails(id, reqQuarter);

    // "Last updated" freshness indicator
    const [lastUpdated, setLastUpdated] = useState(null);
    useEffect(() => { if (!isFetching && data) setLastUpdated(new Date()); }, [isFetching, data]);

    const sy         = data?.schoolyear;
    const quarter    = data?.quarter;
    const syLabel    = sy ? `${sy.year} – ${sy.year2}` : "—";

    // ── Admin classroom create/edit ────────────────────────────────────────
    const [classroomFormOpen, setClassroomFormOpen] = useState(false);
    const [editClassroom, setEditClassroom]         = useState(null);
    const [savingClassroom, setSavingClassroom]     = useState(false);

    // Active section for the left sidebar rail
    const [section, setSection] = useState(initialParams.get("tab") || "overview");

    // Class summary drawer (opened from the class list)
    const [scheduleRow, setScheduleRow] = useState(null);

    // At-risk student drill-in
    const [studentRow, setStudentRow] = useState(null);

    // Roster editor — a class is created empty, then filled from here.
    const [rosterRow, setRosterRow] = useState(null);

    const openCreateClassroom = () => { setEditClassroom(null); setClassroomFormOpen(true); };
    const openEditClassroom   = (row) => { setEditClassroom(row); setClassroomFormOpen(true); };

    const handleSaveClassroom = async (payload) => {
        setSavingClassroom(true);
        try {
            // No quarter in the payload: a class runs the whole school year, and
            // the backend defaults the `quarter` working-pointer from Settings.
            const res = await axiosConfig.post(`/schoolyear/${id}/classroom`, payload);
            if (res?.data?.result || res?.data?.success) {
                message.success(payload.id ? "Classroom updated" : "Classroom created");
                setClassroomFormOpen(false);
                setEditClassroom(null);
                refetch();
                // Straight into step two: a brand-new class has no learners yet.
                if (!payload.id && res?.data?.classroom) {
                    setRosterRow(res.data.classroom);
                }
            } else {
                message.error(res?.data?.message || "Could not save classroom");
            }
        } catch (e) {
            message.error(e?.response?.data?.message || "Could not save classroom");
        } finally {
            setSavingClassroom(false);
        }
    };
    const classrooms = useMemo(() => Array.isArray(data?.classrooms)  ? data.classrooms  : [], [data]);
    const enrollments= useMemo(() => Array.isArray(data?.enrollments) ? data.enrollments : [], [data]);
    const faculties  = useMemo(() => Array.isArray(data?.faculties)   ? data.faculties   : [], [data]);
    const filterOpts = data?.filters ?? {};

    // ── Client-side filters (grade level / section / teacher / subject) ────
    const [gradeLevelId, setGradeLevelId] = useState(numParam("grade_level"));
    const [sectionId,    setSectionId]    = useState(numParam("section_id"));
    const [facultyId,    setFacultyId]    = useState(numParam("faculty"));
    const [subjectId,    setSubjectId]    = useState(numParam("subject"));
    const hasFilter = !!(gradeLevelId || sectionId || facultyId || subjectId);
    const clearFilters = () => { setGradeLevelId(null); setSectionId(null); setFacultyId(null); setSubjectId(null); };

    // Persist active filters + tab to the URL (one-way: state → query string).
    useEffect(() => {
        const p = new URLSearchParams();
        if (reqQuarter)   p.set("quarter", reqQuarter);
        if (gradeLevelId) p.set("grade_level", gradeLevelId);
        if (sectionId)    p.set("section_id", sectionId);
        if (facultyId)    p.set("faculty", facultyId);
        if (subjectId)    p.set("subject", subjectId);
        if (section && section !== "overview") p.set("tab", section);
        const qs = p.toString();
        history.replace({ search: qs ? `?${qs}` : "" });
    }, [reqQuarter, gradeLevelId, sectionId, facultyId, subjectId, section, history]);

    const filteredEnrollments = useMemo(() => enrollments.filter((e) =>
        (!gradeLevelId || e.grade_level_id === gradeLevelId) &&
        (!sectionId    || e.section_id     === sectionId)    &&
        (!facultyId    || e.faculty_id     === facultyId)    &&
        (!subjectId    || e.subject_id     === subjectId)
    ), [enrollments, gradeLevelId, sectionId, facultyId, subjectId]);

    // Rows with a submitted grade
    const graded = useMemo(() => filteredEnrollments.filter((e) => e.final_grade != null), [filteredEnrollments]);

    // ── Per-class grade aggregates (filter-aware) ──────────────────────────
    const classAgg = useMemo(() => {
        const m = {};
        filteredEnrollments.forEach((e) => {
            const a = m[e.class_id] ?? (m[e.class_id] = { total: 0, graded: 0, sum: 0, pass: 0, fail: 0 });
            a.total += 1;
            if (e.final_grade != null) {
                a.graded += 1;
                a.sum    += Number(e.final_grade);
                a[e.remarks === "PASSED" ? "pass" : "fail"] += 1;
            }
        });
        return m;
    }, [filteredEnrollments]);

    const classroomRows = useMemo(() => classrooms
        .filter((c) =>
            (!facultyId || c.faculty_id === facultyId) &&
            (!subjectId || c.subject_id === subjectId) &&
            ((!gradeLevelId && !sectionId) || classAgg[c.id])
        )
        .map((c, i) => {
            const a = classAgg[c.id];
            const avg = a && a.graded ? Math.round((a.sum / a.graded) * 100) / 100 : null;
            return { ...c, key: i,
                student_count: a ? a.total  : (hasFilter ? 0 : c.student_count),
                graded_count:  a ? a.graded : 0,
                pass_count:    a ? a.pass   : 0,
                fail_count:    a ? a.fail   : 0,
                avg_rating:    avg,
            };
        }), [classrooms, classAgg, facultyId, subjectId, gradeLevelId, sectionId, hasFilter]);

    // ── Per-student aggregates (avg across enrolled subjects) ──────────────
    const studentMap = useMemo(() => {
        const m = {};
        filteredEnrollments.forEach((e) => {
            if (!m[e.student_db_id]) m[e.student_db_id] = { id: e.student_db_id, name: e.student_name, student_id: e.student_id, image: e.student_image, section: e.section, gradeLevel: e.grade_level, subjects: 0, sum: 0, gradedCount: 0, failCount: 0 };
            const s = m[e.student_db_id];
            s.subjects += 1;
            if (e.final_grade != null) {
                s.sum        += Number(e.final_grade);
                s.gradedCount += 1;
                if (e.remarks === "FAILED") s.failCount += 1;
            }
        });
        return m;
    }, [filteredEnrollments]);

    const studentRows = useMemo(() => Object.values(studentMap).map((s, i) => ({
        ...s,
        key: i,
        avg: s.gradedCount ? Math.round((s.sum / s.gradedCount) * 100) / 100 : null,
    })), [studentMap]);

    // Top students: lowest rating = best (Philippine scale)
    const topStudents = useMemo(() => Object.values(studentMap)
        .filter((s) => s.gradedCount > 0)
        .map((s) => ({ ...s, avg: Math.round((s.sum / s.gradedCount) * 100) / 100 }))
        .sort((a, b) => a.avg - b.avg)   // 1.0 is best → sort ascending
        .slice(0, 5), [studentMap]);

    // Needs attention: failing or highest rating (worst performers)
    const needsAttention = useMemo(() => Object.values(studentMap)
        .filter((s) => s.gradedCount > 0 && (s.failCount > 0 || (s.sum / s.gradedCount) < PASSING_GRADE))
        .map((s) => ({ ...s, avg: Math.round((s.sum / s.gradedCount) * 100) / 100 }))
        .sort((a, b) => b.avg - a.avg)   // 5.0 is worst → sort descending
        .slice(0, 5), [studentMap]);

    const failedRows = useMemo(() => filteredEnrollments
        .filter((e) => e.remarks === "FAILED")
        .map((e, i) => ({ key: i, name: e.student_name, student_id: e.student_id, image: e.student_image, section: e.section, subject_name: e.subject_name, subject_code: e.subject_code, class_name: e.class_name, faculty_name: e.faculty_name, q1_grade: e.q1_grade, q3_grade: e.q3_grade, final_grade: e.final_grade })),
    [filteredEnrollments]);

    // ── Per-faculty monitoring aggregates ───────────────────────────────────
    const facultyAgg = useMemo(() => {
        const m = {};
        filteredEnrollments.forEach((e) => {
            if (e.faculty_id == null) return;
            const a = m[e.faculty_id] ?? (m[e.faculty_id] = { classes: new Set(), students: new Set(), total: 0, graded: 0, pass: 0, fail: 0, sum: 0 });
            a.classes.add(e.class_id);
            a.students.add(e.student_db_id);
            a.total += 1;
            if (e.final_grade != null) {
                a.graded += 1;
                a.sum    += Number(e.final_grade);
                a[e.remarks === "PASSED" ? "pass" : "fail"] += 1;
            }
        });
        return m;
    }, [filteredEnrollments]);

    const facultyRows = useMemo(() => {
        const ids = new Set(filteredEnrollments.map((e) => e.faculty_id));
        return faculties.filter((f) => !hasFilter || ids.has(f.id)).map((f, i) => {
            const a = facultyAgg[f.id];
            return { ...f, key: i,
                classCount:   a ? a.classes.size : 0,
                studentCount: a ? a.students.size : 0,
                totalEnr:     a ? a.total : 0,
                gradedEnr:    a ? a.graded : 0,
                pendingEnr:   a ? a.total - a.graded : 0,
                passRate:     a && a.graded ? Math.round((a.pass / a.graded) * 100) : null,
                avgRating:    a && a.graded ? Math.round((a.sum / a.graded) * 100) / 100 : null,
            };
        });
    }, [faculties, filteredEnrollments, hasFilter, facultyAgg]);

    // Faculty with the most ungraded enrollments — admin's chase list
    const gradingWatch = useMemo(() => facultyRows
        .filter((f) => f.pendingEnr > 0)
        .sort((a, b) => b.pendingEnr - a.pendingEnr)
        .slice(0, 5), [facultyRows]);

    // ── Subject performance (avg rating per subject, lower = better) ────────
    const subjectPerf = useMemo(() => {
        const m = {};
        graded.forEach((e) => {
            if (!m[e.subject_id]) m[e.subject_id] = { label: e.subject_code || (e.subject_name?.split(" ").slice(0, 2).join(" ") ?? "—"), total: 0, sum: 0, fail: 0 };
            m[e.subject_id].total += 1;
            m[e.subject_id].sum   += Number(e.final_grade);
            if (e.remarks === "FAILED") m[e.subject_id].fail += 1;
        });
        // For vbars: value = pass count (higher bar = more passing = good)
        return Object.values(m).map((s) => {
            const avg      = Math.round((s.sum / s.total) * 100) / 100;
            const passCount = s.total - s.fail;
            return { ...s, avg, value: passCount, color: avg <= 1.5 ? "#8b5cf6" : avg <= 2.0 ? "#3b82f6" : avg >= PASSING_GRADE ? "#22c55e" : "#ef4444" };
        }).sort((a, b) => b.value - a.value);
    }, [graded]);

    // ── Subject roll-up (full table for the Subjects section) ───────────────
    const subjectRows = useMemo(() => {
        const m = {};
        filteredEnrollments.forEach((e) => {
            if (e.subject_id == null) return;
            const a = m[e.subject_id] ?? (m[e.subject_id] = { id: e.subject_id, code: e.subject_code || "", name: e.subject_name || "—", classes: new Set(), faculty: new Set(), students: new Set(), total: 0, graded: 0, pass: 0, fail: 0, sum: 0 });
            a.classes.add(e.class_id);
            if (e.faculty_id != null) a.faculty.add(e.faculty_id);
            a.students.add(e.student_db_id);
            a.total += 1;
            if (e.final_grade != null) {
                a.graded += 1;
                a.sum    += Number(e.final_grade);
                a[e.remarks === "PASSED" ? "pass" : "fail"] += 1;
            }
        });
        return Object.values(m).map((s, i) => ({
            ...s, key: i,
            classes:  s.classes.size,
            faculty:  s.faculty.size,
            students: s.students.size,
            passRate:  s.graded ? Math.round((s.pass / s.graded) * 100) : null,
            avgRating: s.graded ? Math.round((s.sum / s.graded) * 100) / 100 : null,
        })).sort((a, b) => b.students - a.students);
    }, [filteredEnrollments]);

    const subjectMonitor = useMemo(() => {
        const ratedSubs = subjectRows.filter((s) => s.avgRating != null);
        const best     = ratedSubs.length ? ratedSubs.reduce((m, s) => (s.avgRating < m.avgRating ? s : m)) : null;
        const toughest = ratedSubs.length ? ratedSubs.reduce((m, s) => (s.fail > m.fail || (s.fail === m.fail && (s.passRate ?? 100) < (m.passRate ?? 100)) ? s : m)) : null;
        return { best, toughest: toughest && toughest.fail > 0 ? toughest : null, failing: subjectRows.reduce((sum, s) => sum + s.fail, 0) };
    }, [subjectRows]);

    // ── Activity feed ───────────────────────────────────────────────────────
    const activityFeed = useMemo(() => {
        const items = [];
        classroomRows.filter((c) => c.graded_count > 0 && c.graded_count === c.student_count && c.student_count > 0).slice(0, 2)
            .forEach((c) => items.push({ id: `done-${c.id}`, title: "All grades submitted", subtitle: `${c.class_name} · ${c.subject_name || "—"}`, color: "#22c55e", icon: <CheckCircleOutlined />, chip: <Chip color="green">Complete</Chip> }));
        classroomRows.filter((c) => c.fail_count > 0).slice(0, 2)
            .forEach((c) => items.push({ id: `fail-${c.id}`, title: `${c.fail_count} student${c.fail_count > 1 ? "s" : ""} failing`, subtitle: `${c.class_name} · ${c.subject_name || "—"}`, color: "#ef4444", icon: <WarningOutlined />, chip: <Chip color="red">At risk</Chip> }));
        classroomRows.filter((c) => c.student_count > c.graded_count && c.student_count > 0).slice(0, 2)
            .forEach((c) => { const p = c.student_count - c.graded_count; items.push({ id: `pend-${c.id}`, title: `${p} grade${p > 1 ? "s" : ""} pending`, subtitle: `${c.class_name} · ${c.subject_name || "—"}`, color: "#f59e0b", icon: <ExclamationCircleOutlined />, chip: <Chip color="orange">Pending</Chip> }); });
        if (!items.length) classroomRows.slice(0, 4).forEach((c) => items.push({ id: `cls-${c.id}`, title: c.class_name, subtitle: `${c.subject_name || "—"} · ${c.student_count} enrolled`, color: "#3b82f6", icon: <BookOutlined />, chip: <Chip color={c.status === "active" ? "green" : "gray"}>{c.status === "active" ? "Active" : "Locked"}</Chip> }));
        return items.slice(0, 6);
    }, [classroomRows]);

    // ── Summary stats ───────────────────────────────────────────────────────
    const stats = useMemo(() => {
        const passed = graded.filter((e) => e.remarks === "PASSED");
        const failed = graded.filter((e) => e.remarks === "FAILED");
        const avgRating = graded.length ? Math.round((graded.reduce((s, e) => s + Number(e.final_grade), 0) / graded.length) * 100) / 100 : null;
        return {
            classrooms:  classroomRows.length,
            subjects:    new Set(filteredEnrollments.map((e) => e.subject_id)).size,
            faculty:     facultyRows.length,
            students:    studentRows.length,
            failed:      new Set(failed.map((e) => e.student_db_id)).size,
            avgRating,
            passRate:    graded.length ? Math.round((passed.length / graded.length) * 100) : 0,
            gradedEnr:   graded.length,
            pendingEnr:  filteredEnrollments.length - graded.length,
            passedEnr:   passed.length,
            failedEnr:   failed.length,
        };
    }, [graded, classroomRows, facultyRows, studentRows, filteredEnrollments]);

    const healthScore = useMemo(() => {
        const passScore  = stats.gradedEnr ? stats.passRate : 0;
        const ratingScore= stats.avgRating ? Math.max(0, Math.round(((PASSING_GRADE - stats.avgRating) / PASSING_GRADE) * 100)) : 0;
        const sizeScore  = Math.min(stats.classrooms * 10, 100);
        return Math.round(passScore * 0.5 + ratingScore * 0.35 + sizeScore * 0.15);
    }, [stats]);

    const passColor   = stats.passRate >= 80 ? "#22c55e" : stats.passRate >= 60 ? "#f59e0b" : "#ef4444";
    const healthColor = healthScore  >= 80 ? "#22c55e" : healthScore  >= 60 ? "#f59e0b" : "#ef4444";

    // ── Faculty monitoring roll-up ─────────────────────────────────────────
    const facultyMonitor = useMemo(() => {
        const rated     = facultyRows.filter((f) => f.passRate != null);
        const ratedAvg  = facultyRows.filter((f) => f.avgRating != null);
        const behind    = facultyRows.filter((f) => f.pendingEnr > 0).length;
        const noClasses = facultyRows.filter((f) => f.classCount === 0).length;
        return {
            avgPass:   rated.length ? Math.round(rated.reduce((s, f) => s + f.passRate, 0) / rated.length) : null,
            avgRating: ratedAvg.length ? Math.round((ratedAvg.reduce((s, f) => s + f.avgRating, 0) / ratedAvg.length) * 100) / 100 : null,
            behind,
            caughtUp:  facultyRows.length - behind,
            noClasses,
            totalPending: facultyRows.reduce((s, f) => s + (f.pendingEnr || 0), 0),
        };
    }, [facultyRows]);

    // ── Student monitoring roll-up ─────────────────────────────────────────
    const studentMonitor = useMemo(() => {
        const withGrades = studentRows.filter((s) => s.avg != null);
        const passing    = withGrades.filter((s) => s.avg >= PASSING_GRADE && s.failCount === 0).length;
        const atRisk     = withGrades.filter((s) => s.failCount > 0 || s.avg < PASSING_GRADE).length;
        const excellent  = withGrades.filter((s) => s.avg <= 1.5).length;
        const ungraded   = studentRows.length - withGrades.length;
        return { passing, atRisk, excellent, ungraded, graded: withGrades.length };
    }, [studentRows]);

    // ── Section / grade-level roll-up ─────────────────────────────────────
    const sectionRollup = useMemo(() => {
        const m = {};
        filteredEnrollments.forEach((e) => {
            const key = e.section_id ?? e.section ?? "—";
            const a = m[key] ?? (m[key] = { id: key, name: e.section || "Unassigned", gradeLevel: e.grade_level || "—", students: new Set(), classes: new Set(), faculty: new Set(), total: 0, graded: 0, pass: 0, fail: 0, sum: 0 });
            a.students.add(e.student_db_id);
            a.classes.add(e.class_id);
            if (e.faculty_id != null) a.faculty.add(e.faculty_id);
            a.total += 1;
            if (e.final_grade != null) {
                a.graded += 1;
                a.sum    += Number(e.final_grade);
                a[e.remarks === "PASSED" ? "pass" : "fail"] += 1;
            }
        });
        return Object.values(m).map((d, i) => ({
            ...d, key: i,
            students: d.students.size,
            classes:  d.classes.size,
            faculty:  d.faculty.size,
            avgRating: d.graded ? Math.round((d.sum / d.graded) * 100) / 100 : null,
            passRate:  d.graded ? Math.round((d.pass / d.graded) * 100) : null,
        })).sort((a, b) => b.students - a.students);
    }, [filteredEnrollments]);

    // ── Quarter comparison (1st Quarter → 3rd Quarter) ────────────────────
    const quarterComparison = useMemo(() => {
        const rows = filteredEnrollments.filter((e) => e.q1_grade != null && e.q3_grade != null);
        const mean = (arr, k) => arr.length ? Math.round((arr.reduce((s, e) => s + Number(e[k]), 0) / arr.length) * 100) / 100 : null;
        const midAvg = mean(rows, "q1_grade");
        const finAvg = mean(rows, "q3_grade");
        const passMid = rows.filter((e) => Number(e.q1_grade) >= PASSING_GRADE).length;
        const passFin = rows.filter((e) => Number(e.q3_grade) >= PASSING_GRADE).length;

        const byStudent = {};
        rows.forEach((e) => {
            const a = byStudent[e.student_db_id] ?? (byStudent[e.student_db_id] = { id: e.student_db_id, name: e.student_name, image: e.student_image, student_id: e.student_id, section: e.section, mid: 0, fin: 0, n: 0 });
            a.mid += Number(e.q1_grade); a.fin += Number(e.q3_grade); a.n += 1;
        });
        const students = Object.values(byStudent).map((s) => {
            const mid = Math.round((s.mid / s.n) * 100) / 100;
            const fin = Math.round((s.fin / s.n) * 100) / 100;
            return { ...s, mid, fin, delta: Math.round((fin - mid) * 100) / 100, avg: fin };
        });
        const improved = students.filter((s) => s.delta > 0.01).sort((a, b) => b.delta - a.delta).slice(0, 6);
        const declined = students.filter((s) => s.delta < -0.01).sort((a, b) => a.delta - b.delta).slice(0, 6);

        const bySub = {};
        rows.forEach((e) => {
            const a = bySub[e.subject_id] ?? (bySub[e.subject_id] = { id: e.subject_id, label: e.subject_code || (e.subject_name?.split(" ").slice(0, 2).join(" ") ?? "—"), mid: 0, fin: 0, n: 0 });
            a.mid += Number(e.q1_grade); a.fin += Number(e.q3_grade); a.n += 1;
        });
        const subjects = Object.values(bySub).map((s) => {
            const midAvgS = Math.round((s.mid / s.n) * 100) / 100;
            const finAvgS = Math.round((s.fin / s.n) * 100) / 100;
            return { ...s, midAvg: midAvgS, finAvg: finAvgS, delta: Math.round((finAvgS - midAvgS) * 100) / 100 };
        }).sort((a, b) => b.delta - a.delta);

        return {
            count: rows.length, midAvg, finAvg, passMid, passFin,
            ratingDelta: (midAvg != null && finAvg != null) ? Math.round((finAvg - midAvg) * 100) / 100 : null,
            passDelta: passFin - passMid,
            improved, declined, subjects,
        };
    }, [filteredEnrollments]);

    // ── Student-level at-risk watchlist (dedup across subjects) ─────────────
    const atRiskStudents = useMemo(() => {
        const m = {};
        filteredEnrollments.forEach((e) => {
            if (e.final_grade == null) return;
            const a = m[e.student_db_id] ?? (m[e.student_db_id] = { id: e.student_db_id, name: e.student_name, student_id: e.student_id, image: e.student_image, section: e.section, gradeLevel: e.grade_level, failed: [], sum: 0, graded: 0 });
            a.sum += Number(e.final_grade); a.graded += 1;
            if (e.remarks === "FAILED") a.failed.push(e);
        });
        return Object.values(m)
            .filter((s) => s.failed.length > 0)
            .map((s, i) => ({ ...s, key: i, failCount: s.failed.length, avg: s.graded ? Math.round((s.sum / s.graded) * 100) / 100 : null }))
            .sort((a, b) => b.failCount - a.failCount || (b.avg ?? 0) - (a.avg ?? 0));
    }, [filteredEnrollments]);

    // ── Grade distribution histogram ────────────────────────────────────────
    const gradeHistogram = useMemo(() => {
        const buckets = [
            { label: "1.0–1.5", color: "#8b5cf6", value: 0 },
            { label: "1.6–2.0", color: "#3b82f6", value: 0 },
            { label: "2.1–2.5", color: "#06b6d4", value: 0 },
            { label: "2.6–3.0", color: "#22c55e", value: 0 },
            { label: "Failed",  color: "#ef4444", value: 0 },
        ];
        graded.forEach((e) => {
            const g = Number(e.final_grade);
            if (g <= 1.5) buckets[0].value += 1;
            else if (g <= 2.0) buckets[1].value += 1;
            else if (g <= 2.5) buckets[2].value += 1;
            else if (g >= PASSING_GRADE) buckets[3].value += 1;
            else buckets[4].value += 1;
        });
        return buckets;
    }, [graded]);

    /* ── Excel export ──────────────────────────────────────────────────────── */
    const fmtT = (t) => (t ? String(t).slice(0, 5) : "");
    const exportRows = useMemo(() => ({
        schedules: classroomRows.map((c) => ({
            Class: c.class_name,
            Subject: c.subject_name,
            Code: c.subject_code,
            Section: c.section,
            Instructor: c.faculty_name || "",
            Day: c.day || "",
            Time: c.time_in && c.time_out ? `${fmtT(c.time_in)}-${fmtT(c.time_out)}` : "",
            Room: c.room || "",
            Quarter: c.quarter || "",
            Enrolled: c.student_count || 0,
            "Avg Rating": c.avg_rating ?? "",
            Passed: c.pass_count || 0,
            Failed: c.fail_count || 0,
            Status: c.status === "active" ? "Active" : "Locked",
        })),
        faculty: facultyRows.map((f) => ({
            Faculty: f.name,
            Email: f.email || "",
            Phone: f.phone || "",
            Classes: f.classCount,
            Students: f.studentCount,
            Enrollments: f.totalEnr,
            Graded: f.gradedEnr,
            Pending: f.pendingEnr,
            "Pass Rate %": f.passRate ?? "",
            "Avg Rating": f.avgRating ?? "",
        })),
        students: studentRows.map((s) => ({
            Student: s.name,
            "Student ID": s.student_id || "",
            GradeLevel: s.gradeLevel || "",
            Section: s.section || "",
            Subjects: s.subjects,
            Graded: s.gradedCount,
            "Avg Rating": s.avg ?? "",
            Failed: s.failCount,
        })),
        atrisk: failedRows.map((r) => ({
            Student: r.name,
            "Student ID": r.student_id || "",
            Section: r.section || "",
            Subject: r.subject_name || "",
            Code: r.subject_code || "",
            Class: r.class_name || "",
            Faculty: r.faculty_name || "",
            "1st Quarter": r.q1_grade ?? "",
            "3rd Quarter": r.q3_grade ?? "",
            Rating: r.final_grade ?? "",
        })),
        sections: sectionRollup.map((d) => ({
            Department: d.name,
            GradeLevel: d.gradeLevel,
            Students: d.students,
            Classes: d.classes,
            Faculty: d.faculty,
            Enrollments: d.total,
            Graded: d.graded,
            "Pass Rate %": d.passRate ?? "",
            "Avg Rating": d.avgRating ?? "",
            Failed: d.fail,
        })),
        subjects: subjectRows.map((s) => ({
            Subject: s.name,
            Code: s.code,
            Classes: s.classes,
            Faculty: s.faculty,
            Students: s.students,
            Enrollments: s.total,
            Graded: s.graded,
            Passed: s.pass,
            Failed: s.fail,
            "Pass Rate %": s.passRate ?? "",
            "Avg Rating": s.avgRating ?? "",
        })),
        compare: quarterComparison.subjects.map((s) => ({
            Subject: s.label,
            Records: s.n,
            "1st Quarter Avg": s.midAvg ?? "",
            "Final Avg": s.finAvg ?? "",
            "Delta (+ = better)": s.delta ?? "",
            Trend: s.delta > 0.01 ? "Improved" : s.delta < -0.01 ? "Declined" : "Steady",
        })),
    }), [classroomRows, facultyRows, studentRows, failedRows, sectionRollup, subjectRows, quarterComparison]);

    const fileBase = `SY-${sy?.year || ""}-${sy?.year2 || ""}${quarter ? `-${quarter}` : ""}`;
    const SHEET_LABELS = { schedules: "Classes", faculty: "Teachers", students: "Learners", sections: "Sections", subjects: "Subjects", atrisk: "At-Risk", compare: "Quarter Compare" };
    const SHEET_TITLES = {
        schedules: "Class Schedules",
        faculty: "Faculty Performance",
        students: "Student Roster",
        sections: "Section Roll-up",
        subjects: "Subject Performance",
        atrisk: "At-Risk / Failing Grades",
        compare: "1st → 3rd Quarter Comparison",
    };
    const exportSubtitle = [
        `S.Y. ${syLabel}`,
        quarter ? QUARTERS.find((q) => q.key === quarter)?.value : null,
        `Generated ${new Date().toLocaleDateString()}`,
    ].filter(Boolean).join("  ·  ");

    const handleExport = (key) => {
        if (key === "all") {
            exportWorkbook(
                fileBase,
                Object.keys(SHEET_LABELS).map((k) => ({
                    name: SHEET_LABELS[k],
                    title: SHEET_TITLES[k],
                    subtitle: exportSubtitle,
                    rows: exportRows[k],
                })),
            );
            return;
        }
        const rows = exportRows[key] || [];
        if (!rows.length) {
            message.info(`No ${SHEET_LABELS[key]?.toLowerCase()} data to export.`);
            return;
        }
        exportSheet(`${fileBase}-${SHEET_LABELS[key]}`, SHEET_LABELS[key], rows, {
            title: SHEET_TITLES[key],
            subtitle: exportSubtitle,
        });
    };

    const exportMenu = {
        items: [
            { key: "all", label: "Everything (workbook)", icon: <FileExcelOutlined /> },
            { type: "divider" },
            { key: "schedules", label: "Schedules / Classes" },
            { key: "faculty", label: "Faculty" },
            { key: "students", label: "Students" },
            { key: "sections", label: "Sections" },
            { key: "subjects", label: "Subjects" },
            { key: "atrisk", label: "At-Risk (failing)" },
            { key: "compare", label: "Term Comparison" },
        ],
        onClick: ({ key }) => handleExport(key),
    };

    /* ── Print / PDF report ─────────────────────────────────────────────────── */
    const handlePrint = () => window.print();

    /* ── Table columns ────────────────────────────────────────────────────── */
    const classroomColumns = [
        { title: "Class / Subject", key: "cls", render: (_, r) => (<Space direction="vertical" size={2}><Space><BookOutlined style={{ color: "var(--brand-400)" }} /><Text strong style={{ color: "var(--text-body)" }}>{r.class_name}</Text><Chip color="gray">§ {r.section}</Chip></Space><Space size={4}><Text style={{ fontSize: 12, color: "var(--text-muted)" }}>{r.subject_name}</Text>{r.subject_code && <Chip color="blue">{r.subject_code}</Chip>}</Space></Space>) },
        { title: "Faculty", key: "fac", render: (_, r) => (<Space><UserAvatar imageUrl={r.faculty_image ? `${PROFILE}${r.faculty_image}` : null} /><Text style={{ color: "var(--text-body)" }}>{r.faculty_name || "—"}</Text></Space>) },
        { title: "Schedule", key: "sch", render: (_, r) => (<Space direction="vertical" size={0}><Text style={{ fontSize: 12, color: "var(--text-muted)" }}><ClockCircleOutlined style={{ marginRight: 4 }} />{r.day} · {r.time_in}–{r.time_out}</Text><Text style={{ fontSize: 12, color: "var(--text-muted)" }}>Room: {r.room}</Text></Space>) },
        { title: "Enrolled", dataIndex: "student_count", key: "n", width: 80, align: "center", render: (n) => <Chip color="blue">{n}</Chip> },
        { title: "Avg Rating", dataIndex: "avg_rating", key: "avg", width: 100, align: "center", render: gradeChip },
        {
            title: "Pass / Fail", key: "pf", width: 180,
            render: (_, r) => {
                const total = r.student_count || 0;
                const pct = total ? Math.round((r.pass_count / total) * 100) : 0;
                return (<Space direction="vertical" size={4} style={{ width: "100%" }}>
                    <Space size={6}><Chip color="green"><CheckCircleOutlined style={{ marginRight: 3 }} />{r.pass_count}</Chip><Chip color="red"><CloseCircleOutlined style={{ marginRight: 3 }} />{r.fail_count}</Chip><Chip color="gray">{r.student_count - r.graded_count} pending</Chip></Space>
                    {total > 0 && <Progress percent={pct} size="small" strokeColor={pct >= 80 ? "#22c55e" : pct >= 60 ? "#f59e0b" : "#ef4444"} format={(p) => `${p}%`} style={{ marginBottom: 0 }} />}
                </Space>);
            },
        },
        { title: "Status", dataIndex: "status", key: "s", width: 80, align: "center", render: (s) => <Chip color={s === "active" ? "green" : "gray"}>{s === "active" ? "Active" : "Locked"}</Chip> },
        // stopPropagation on both: the row itself opens the Class Summary, so
        // without it a button click would also trigger the row handler and open
        // two drawers at once.
        { title: "", key: "act", width: 250, align: "center", render: (_, r) => (
            <Space size={6}>
                <Tooltip title="View class summary">
                    <Button size="small" icon={<EyeOutlined />} onClick={(e) => { e.stopPropagation(); setScheduleRow(r); }}>View</Button>
                </Tooltip>
                <Tooltip title="Assign learners to this class">
                    <Button size="small" type="primary" ghost icon={<UsergroupAddOutlined />} onClick={(e) => { e.stopPropagation(); setRosterRow(r); }}>Assign</Button>
                </Tooltip>
                <Tooltip title="Edit / reassign instructor">
                    <Button size="small" icon={<EditOutlined />} onClick={(e) => { e.stopPropagation(); openEditClassroom(r); }}>Edit</Button>
                </Tooltip>
            </Space>
        ) },
    ];

    const failedColumns = [
        { title: "Student", key: "st", render: (_, r) => (<Space><UserAvatar imageUrl={r.image ? `${PROFILE}${r.image}` : null} /><Space direction="vertical" size={0}><Text strong style={{ color: "var(--text-body)" }}>{r.name}</Text><Text style={{ fontSize: 11, color: "var(--text-muted)" }}>{r.student_id}</Text></Space></Space>) },
        { title: "Section", dataIndex: "section", key: "d" },
        { title: "Subject", key: "sub", render: (_, r) => (<Space direction="vertical" size={2}><Text style={{ color: "var(--text-body)" }}>{r.subject_name}</Text>{r.subject_code && <Chip color="blue">{r.subject_code}</Chip>}</Space>) },
        { title: "Class", key: "cls", render: (_, r) => (<Space direction="vertical" size={0}><Text style={{ color: "var(--text-body)" }}>{r.class_name}</Text><Text style={{ fontSize: 11, color: "var(--text-muted)" }}>{r.faculty_name}</Text></Space>) },
        { title: "1st Quarter", dataIndex: "q1_grade", key: "mt", width: 100, align: "center", render: gradeChip },
        { title: "Final",   dataIndex: "final",   key: "fn", width: 90, align: "center", render: gradeChip },
        { title: "Rating",  dataIndex: "final_grade", key: "fr", width: 90, align: "center", render: gradeChip },
    ];

    const studentStatus = (r) => {
        if (r.avg == null) return <Chip color="gray">No grades</Chip>;
        if (r.failCount > 0 || r.avg < PASSING_GRADE) return <Chip color="red"><WarningOutlined style={{ marginRight: 3 }} />At Risk</Chip>;
        if (r.avg <= 1.5) return <Chip color="violet"><CrownOutlined style={{ marginRight: 3 }} />Excellent</Chip>;
        return <Chip color="green"><CheckCircleOutlined style={{ marginRight: 3 }} />Passing</Chip>;
    };

    const studentColumns = [
        { title: "Student", key: "s", render: (_, r) => (<Space><UserAvatar imageUrl={r.image ? `${PROFILE}${r.image}` : null} /><Space direction="vertical" size={0}><Text strong style={{ color: "var(--text-body)" }}>{r.name}</Text><Text style={{ fontSize: 11, color: "var(--text-muted)" }}>{r.student_id || "—"}</Text></Space></Space>) },
        { title: "Grade Level", dataIndex: "gradeLevel", key: "c", responsive: ["lg"], render: (c) => c || <Text type="secondary">—</Text> },
        { title: "Section", dataIndex: "section", key: "d", responsive: ["md"] },
        { title: "Subjects", dataIndex: "subjects", key: "sub", width: 90, align: "center", sorter: (a, b) => a.subjects - b.subjects, render: (n) => <Chip color="violet">{n}</Chip> },
        { title: "Graded", key: "g", width: 100, align: "center", sorter: (a, b) => a.gradedCount - b.gradedCount, render: (_, r) => <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>{r.gradedCount}/{r.subjects}</Text> },
        { title: "Avg Rating", dataIndex: "avg", key: "avg", width: 100, align: "center", sorter: (a, b) => (a.avg ?? 99) - (b.avg ?? 99), render: gradeChip },
        { title: "Failed", dataIndex: "failCount", key: "fl", width: 86, align: "center", sorter: (a, b) => a.failCount - b.failCount, render: (n) => n > 0 ? <Chip color="red">{n}</Chip> : <Chip color="gray">0</Chip> },
        { title: "Status", key: "st", width: 120, align: "center", render: (_, r) => studentStatus(r) },
    ];

    const facultyColumns = [
        { title: "Faculty", key: "f", render: (_, r) => (<Space><UserAvatar imageUrl={r.image ? `${PROFILE}${r.image}` : null} /><Space direction="vertical" size={0}><Text strong style={{ color: "var(--text-body)" }}>{r.name}</Text><Text style={{ fontSize: 11, color: "var(--text-muted)" }}>{r.email || "—"}{r.phone ? ` · ${r.phone}` : ""}</Text></Space></Space>) },
        { title: "Classes", dataIndex: "classCount", key: "cl", width: 86, align: "center", sorter: (a, b) => a.classCount - b.classCount, render: (n) => <Chip color="blue">{n}</Chip> },
        { title: "Students", dataIndex: "studentCount", key: "stu", width: 96, align: "center", sorter: (a, b) => a.studentCount - b.studentCount, render: (n) => <Chip color="cyan">{n}</Chip> },
        {
            title: "Grading Progress", key: "gp", width: 200,
            sorter: (a, b) => (a.totalEnr ? a.gradedEnr / a.totalEnr : 0) - (b.totalEnr ? b.gradedEnr / b.totalEnr : 0),
            render: (_, r) => {
                if (!r.totalEnr) return <Text type="secondary" style={{ fontSize: 12 }}>No enrollments</Text>;
                const pct = Math.round((r.gradedEnr / r.totalEnr) * 100);
                return (
                    <Space direction="vertical" size={2} style={{ width: "100%" }}>
                        <Text style={{ fontSize: 11, color: "var(--text-muted)" }}>{r.gradedEnr}/{r.totalEnr} graded{r.pendingEnr > 0 ? ` · ${r.pendingEnr} pending` : ""}</Text>
                        <Progress percent={pct} size="small" strokeColor={pct === 100 ? "#22c55e" : pct >= 50 ? "#f59e0b" : "#ef4444"} style={{ marginBottom: 0 }} />
                    </Space>
                );
            },
        },
        { title: "Pass Rate", dataIndex: "passRate", key: "pr", width: 100, align: "center", sorter: (a, b) => (a.passRate ?? -1) - (b.passRate ?? -1), render: (p) => p == null ? <Chip color="gray">—</Chip> : <Chip color={p >= 80 ? "green" : p >= 60 ? "orange" : "red"}>{p}%</Chip> },
        { title: "Avg Rating", dataIndex: "avgRating", key: "ar", width: 100, align: "center", sorter: (a, b) => (a.avgRating ?? 99) - (b.avgRating ?? 99), render: gradeChip },
    ];

    const deptColumns = [
        { title: "Section", key: "d", render: (_, r) => (<Space direction="vertical" size={0}><Text strong style={{ color: "var(--text-body)" }}>{r.name}</Text><Text style={{ fontSize: 11, color: "var(--text-muted)" }}>{r.gradeLevel}</Text></Space>) },
        { title: "Students", dataIndex: "students", key: "s", width: 96, align: "center", sorter: (a, b) => a.students - b.students, render: (n) => <Chip color="green">{n}</Chip> },
        { title: "Classes", dataIndex: "classes", key: "c", width: 90, align: "center", sorter: (a, b) => a.classes - b.classes, render: (n) => <Chip color="blue">{n}</Chip> },
        { title: "Faculty", dataIndex: "faculty", key: "f", width: 90, align: "center", sorter: (a, b) => a.faculty - b.faculty, render: (n) => <Chip color="violet">{n}</Chip> },
        {
            title: "Grading", key: "g", width: 180,
            sorter: (a, b) => (a.total ? a.graded / a.total : 0) - (b.total ? b.graded / b.total : 0),
            render: (_, r) => {
                if (!r.total) return <Text type="secondary" style={{ fontSize: 12 }}>—</Text>;
                const pct = Math.round((r.graded / r.total) * 100);
                return (<Space direction="vertical" size={2} style={{ width: "100%" }}><Text style={{ fontSize: 11, color: "var(--text-muted)" }}>{r.graded}/{r.total} graded</Text><Progress percent={pct} size="small" strokeColor={pct === 100 ? "#22c55e" : pct >= 50 ? "#f59e0b" : "#ef4444"} style={{ marginBottom: 0 }} /></Space>);
            },
        },
        { title: "Pass Rate", dataIndex: "passRate", key: "pr", width: 100, align: "center", sorter: (a, b) => (a.passRate ?? -1) - (b.passRate ?? -1), render: (p) => p == null ? <Chip color="gray">—</Chip> : <Chip color={p >= 80 ? "green" : p >= 60 ? "orange" : "red"}>{p}%</Chip> },
        { title: "Avg Rating", dataIndex: "avgRating", key: "ar", width: 100, align: "center", sorter: (a, b) => (a.avgRating ?? 99) - (b.avgRating ?? 99), render: gradeChip },
    ];

    /* ── Faculty Grading Watch (shared by Overview masonry + Faculty tab) ─── */
    const gradingWatchPanel = (
        <Card className="panel-card ov-insight-card" bordered={false}
            title={<span><ClockCircleOutlined /> Faculty Grading Watch</span>}
            extra={<Chip color={gradingWatch.length ? "orange" : "green"}>{gradingWatch.length ? `${gradingWatch.length} behind` : "All caught up"}</Chip>}
        >
            {gradingWatch.length === 0
                ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Every faculty has submitted all grades" style={{ padding: "20px 0" }} />
                : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {gradingWatch.map((f) => {
                            const pct = f.totalEnr ? Math.round((f.gradedEnr / f.totalEnr) * 100) : 0;
                            return (
                                <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <UserAvatar size={36} imageUrl={f.image ? `${PROFILE}${f.image}` : undefined} />
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                                            <Text strong style={{ fontSize: 12.5, color: "var(--text-body)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{f.name}</Text>
                                            <Text style={{ fontSize: 11, color: "var(--text-muted)", whiteSpace: "nowrap" }}>{f.classCount} class{f.classCount === 1 ? "" : "es"}</Text>
                                        </div>
                                        <Progress percent={pct} size="small" strokeColor={pct >= 50 ? "#f59e0b" : "#ef4444"} style={{ marginBottom: 0 }} format={(p) => `${p}%`} />
                                    </div>
                                    <Chip color="orange">{f.pendingEnr} pending</Chip>
                                </div>
                            );
                        })}
                    </div>
                )
            }
        </Card>
    );

    const subjectColumns = [
        { title: "Subject", key: "s", render: (_, r) => (<Space direction="vertical" size={2}><Text strong style={{ color: "var(--text-body)" }}>{r.name}</Text>{r.code && <Chip color="blue">{r.code}</Chip>}</Space>) },
        { title: "Classes", dataIndex: "classes", key: "c", width: 90, align: "center", sorter: (a, b) => a.classes - b.classes, render: (n) => <Chip color="blue">{n}</Chip> },
        { title: "Faculty", dataIndex: "faculty", key: "f", width: 90, align: "center", sorter: (a, b) => a.faculty - b.faculty, render: (n) => <Chip color="violet">{n}</Chip> },
        { title: "Students", dataIndex: "students", key: "st", width: 96, align: "center", sorter: (a, b) => a.students - b.students, render: (n) => <Chip color="cyan">{n}</Chip> },
        {
            title: "Grading", key: "g", width: 180,
            sorter: (a, b) => (a.total ? a.graded / a.total : 0) - (b.total ? b.graded / b.total : 0),
            render: (_, r) => {
                if (!r.total) return <Text type="secondary" style={{ fontSize: 12 }}>—</Text>;
                const pct = Math.round((r.graded / r.total) * 100);
                return (<Space direction="vertical" size={2} style={{ width: "100%" }}><Text style={{ fontSize: 11, color: "var(--text-muted)" }}>{r.graded}/{r.total} graded</Text><Progress percent={pct} size="small" strokeColor={pct === 100 ? "#22c55e" : pct >= 50 ? "#f59e0b" : "#ef4444"} style={{ marginBottom: 0 }} /></Space>);
            },
        },
        { title: "Pass Rate", dataIndex: "passRate", key: "pr", width: 100, align: "center", sorter: (a, b) => (a.passRate ?? -1) - (b.passRate ?? -1), render: (p) => p == null ? <Chip color="gray">—</Chip> : <Chip color={p >= 80 ? "green" : p >= 60 ? "orange" : "red"}>{p}%</Chip> },
        { title: "Failed", dataIndex: "fail", key: "fl", width: 86, align: "center", sorter: (a, b) => a.fail - b.fail, render: (n) => n > 0 ? <Chip color="red">{n}</Chip> : <Chip color="gray">0</Chip> },
        { title: "Avg Rating", dataIndex: "avgRating", key: "ar", width: 100, align: "center", sorter: (a, b) => (a.avgRating ?? 99) - (b.avgRating ?? 99), render: gradeChip },
    ];

    const insightsTab = (
        <div className="ov-masonry">

            {/* Grade Breakdown donut */}
            <div className="ov-masonry__item">
                <Card className="panel-card ov-insight-card" bordered={false}
                    title={<span><PieChartOutlined /> Grade Breakdown</span>}
                    extra={<Chip color="blue">{stats.gradedEnr} graded</Chip>}
                >
                    {stats.gradedEnr === 0
                        ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No grades submitted yet" />
                        : <SYDonut
                            segments={[
                                { label: "Passed",  value: stats.passedEnr,  color: "#22c55e" },
                                { label: "Failed",  value: stats.failedEnr,  color: "#ef4444" },
                                { label: "Pending", value: stats.pendingEnr, color: "#94a3b8" },
                            ]}
                            total={filteredEnrollments.length}
                            centerLabel="Total"
                            subLabel={`${stats.passRate}% pass`}
                        />
                    }
                </Card>
            </div>

            {/* Pass Rate gauge */}
            <div className="ov-masonry__item">
                <Card className="panel-card ov-insight-card" bordered={false}
                    title={<span><FireOutlined style={{ color: passColor }} /> Pass Rate</span>}
                    extra={quarterChip(quarter)}
                >
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, paddingTop: 8 }}>
                        <Progress type="dashboard" percent={stats.passRate} size={160}
                            strokeColor={passColor} trailColor="rgba(148,163,184,0.18)"
                            format={(p) => (
                                <span>
                                    <span style={{ fontSize: 30, fontWeight: 800, color: passColor, display: "block" }}>{p}%</span>
                                    <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{stats.gradedEnr} graded</span>
                                </span>
                            )}
                        />
                        <Space wrap style={{ justifyContent: "center" }}>
                            <Chip color="green"><CheckCircleOutlined style={{ marginRight: 3 }} />{stats.passedEnr} passed</Chip>
                            <Chip color="red"><CloseCircleOutlined style={{ marginRight: 3 }} />{stats.failedEnr} failed</Chip>
                            <Chip color="gray">{stats.pendingEnr} pending</Chip>
                        </Space>
                    </div>
                </Card>
            </div>

            {/* Subject Performance bars */}
            <div className="ov-masonry__item">
                <Card className="panel-card ov-insight-card" bordered={false}
                    title={<span><RiseOutlined /> Subject Performance</span>}
                    extra={<Chip color="gray">{subjectPerf.length} subjects · passing students</Chip>}
                >
                    {subjectPerf.length === 0
                        ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No grade data yet" />
                        : <SYVBars data={subjectPerf} height={130} />
                    }
                </Card>
            </div>

            {/* Grade Distribution histogram */}
            <div className="ov-masonry__item">
                <Card className="panel-card ov-insight-card" bordered={false}
                    title={<span><BarChartOutlined /> Grade Distribution</span>}
                    extra={<Chip color="gray">{stats.gradedEnr} graded</Chip>}
                >
                    {stats.gradedEnr === 0
                        ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No grade data yet" />
                        : <SYVBars data={gradeHistogram} height={130} />
                    }
                </Card>
            </div>

            {/* Enrollment by Department bars */}
            <div className="ov-masonry__item">
                <Card className="panel-card ov-insight-card" bordered={false}
                    title={<span><ApartmentOutlined /> Enrollment by Department</span>}
                    extra={<Chip color="cyan">{sectionRollup.length} dept{sectionRollup.length === 1 ? "" : "s"}</Chip>}
                >
                    {sectionRollup.length === 0
                        ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No enrollment data yet" />
                        : <SYVBars
                            height={130}
                            data={sectionRollup.slice(0, 8).map((d) => ({
                                label: (d.name || "—").length > 9 ? `${d.name.slice(0, 8)}…` : d.name,
                                value: d.students,
                                color: "linear-gradient(180deg,#06b6d4,#3b82f6)",
                            }))}
                        />
                    }
                </Card>
            </div>

            {/* Top Students */}
            <div className="ov-masonry__item">
                <Card className="panel-card" bordered={false}
                    title={<span><CrownOutlined /> Top Students</span>}
                    extra={<Chip color="violet">Lowest rating = best</Chip>}
                >
                    {topStudents.length === 0
                        ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No grade data yet"><Text type="secondary" style={{ fontSize: 13 }}>Grades appear once academic records are submitted.</Text></Empty>
                        : <div className="overview-leaderboard">{topStudents.map((s, i) => <LeaderRow key={s.id} student={s} rank={i + 1} mode="top" />)}</div>
                    }
                </Card>
            </div>

            {/* Needs Attention */}
            <div className="ov-masonry__item">
                <Card className="panel-card" bordered={false}
                    title={<span><AlertOutlined /> Needs Attention</span>}
                    extra={<Chip color="red">Highest rating / failing</Chip>}
                >
                    {needsAttention.length === 0
                        ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="All graded students are passing" style={{ padding: "20px 0" }} />
                        : <div className="overview-leaderboard">{needsAttention.map((s, i) => <LeaderRow key={s.id} student={s} rank={i + 1} mode="alert" />)}</div>
                    }
                </Card>
            </div>

            {/* Faculty Grading Watch (shared panel) */}
            <div className="ov-masonry__item">
                {gradingWatchPanel}
            </div>

            {/* Recent Activity */}
            <div className="ov-masonry__item">
                <Card className="panel-card ov-activity-card" bordered={false}
                    title={<span><ClockCircleOutlined /> Recent Activity</span>}
                    extra={<Text type="secondary" style={{ fontSize: 12 }}>Grade & class status</Text>}
                >
                    {activityFeed.length === 0
                        ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No activity yet" />
                        : <div className="ov-activity">{activityFeed.map((a) => <ActivityRow key={a.id} item={a} />)}</div>
                    }
                </Card>
            </div>

        </div>
    );

    /* ── Health banner (Overview) ─────────────────────────────────────────── */
    const healthBanner = (
        <Card className="ov-health-banner" bordered={false} style={{ marginBottom: 16 }}>
            <Row gutter={[16, 16]} align="middle">
                <Col xs={24} md={7} lg={6}>
                    <div className="ov-health-banner__score">
                        <Progress type="dashboard" percent={healthScore} size={120}
                            strokeColor={{ "0%": "#3b82f6", "100%": healthColor }}
                            format={(p) => <div className="ov-health-banner__score-inner"><strong>{p}</strong><span>Health</span></div>}
                        />
                    </div>
                </Col>
                <Col xs={24} md={17} lg={18}>
                    <div className="ov-health-banner__copy">
                        <div className="ov-health-banner__eyebrow"><ThunderboltOutlined /> Academic Health Score</div>
                        <Title level={4} style={{ margin: "4px 0 6px" }}>
                            {healthScore >= 80 ? "This quarter is performing well" : healthScore >= 60 ? "Keeping a steady pace" : "Needs immediate attention"}
                        </Title>
                        <Paragraph type="secondary" style={{ marginBottom: 14 }}>
                            Composite of pass rate, average rating, and classroom coverage. Philippine scale: 1.0 (Excellent) → 3.0 (Passing) → 5.0 (Failed).
                        </Paragraph>
                        <Row gutter={[12, 12]} className="ov-health-banner__metrics">
                            <Col xs={12} sm={8}><div className="ov-health-metric"><span><CheckCircleOutlined /> Pass Rate</span><strong>{stats.passRate}%</strong><Progress percent={stats.passRate} showInfo={false} size="small" strokeColor={passColor} /></div></Col>
                            <Col xs={12} sm={8}><div className="ov-health-metric"><span><RiseOutlined /> Avg Rating</span><strong>{stats.avgRating ?? "—"}</strong><Progress percent={stats.avgRating ? Math.round(Math.max(0, ((PASSING_GRADE - stats.avgRating) / PASSING_GRADE)) * 100) : 0} showInfo={false} size="small" strokeColor="#6366f1" /></div></Col>
                            <Col xs={24} sm={8}><div className="ov-health-metric"><span><BookOutlined /> Graded</span><strong>{stats.gradedEnr} / {filteredEnrollments.length}</strong><Progress percent={filteredEnrollments.length ? Math.round((stats.gradedEnr / filteredEnrollments.length) * 100) : 0} showInfo={false} size="small" strokeColor="#f59e0b" /></div></Col>
                        </Row>
                    </div>
                </Col>
            </Row>
        </Card>
    );

    /* ── Section bodies ────────────────────────────────────────────────────── */
    const emptyClassCTA = (
        <Card className="panel-card sy-empty-cta" bordered={false}>
            <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                    <Space direction="vertical" size={2}>
                        <Text strong style={{ color: "var(--text-body)" }}>No classes scheduled yet</Text>
                        <Text type="secondary" style={{ fontSize: 13 }}>
                            Create the first classroom for this school year to start tracking grades and insights.
                        </Text>
                    </Space>
                }
            >
                <Button type="primary" icon={<PlusOutlined />} onClick={openCreateClassroom}>New Classroom</Button>
            </Empty>
        </Card>
    );

    const overviewSection = stats.classrooms === 0
        ? <>{emptyClassCTA}</>
        : <>{healthBanner}{insightsTab}</>;

    const classesSection = (
        <Card className="panel-card" bordered={false}
            title={<span><FieldTimeOutlined /> Classes</span>}
            extra={
                <Space wrap>
                    <Chip color="blue">{stats.classrooms} classes</Chip>
                    <Button size="small" icon={<DownloadOutlined />} onClick={() => handleExport("schedules")}>
                        Export
                    </Button>
                    <Button type="primary" size="small" icon={<PlusOutlined />} onClick={openCreateClassroom}>
                        New
                    </Button>
                </Space>
            }
        >
            {classroomRows.length === 0 ? (
                <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="No classes in this view"
                    style={{ padding: "32px 0" }}
                />
            ) : (
                <Table
                    loading={isFetching}
                    pagination={{ pageSize: 15, showSizeChanger: false }}
                    columns={classroomColumns}
                    dataSource={classroomRows}
                    rowKey="id"
                    className="data-list"
                    scroll={{ x: "max-content" }}
                    onRow={(row) => ({ onClick: () => setScheduleRow(row) })}
                />
            )}
        </Card>
    );

    const facultySection = (
        <div className="sy-stack">
            <div className="app-page-stats app-page-stats--five">
                <div className="app-page-stat app-page-stat--violet"><UserOutlined /><div><strong>{stats.faculty}</strong><span>Faculty</span></div></div>
                <div className="app-page-stat app-page-stat--green"><CheckCircleOutlined /><div><strong>{facultyMonitor.avgPass ?? "—"}{facultyMonitor.avgPass != null ? "%" : ""}</strong><span>Avg Pass Rate</span></div></div>
                <div className="app-page-stat app-page-stat--amber"><RiseOutlined /><div><strong>{facultyMonitor.avgRating ?? "—"}</strong><span>Avg Rating</span></div></div>
                <div className="app-page-stat app-page-stat--red"><ClockCircleOutlined /><div><strong>{facultyMonitor.behind}</strong><span>Behind Grading</span></div></div>
                <div className="app-page-stat app-page-stat--blue"><CheckCircleOutlined /><div><strong>{facultyMonitor.caughtUp}</strong><span>Caught Up</span></div></div>
            </div>
            <Row gutter={[16, 16]}>
                <Col xs={24} lg={12}>{gradingWatchPanel}</Col>
                <Col xs={24} lg={12}>
                    <Card className="panel-card ov-insight-card" bordered={false}
                        title={<span><BarChartOutlined /> Teaching Load</span>}
                        extra={<Chip color="blue">classes / faculty</Chip>}
                    >
                        {facultyRows.filter((f) => f.classCount > 0).length === 0
                            ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No assigned classes yet" />
                            : <SYVBars
                                height={130}
                                data={[...facultyRows]
                                    .filter((f) => f.classCount > 0)
                                    .sort((a, b) => b.classCount - a.classCount)
                                    .slice(0, 8)
                                    .map((f) => ({ label: (f.name || "—").split(" ")[0], value: f.classCount }))}
                            />
                        }
                    </Card>
                </Col>
            </Row>
            <Card className="panel-card" bordered={false}
                title={<span><UserOutlined /> Faculty Performance</span>}
                extra={<Space><Chip color="violet">{stats.faculty} faculty</Chip><Button size="small" icon={<DownloadOutlined />} onClick={() => handleExport("faculty")}>Export</Button></Space>}
            >
                <Table loading={isFetching} pagination={{ pageSize: 12, showSizeChanger: false }} columns={facultyColumns} dataSource={facultyRows} className="data-list" scroll={{ x: "max-content" }} />
            </Card>
        </div>
    );

    const sectionsSection = (
        <div className="sy-stack">
            <div className="app-page-stats app-page-stats--five">
                <div className="app-page-stat app-page-stat--cyan"><ApartmentOutlined /><div><strong>{sectionRollup.length}</strong><span>Departments</span></div></div>
                <div className="app-page-stat app-page-stat--green"><TeamOutlined /><div><strong>{stats.students}</strong><span>Students</span></div></div>
                <div className="app-page-stat app-page-stat--blue"><BookOutlined /><div><strong>{stats.classrooms}</strong><span>Classes</span></div></div>
                <div className="app-page-stat app-page-stat--violet"><UserOutlined /><div><strong>{stats.faculty}</strong><span>Faculty</span></div></div>
                <div className="app-page-stat app-page-stat--amber"><RiseOutlined /><div><strong>{stats.avgRating ?? "—"}</strong><span>Avg Rating</span></div></div>
            </div>
            <Card className="panel-card" bordered={false}
                title={<span><ApartmentOutlined /> Department Roll-up</span>}
                extra={<Space><Chip color="cyan">{sectionRollup.length} sections</Chip><Button size="small" icon={<DownloadOutlined />} onClick={() => handleExport("sections")}>Export</Button></Space>}
            >
                {sectionRollup.length === 0
                    ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No section data in this view" style={{ padding: "32px 0" }} />
                    : <Table loading={isFetching} pagination={{ pageSize: 15, showSizeChanger: false }} columns={deptColumns} dataSource={sectionRollup} className="data-list" scroll={{ x: "max-content" }} />}
            </Card>
        </div>
    );

    const subjectsSection = (
        <div className="sy-stack">
            <div className="app-page-stats app-page-stats--five">
                <div className="app-page-stat app-page-stat--cyan"><BankOutlined /><div><strong>{subjectRows.length}</strong><span>Subjects</span></div></div>
                <div className="app-page-stat app-page-stat--green"><TrophyOutlined /><div><strong>{subjectMonitor.best ? (subjectMonitor.best.code || subjectMonitor.best.name) : "—"}</strong><span>Best Avg{subjectMonitor.best ? ` · ${subjectMonitor.best.avgRating}` : ""}</span></div></div>
                <div className="app-page-stat app-page-stat--red"><WarningOutlined /><div><strong>{subjectMonitor.toughest ? (subjectMonitor.toughest.code || subjectMonitor.toughest.name) : "—"}</strong><span>Most Failures{subjectMonitor.toughest ? ` · ${subjectMonitor.toughest.fail}` : ""}</span></div></div>
                <div className="app-page-stat app-page-stat--amber"><CloseCircleOutlined /><div><strong>{subjectMonitor.failing}</strong><span>Failing Records</span></div></div>
                <div className="app-page-stat app-page-stat--violet"><RiseOutlined /><div><strong>{stats.avgRating ?? "—"}</strong><span>Overall Avg</span></div></div>
            </div>
            <Card className="panel-card ov-insight-card" bordered={false}
                title={<span><RiseOutlined /> Passing Students per Subject</span>}
                extra={<Chip color="gray">{subjectPerf.length} subjects</Chip>}
            >
                {subjectPerf.length === 0
                    ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No grade data yet" />
                    : <SYVBars data={subjectPerf} height={130} />}
            </Card>
            <Card className="panel-card" bordered={false}
                title={<span><BankOutlined /> Subject Performance</span>}
                extra={<Space><Chip color="cyan">{subjectRows.length} subjects</Chip><Button size="small" icon={<DownloadOutlined />} onClick={() => handleExport("subjects")}>Export</Button></Space>}
            >
                {subjectRows.length === 0
                    ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No subject data in this view" style={{ padding: "32px 0" }} />
                    : <Table loading={isFetching} pagination={{ pageSize: 15, showSizeChanger: false }} columns={subjectColumns} dataSource={subjectRows} className="data-list" scroll={{ x: "max-content" }} />}
            </Card>
        </div>
    );

    const compareSection = (
        <div className="sy-stack">
            {quarterComparison.count === 0 ? (
                <Card className="panel-card" bordered={false}>
                    <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description={
                            <Space direction="vertical" size={2}>
                                <Text strong style={{ color: "var(--text-body)" }}>No comparable grades yet</Text>
                                <Text type="secondary" style={{ fontSize: 13 }}>
                                    Both a 1st and 3rd quarter grade are needed per record to compare quarters.
                                </Text>
                            </Space>
                        }
                    />
                </Card>
            ) : (
                <>
                    <div className="app-page-stats app-page-stats--five">
                        <div className="app-page-stat app-page-stat--blue"><RiseOutlined /><div><strong>{quarterComparison.midAvg ?? "—"}</strong><span>1st Quarter Avg</span></div></div>
                        <div className="app-page-stat app-page-stat--violet"><RiseOutlined /><div><strong>{quarterComparison.finAvg ?? "—"}</strong><span>3rd Quarter Avg</span></div></div>
                        <div className={`app-page-stat app-page-stat--${quarterComparison.ratingDelta > 0 ? "green" : quarterComparison.ratingDelta < 0 ? "red" : "amber"}`}>{quarterComparison.ratingDelta > 0 ? <ArrowUpOutlined /> : quarterComparison.ratingDelta < 0 ? <ArrowDownOutlined /> : <MinusOutlined />}<div><strong>{quarterComparison.ratingDelta != null ? Math.abs(quarterComparison.ratingDelta).toFixed(2) : "—"}</strong><span>Grade Δ</span></div></div>
                        <div className="app-page-stat app-page-stat--green"><CheckCircleOutlined /><div><strong>{quarterComparison.passMid} → {quarterComparison.passFin}</strong><span>Passing</span></div></div>
                        <div className="app-page-stat app-page-stat--cyan"><SwapOutlined /><div><strong>{quarterComparison.count}</strong><span>Records</span></div></div>
                    </div>
                    <Row gutter={[16, 16]}>
                        <Col xs={24} lg={12}>
                            <Card className="panel-card" bordered={false} title={<span><ArrowUpOutlined style={{ color: "#22c55e" }} /> Most Improved</span>} extra={<Chip color="green">{quarterComparison.improved.length}</Chip>}>
                                {quarterComparison.improved.length === 0
                                    ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No improvements yet" style={{ padding: "20px 0" }} />
                                    : <div className="overview-leaderboard">{quarterComparison.improved.map((s, i) => (
                                        <div key={s.id} className="overview-leaderboard__item">
                                            <UserAvatar size={40} imageUrl={s.image ? `${PROFILE}${s.image}` : undefined} />
                                            <div className="overview-leaderboard__student" style={{ flex: 1 }}>
                                                <div className="overview-leaderboard__name">{s.name}</div>
                                                <div className="overview-leaderboard__id">{s.mid.toFixed(2)} → {s.fin.toFixed(2)}</div>
                                            </div>
                                            <DeltaPill value={s.delta} />
                                        </div>
                                    ))}</div>}
                            </Card>
                        </Col>
                        <Col xs={24} lg={12}>
                            <Card className="panel-card" bordered={false} title={<span><ArrowDownOutlined style={{ color: "#ef4444" }} /> Declined</span>} extra={<Chip color="red">{quarterComparison.declined.length}</Chip>}>
                                {quarterComparison.declined.length === 0
                                    ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No declines — great!" style={{ padding: "20px 0" }} />
                                    : <div className="overview-leaderboard">{quarterComparison.declined.map((s) => (
                                        <div key={s.id} className="overview-leaderboard__item">
                                            <UserAvatar size={40} imageUrl={s.image ? `${PROFILE}${s.image}` : undefined} />
                                            <div className="overview-leaderboard__student" style={{ flex: 1 }}>
                                                <div className="overview-leaderboard__name">{s.name}</div>
                                                <div className="overview-leaderboard__id">{s.mid.toFixed(2)} → {s.fin.toFixed(2)}</div>
                                            </div>
                                            <DeltaPill value={s.delta} />
                                        </div>
                                    ))}</div>}
                            </Card>
                        </Col>
                    </Row>
                    <Card className="panel-card" bordered={false}
                        title={<span><SwapOutlined /> Subject Trend (1st → 3rd Quarter)</span>}
                        extra={<Space><Chip color="gray">{quarterComparison.subjects.length} subjects</Chip><Button size="small" icon={<DownloadOutlined />} onClick={() => handleExport("compare")}>Export</Button></Space>}
                    >
                        <Table
                            loading={isFetching}
                            pagination={false}
                            dataSource={quarterComparison.subjects.map((s, i) => ({ ...s, key: i }))}
                            className="data-list"
                            scroll={{ x: "max-content" }}
                            columns={[
                                { title: "Subject", dataIndex: "label", key: "l", render: (v) => <Text strong style={{ color: "var(--text-body)" }}>{v}</Text> },
                                { title: "Records", dataIndex: "n", key: "n", width: 90, align: "center", render: (n) => <Chip color="gray">{n}</Chip> },
                                { title: "1st Quarter", dataIndex: "midAvg", key: "m", width: 110, align: "center", render: gradeChip },
                                { title: "Final", dataIndex: "finAvg", key: "f", width: 100, align: "center", render: gradeChip },
                                { title: "Trend", dataIndex: "delta", key: "d", width: 120, align: "center", sorter: (a, b) => a.delta - b.delta, render: (v) => <DeltaPill value={v} /> },
                            ]}
                        />
                    </Card>
                </>
            )}
        </div>
    );

    const studentsSection = (
        <div className="sy-stack">
            <div className="app-page-stats app-page-stats--five">
                <div className="app-page-stat app-page-stat--green"><TeamOutlined /><div><strong>{stats.students}</strong><span>Students</span></div></div>
                <div className="app-page-stat app-page-stat--blue"><CheckCircleOutlined /><div><strong>{studentMonitor.passing}</strong><span>Passing</span></div></div>
                <div className="app-page-stat app-page-stat--violet"><CrownOutlined /><div><strong>{studentMonitor.excellent}</strong><span>Excellent</span></div></div>
                <div className="app-page-stat app-page-stat--red"><WarningOutlined /><div><strong>{studentMonitor.atRisk}</strong><span>At Risk</span></div></div>
                <div className="app-page-stat app-page-stat--amber"><ExclamationCircleOutlined /><div><strong>{studentMonitor.ungraded}</strong><span>No Grades</span></div></div>
            </div>
            <Row gutter={[16, 16]}>
                <Col xs={24} lg={12}>
                    <Card className="panel-card" bordered={false} title={<span><CrownOutlined /> Top Students</span>} extra={<Chip color="violet">Lowest rating = best</Chip>}>
                        {topStudents.length === 0
                            ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No grade data yet" />
                            : <div className="overview-leaderboard">{topStudents.map((s, i) => <LeaderRow key={s.id} student={s} rank={i + 1} mode="top" />)}</div>}
                    </Card>
                </Col>
                <Col xs={24} lg={12}>
                    <Card className="panel-card" bordered={false} title={<span><AlertOutlined /> Needs Attention</span>} extra={<Chip color="red">Failing / highest rating</Chip>}>
                        {needsAttention.length === 0
                            ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="All graded students are passing" style={{ padding: "20px 0" }} />
                            : <div className="overview-leaderboard">{needsAttention.map((s, i) => <LeaderRow key={s.id} student={s} rank={i + 1} mode="alert" />)}</div>}
                    </Card>
                </Col>
            </Row>
            <Card className="panel-card" bordered={false}
                title={<span><TeamOutlined /> Student Roster</span>}
                extra={<Space><Chip color="green">{stats.students} students</Chip><Button size="small" icon={<DownloadOutlined />} onClick={() => handleExport("students")}>Export</Button></Space>}
            >
                <Table loading={isFetching} pagination={{ pageSize: 15, showSizeChanger: false }} columns={studentColumns} dataSource={studentRows} className="data-list" scroll={{ x: "max-content" }} />
            </Card>
        </div>
    );

    const atRiskSection = (
        <div className="sy-stack">
            <div className="app-page-stats app-page-stats--five">
                <div className="app-page-stat app-page-stat--red"><WarningOutlined /><div><strong>{atRiskStudents.length}</strong><span>At-Risk Students</span></div></div>
                <div className="app-page-stat app-page-stat--amber"><CloseCircleOutlined /><div><strong>{failedRows.length}</strong><span>Failing Records</span></div></div>
                <div className="app-page-stat app-page-stat--violet"><BookOutlined /><div><strong>{atRiskStudents.reduce((s, r) => s + r.failCount, 0)}</strong><span>Failed Subjects</span></div></div>
                <div className="app-page-stat app-page-stat--blue"><TeamOutlined /><div><strong>{stats.students}</strong><span>Total Students</span></div></div>
                <div className="app-page-stat app-page-stat--green"><CheckCircleOutlined /><div><strong>{stats.passRate}%</strong><span>Pass Rate</span></div></div>
            </div>

            <Card className="panel-card" bordered={false}
                title={<span><AlertOutlined style={{ color: atRiskStudents.length ? "#ef4444" : undefined }} /> Student Watchlist</span>}
                extra={<Chip color={atRiskStudents.length ? "red" : "green"}>{atRiskStudents.length} students</Chip>}
            >
                {atRiskStudents.length === 0
                    ? <div style={{ textAlign: "center", padding: "32px 0" }}><TrophyOutlined style={{ fontSize: 44, color: "#22c55e", marginBottom: 10 }} /><Title level={5} style={{ color: "var(--text-muted)" }}>No at-risk students in this view</Title></div>
                    : (
                        <div className="sy-watchlist">
                            {atRiskStudents.map((s) => (
                                <button key={s.id} type="button" className="sy-watchlist__card" onClick={() => setStudentRow(s)}>
                                    <UserAvatar size={42} imageUrl={s.image ? `${PROFILE}${s.image}` : undefined} />
                                    <div className="sy-watchlist__body">
                                        <div className="sy-watchlist__name">{s.name}</div>
                                        <div className="sy-watchlist__meta">{s.student_id || "—"} · {s.section || "—"}</div>
                                        <div className="sy-watchlist__tags">
                                            <Chip color="red"><CloseCircleOutlined style={{ marginRight: 3 }} />{s.failCount} failing</Chip>
                                            {gradeChip(s.avg)}
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
            </Card>

            <Card className="panel-card" bordered={false}
                title={<span><WarningOutlined style={{ color: failedRows.length ? "#ef4444" : undefined }} /> Failing Grades</span>}
                extra={<Space><Chip color={failedRows.length ? "red" : "green"}>{failedRows.length} records</Chip>{failedRows.length > 0 && <Button size="small" icon={<DownloadOutlined />} onClick={() => handleExport("atrisk")}>Export</Button>}</Space>}
            >
                {failedRows.length === 0
                    ? <div style={{ textAlign: "center", padding: "48px 0" }}><TrophyOutlined style={{ fontSize: 48, color: "#22c55e", marginBottom: 12 }} /><Title level={4} style={{ color: "var(--text-muted)" }}>No failing grades in this view</Title></div>
                    : <Table loading={isFetching} pagination={{ pageSize: 15, showSizeChanger: false }} columns={failedColumns} dataSource={failedRows} className="data-list" scroll={{ x: "max-content" }} />}
            </Card>
        </div>
    );

    const NAV = [
        { key: "overview",    label: "Overview",    icon: <PieChartOutlined />,  hint: "Health & insights" },
        { key: "classrooms",  label: "Classes",     icon: <FieldTimeOutlined />, count: stats.classrooms },
        { key: "sections", label: "Sections", icon: <ApartmentOutlined />, count: sectionRollup.length },
        { key: "subjects",    label: "Subjects",    icon: <BookOutlined />,      count: subjectRows.length },
        { key: "faculty",     label: "Teachers",    icon: <UserOutlined />,      count: stats.faculty },
        { key: "students",    label: "Learners",    icon: <TeamOutlined />,      count: stats.students },
        { key: "compare",     label: "Compare",     icon: <SwapOutlined />,      hint: "1st → 3rd Quarter" },
        { key: "atrisk",      label: "At-Risk",     icon: <WarningOutlined />,   count: atRiskStudents.length, danger: true },
    ];

    const sectionBody = {
        overview:    overviewSection,
        classrooms:  classesSection,
        sections: sectionsSection,
        subjects:    subjectsSection,
        faculty:     facultySection,
        students:    studentsSection,
        compare:     compareSection,
        atrisk:      atRiskSection,
    }[section];

    /* ── RENDER ────────────────────────────────────────────────────────────── */
    return (
        <Layout breadcrumb={Breadcrumb.SY()}>
            <div className="global-page-background app-page-board">

                {/* Header */}
                <div className="app-page-header">
                    <div className="app-page-intro">
                        <Badge count={`S.Y. ${syLabel}`} className="app-page-badge" />
                        <Title level={2}>School Year Insights</Title>
                        <Space size={8} wrap>
                            <Text type="secondary">Grades, schedules and monitoring for this academic period.</Text>
                            {lastUpdated && <Text type="secondary" style={{ fontSize: 12 }}><ClockCircleOutlined style={{ marginRight: 4 }} />Updated {lastUpdated.toLocaleTimeString()}</Text>}
                        </Space>
                    </div>
                    <div className="app-page-tools">
                        <Button icon={<ArrowLeftOutlined />} onClick={() => history.push("/admin-schoolyear")}>Back</Button>
                        <Tooltip title={lastUpdated ? `Last updated ${lastUpdated.toLocaleTimeString()}` : "Refresh data"}>
                            <Button icon={<ReloadOutlined />} onClick={() => refetch()} loading={isFetching}>Refresh</Button>
                        </Tooltip>
                        <Button icon={<PrinterOutlined />} onClick={handlePrint}>Print</Button>
                        <Dropdown menu={exportMenu} trigger={["click"]}>
                            <Button icon={<FileExcelOutlined />}>Export</Button>
                        </Dropdown>
                        <Button type="primary" icon={<PlusOutlined />} onClick={openCreateClassroom}>New Classroom</Button>
                    </div>
                </div>

                {/* Period banner + filter panel */}
                <div className="syd-toolbar">
                    <div className="syd-toolbar__period">
                        <div className="syd-toolbar__period-info">
                            <span className="syd-toolbar__eyebrow"><CalendarOutlined /> Viewing period</span>
                            <div className="syd-toolbar__period-line">
                                <strong>S.Y. {syLabel}</strong>
                                {quarter && quarterChip(quarter)}
                            </div>
                            <span className="syd-toolbar__hint">The current quarter is set on the Settings page.</span>
                        </div>
                        <Button icon={<SwapOutlined />} onClick={() => history.push("/admin-schoolyear")}>
                            Change Period
                        </Button>
                    </div>

                    <div className="syd-toolbar__filters">
                        <span className="sy-filterbar__label"><FilterOutlined />Refine</span>
                        <Select allowClear placeholder="Quarter" value={reqQuarter} onChange={setReqQuarter} style={{ minWidth: 150 }}>
                            {QUARTERS.map((q) => <Option key={q.key} value={q.key}>{q.value}</Option>)}
                        </Select>
                        <Select allowClear showSearch optionFilterProp="children" placeholder="Grade Level" value={gradeLevelId} onChange={setGradeLevelId} suffixIcon={<BankOutlined />}>{(filterOpts.grade_levels ?? []).map((o) => <Option key={o.id} value={o.id}>{o.name}</Option>)}</Select>
                        <Select allowClear showSearch optionFilterProp="children" placeholder="Section"     value={sectionId}    onChange={setSectionId}>{(filterOpts.sections ?? []).map((o) => <Option key={o.id} value={o.id}>{o.name}</Option>)}</Select>
                        <Select allowClear showSearch optionFilterProp="children" placeholder="Teacher"     value={facultyId} onChange={setFacultyId} suffixIcon={<UserOutlined />}>{(filterOpts.faculties   ?? []).map((o) => <Option key={o.id} value={o.id}>{o.name}</Option>)}</Select>
                        <Select allowClear showSearch optionFilterProp="children" placeholder="Subject"    value={subjectId} onChange={setSubjectId} suffixIcon={<BookOutlined />}>{(filterOpts.subjects    ?? []).map((o) => <Option key={o.id} value={o.id}>{o.code ? `${o.code} — ${o.name}` : o.name}</Option>)}</Select>
                        {hasFilter && <Button type="link" onClick={clearFilters}>Clear all</Button>}
                    </div>

                    <div className="syd-toolbar__summary">
                        Showing <strong>{stats.classrooms}</strong> class{stats.classrooms === 1 ? "" : "es"} ·{" "}
                        <strong>{stats.students}</strong> student{stats.students === 1 ? "" : "s"} ·{" "}
                        <strong>{stats.faculty}</strong> faculty
                        {hasFilter && <Chip color="blue">filtered</Chip>}
                    </div>
                </div>

                {/* Compact KPI strip — only for sections without their own stats row */}
                {["overview", "classrooms"].includes(section) && (
                    <div className="app-page-stats app-page-stats--six">
                        <div className="app-page-stat app-page-stat--blue">  <BookOutlined />          <div><strong>{stats.classrooms}</strong><span>Classrooms</span></div></div>
                        <div className="app-page-stat app-page-stat--cyan">  <BankOutlined />          <div><strong>{stats.subjects}</strong><span>Subjects</span></div></div>
                        <div className="app-page-stat app-page-stat--violet"><UserOutlined />          <div><strong>{stats.faculty}</strong><span>Faculty</span></div></div>
                        <div className="app-page-stat app-page-stat--green"> <TeamOutlined />          <div><strong>{stats.students}</strong><span>Students</span></div></div>
                        <div className="app-page-stat app-page-stat--red">   <CloseCircleOutlined />   <div><strong>{stats.failed}</strong><span>Failed</span></div></div>
                        <div className="app-page-stat app-page-stat--amber"> <RiseOutlined />          <div><strong>{stats.avgRating ?? "—"}</strong><span>Avg Rating</span></div></div>
                    </div>
                )}

                {/* Sidebar rail + content */}
                <div className="sy-shell">
                    <nav className="sy-rail">
                        {NAV.map((n) => (
                            <button
                                key={n.key}
                                type="button"
                                className={`sy-rail__item${section === n.key ? " is-active" : ""}${n.danger && n.count ? " is-danger" : ""}`}
                                onClick={() => setSection(n.key)}
                            >
                                <span className="sy-rail__icon">{n.icon}</span>
                                <span className="sy-rail__label">
                                    {n.label}
                                    {n.hint && <small>{n.hint}</small>}
                                </span>
                                {n.count != null && <span className="sy-rail__count">{n.count}</span>}
                            </button>
                        ))}
                    </nav>

                    <div className="sy-content">
                        {sectionBody}
                    </div>
                </div>

            </div>

            <FormSYClassroom
                open={classroomFormOpen}
                onClose={() => { setClassroomFormOpen(false); setEditClassroom(null); }}
                onSubmit={handleSaveClassroom}
                submitting={savingClassroom}
                editData={editClassroom}
                syLabel={syLabel}
            />

            {/* Step two of class setup: who is in it */}
            <AssignStudentsDrawer
                open={!!rosterRow}
                classroom={rosterRow}
                onClose={() => setRosterRow(null)}
                onSaved={refetch}
            />

            {/* Class summary (opened from the class list) */}
            <ClassSummaryDrawer
                open={!!scheduleRow}
                row={scheduleRow}
                onClose={() => setScheduleRow(null)}
                onEdit={(r) => { setScheduleRow(null); openEditClassroom(r); }}
            />

            {/* Student summary (at-risk watchlist drill-in) */}
            <StudentSummaryDrawer
                open={!!studentRow}
                student={studentRow}
                rows={studentRow ? filteredEnrollments.filter((e) => e.student_db_id === studentRow.id) : []}
                onClose={() => setStudentRow(null)}
            />

            {/* Fullscreen Excel-style schedule */}
            
            {/* ── Printable report (hidden on screen, shown for window.print) ── */}
            <div className="sy-print">
                <div className="sy-print__head">
                    <h1>School Year Insights</h1>
                    <div className="sy-print__sub">{exportSubtitle}</div>
                </div>

                <table className="sy-print__kpi">
                    <tbody>
                        <tr>
                            <td><strong>{stats.classrooms}</strong><span>Classrooms</span></td>
                            <td><strong>{stats.subjects}</strong><span>Subjects</span></td>
                            <td><strong>{stats.faculty}</strong><span>Faculty</span></td>
                            <td><strong>{stats.students}</strong><span>Students</span></td>
                            <td><strong>{stats.passRate}%</strong><span>Pass Rate</span></td>
                            <td><strong>{stats.avgRating ?? "—"}</strong><span>Avg Rating</span></td>
                        </tr>
                    </tbody>
                </table>

                <div className="sy-print__grid">
                    <span>Passed: <strong>{stats.passedEnr}</strong></span>
                    <span>Failed: <strong>{stats.failedEnr}</strong></span>
                    <span>Pending: <strong>{stats.pendingEnr}</strong></span>
                    <span>Graded: <strong>{stats.gradedEnr}</strong> / {filteredEnrollments.length}</span>
                    <span>Health Score: <strong>{healthScore}</strong></span>
                </div>

                <h2>Department Roll-up</h2>
                <table className="sy-print__table">
                    <thead><tr><th>Department</th><th>College</th><th>Students</th><th>Classes</th><th>Pass %</th><th>Avg</th></tr></thead>
                    <tbody>
                        {sectionRollup.length === 0
                            ? <tr><td colSpan={6}>No data</td></tr>
                            : sectionRollup.map((d) => (
                                <tr key={d.key}><td>{d.name}</td><td>{d.gradeLevel}</td><td>{d.students}</td><td>{d.classes}</td><td>{d.passRate ?? "—"}</td><td>{d.avgRating ?? "—"}</td></tr>
                            ))}
                    </tbody>
                </table>

                <h2>Subject Performance</h2>
                <table className="sy-print__table">
                    <thead><tr><th>Subject</th><th>Code</th><th>Students</th><th>Graded</th><th>Failed</th><th>Pass %</th><th>Avg</th></tr></thead>
                    <tbody>
                        {subjectRows.length === 0
                            ? <tr><td colSpan={7}>No data</td></tr>
                            : subjectRows.map((s) => (
                                <tr key={s.key}><td>{s.name}</td><td>{s.code || "—"}</td><td>{s.students}</td><td>{s.graded}</td><td>{s.fail}</td><td>{s.passRate ?? "—"}</td><td>{s.avgRating ?? "—"}</td></tr>
                            ))}
                    </tbody>
                </table>

                <h2>Faculty Performance</h2>
                <table className="sy-print__table">
                    <thead><tr><th>Faculty</th><th>Classes</th><th>Students</th><th>Graded</th><th>Pending</th><th>Pass %</th><th>Avg</th></tr></thead>
                    <tbody>
                        {facultyRows.length === 0
                            ? <tr><td colSpan={7}>No data</td></tr>
                            : facultyRows.map((f) => (
                                <tr key={f.key}><td>{f.name}</td><td>{f.classCount}</td><td>{f.studentCount}</td><td>{f.gradedEnr}</td><td>{f.pendingEnr}</td><td>{f.passRate ?? "—"}</td><td>{f.avgRating ?? "—"}</td></tr>
                            ))}
                    </tbody>
                </table>

                <h2>At-Risk Students ({atRiskStudents.length})</h2>
                <table className="sy-print__table">
                    <thead><tr><th>Student</th><th>ID</th><th>Department</th><th>Failing</th><th>Avg</th></tr></thead>
                    <tbody>
                        {atRiskStudents.length === 0
                            ? <tr><td colSpan={5}>None — all graded students passing</td></tr>
                            : atRiskStudents.map((s) => (
                                <tr key={s.key}><td>{s.name}</td><td>{s.student_id || "—"}</td><td>{s.section || "—"}</td><td>{s.failCount}</td><td>{s.avg ?? "—"}</td></tr>
                            ))}
                    </tbody>
                </table>

                <div className="sy-print__foot">Generated {new Date().toLocaleString()} · Smart Attendance</div>
            </div>
        </Layout>
    );
};

export default React.memo(SYDetails);
