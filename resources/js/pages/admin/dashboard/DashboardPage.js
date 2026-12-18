import React, { useEffect, useMemo, useState } from "react";
import {
    Avatar,
    Badge,
    Button,
    Card,
    Empty,
    Progress,
    Skeleton,
    Space,
    Tooltip as AntTooltip,
    Typography,
    message,
} from "antd";
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    LabelList,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip as ChartTip,
    XAxis,
    YAxis,
} from "recharts";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "react-query";
import dayjs from "dayjs";
import axiosConfig from "~/utils/axiosConfig";
import { Layout, Breadcrumb } from "../../../components";
import { StudentSummaryDrawer } from "../schoolyear/ScheduleViews";
import {
    useAdminDashboardOverview,
    useAdminStudentSummary,
} from "~/hooks";
import {
    AlertOutlined,
    ApartmentOutlined,
    ArrowDownOutlined,
    ArrowUpOutlined,
    AuditOutlined,
    BankOutlined,
    BarChartOutlined,
    BookOutlined,
    CalendarOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    CloseCircleOutlined,
    FieldTimeOutlined,
    FileExcelOutlined,
    FileTextOutlined,
    FlagOutlined,
    HistoryOutlined,
    MinusOutlined,
    LineChartOutlined,
    PieChartOutlined,
    PrinterOutlined,
    ReadOutlined,
    ReloadOutlined,
    RightOutlined,
    RiseOutlined,
    TeamOutlined,
    TrophyOutlined,
    UserOutlined,
    WarningOutlined,
} from "@ant-design/icons";
import { exportWorkbook } from "~/utils/exportExcel";
import { SCHOOL } from "~/utils/school";
import "~/assets/scss/AdminDashboardPage.scss";

const { Title, Text } = Typography;

/* ── App palette (matches the portal chip / status conventions) ─────────── */
const C = {
    blue: "#3b82f6",
    green: "#22c55e",
    red: "#ef4444",
    amber: "#f59e0b",
    violet: "#8b5cf6",
    cyan: "#06b6d4",
    gray: "#94a3b8",
};

/* Grade buckets: sequential blue ramp (best → passing) + reserved red for Failed.
   Identity is carried by the axis labels, never by hue alone. */
const GRADE_RAMP = ["#1d4ed8", "#3b82f6", "#60a5fa", "#93c5fd", C.red];

/* Theme-aware recharts primitives */
const TICK = { fill: "var(--text-muted, #94a3b8)", fontSize: 11 };
const GRID = "rgba(148, 163, 184, 0.14)";
const AXIS_LINE = { stroke: "rgba(148, 163, 184, 0.25)" };
const TIP_PROPS = {
    contentStyle: {
        background: "var(--adm-tip-bg, #101a2e)",
        border: "1px solid var(--app-card-border, rgba(148,163,184,0.25))",
        borderRadius: 10,
        boxShadow: "0 10px 30px rgba(2, 6, 23, 0.35)",
        padding: "8px 12px",
    },
    labelStyle: { color: "var(--text-muted, #94a3b8)", fontWeight: 700, fontSize: 12, marginBottom: 4 },
    itemStyle: { color: "var(--text-body, #e2e8f0)", fontSize: 12, padding: 0 },
};
const BAR_CURSOR = { fill: "rgba(148, 163, 184, 0.10)" };

/* Global app chip (theme-aware) — see `.type-chip` in _app_portal.scss. */
const Chip = ({ color = "gray", children }) => (
    <span className="type-chip" style={{ "--chip-color": C[color] ?? color }}>
        <span className="type-chip__dot" />
        {children}
    </span>
);

/* Legend row under a donut / stacked chart */
const LegendRow = ({ color, label, value }) => (
    <div className="adm-legend__row">
        <span className="adm-legend__dot" style={{ background: color }} />
        {label}
        <strong>{value}</strong>
    </div>
);

/* Donut with centered figure + legend (no outside labels → always readable) */
const Donut = ({ segments, center, caption, height = 190 }) => {
    const data = segments.filter((s) => s.value > 0);
    return (
        <>
            <div className="adm-donut">
                <ResponsiveContainer width="100%" height={height}>
                    <PieChart>
                        <Pie
                            data={data.length ? data : [{ name: "None", value: 1, color: "rgba(148,163,184,0.25)" }]}
                            cx="50%"
                            cy="50%"
                            innerRadius={58}
                            outerRadius={82}
                            paddingAngle={data.length > 1 ? 3 : 0}
                            dataKey="value"
                            stroke="none"
                        >
                            {(data.length ? data : [{ color: "rgba(148,163,184,0.25)" }]).map((s, i) => (
                                <Cell key={i} fill={s.color} />
                            ))}
                        </Pie>
                        {data.length > 0 && <ChartTip {...TIP_PROPS} />}
                    </PieChart>
                </ResponsiveContainer>
                <div className="adm-donut__center">
                    <strong>{center}</strong>
                    <span>{caption}</span>
                </div>
            </div>
            <div className="adm-legend">
                {segments.map((s) => (
                    <LegendRow key={s.name} color={s.color} label={s.name} value={s.value} />
                ))}
            </div>
        </>
    );
};

/* "vs previous quarter" pill for KPI tiles */
const Delta = ({ value, unit = "", vs }) => {
    if (value == null) return null;
    const rounded = Math.round(value * 10) / 10;
    const flat = Math.abs(rounded) < 0.05;
    const up = rounded > 0;
    return (
        <AntTooltip title={vs ? `vs ${vs}` : "vs previous quarter"}>
            <em className={`adm-delta adm-delta--${flat ? "flat" : up ? "up" : "down"}`}>
                {flat ? <MinusOutlined /> : up ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
                {flat ? "same" : `${Math.abs(rounded)}${unit}`}
            </em>
        </AntTooltip>
    );
};

/* KPI tile for the top strip */
const Stat = ({ mod, icon, value, label, delta }) => (
    <div className={`app-page-stat app-page-stat--${mod}`}>
        {icon}
        <div>
            <strong>{value}{delta}</strong>
            <span>{label}</span>
        </div>
    </div>
);

/* ── Skeleton board shown while the overview loads ──────────────────────── */
const DashboardSkeleton = () => (
    <>
        <div className="app-page-stats app-page-stats--six">
            {[...Array(6)].map((_, i) => (
                <div key={i} className="app-page-stat">
                    <Skeleton.Avatar active shape="square" size={38} style={{ borderRadius: 10 }} />
                    <div style={{ flex: 1 }}>
                        <Skeleton.Input active size="small" block style={{ height: 34 }} />
                    </div>
                </div>
            ))}
        </div>
        <Card className="panel-card adm-hero-card" bordered={false}>
            <Skeleton active title paragraph={{ rows: 1 }} />
            <Skeleton.Node active style={{ width: "100%", height: 220 }}><span /></Skeleton.Node>
        </Card>
        <div className="adm-masonry">
            {[...Array(6)].map((_, i) => (
                <div key={i} className="adm-masonry__item">
                    <Card className="panel-card" bordered={false}>
                        <Skeleton active title paragraph={{ rows: i % 2 ? 3 : 5 }} />
                        {i % 3 === 0 && <Skeleton.Node active style={{ width: "100%", height: 140 }}><span /></Skeleton.Node>}
                    </Card>
                </div>
            ))}
        </div>
    </>
);

const DashboardPage = () => {
    const { data: overview, isLoading, isFetching, refetch } = useAdminDashboardOverview();
    const queryClient = useQueryClient();

    const [lastUpdated, setLastUpdated] = useState(null);
    useEffect(() => { if (!isFetching && overview) setLastUpdated(new Date()); }, [isFetching, overview]);

    // Student drill-down drawer (failing students list)
    const [studentId, setStudentId] = useState(null);
    const { data: studentSummary } = useAdminStudentSummary(studentId);


    const totals          = overview?.totals || {};
    const grades          = overview?.grades || {};
    const attendanceToday = overview?.attendance?.today || {};
    const attendanceTrend = overview?.attendance?.trend || [];
    const classwork       = overview?.classwork || {};
    const period          = overview?.period || {};

    const periodLabel = [period.sy, period.quarter].filter(Boolean).join(" · ");

    const gradeDistribution = useMemo(
        () => (overview?.grade_distribution || []).map((d, i) => ({
            name: d.label,
            students: d.value,
            fill: GRADE_RAMP[i % GRADE_RAMP.length],
        })),
        [overview],
    );

    const enrollmentByGradeLevel = useMemo(
        () => (overview?.enrollment_by_grade_level || []).map((d) => ({ name: d.label, students: d.value })),
        [overview],
    );

    const failingStudents = overview?.failing_students || [];
    const atRiskClasses   = overview?.at_risk_classes || [];
    const topFaculty      = overview?.top_faculty || [];

    const previous = overview?.previous || null;

    // Attendance heatmap: last 12 weeks, one column per week (Sun→Sat)
    const heatWeeks = useMemo(() => {
        const map = {};
        (overview?.attendance?.heatmap || []).forEach((d) => { map[d.date] = d; });
        const today = dayjs();
        const start = today.subtract(83, "day").startOf("week");
        const weeks = [];
        for (let w = start; !w.isAfter(today, "day"); w = w.add(1, "week")) {
            const days = [];
            for (let i = 0; i < 7; i++) {
                const d = w.add(i, "day");
                const key = d.format("YYYY-MM-DD");
                days.push({
                    key,
                    label: d.format("ddd, MMM D"),
                    future: d.isAfter(today, "day"),
                    rate: map[key]?.rate ?? null,
                    total: map[key]?.total ?? 0,
                });
            }
            weeks.push({ key: w.format("YYYY-MM-DD"), days });
        }
        return weeks;
    }, [overview]);
    const hasHeat = useMemo(() => heatWeeks.some((w) => w.days.some((d) => d.total > 0)), [heatWeeks]);

    const trendHasData    = attendanceTrend.some((d) => d.total > 0);
    const cwPublishedPct  = classwork.total ? Math.round((classwork.published / classwork.total) * 100) : 0;
    const cwDraftPct      = classwork.total ? Math.round((classwork.draft / classwork.total) * 100) : 0;

    /* ── Excel report (workbook, one sheet per panel) ───────────────────── */
    const handleExport = () => {
        if (!overview) { message.info("Analytics are still loading."); return; }
        const subtitle = [periodLabel || null, `Generated ${new Date().toLocaleString()}`].filter(Boolean).join("  ·  ");
        const sheets = [
            {
                name: "Summary", title: "Admin Analytics Summary", subtitle,
                rows: [
                    { Metric: "Students enrolled", Value: totals.students ?? 0 },
                    { Metric: "Faculty teaching", Value: totals.faculty ?? 0 },
                    { Metric: "Classrooms", Value: totals.classrooms ?? 0 },
                    { Metric: "Subjects", Value: totals.subjects ?? 0 },
                    { Metric: "Students graded", Value: grades.graded ?? 0 },
                    { Metric: "Passed", Value: grades.passed ?? 0 },
                    { Metric: "Failed", Value: grades.failed ?? 0 },
                    { Metric: "Pass rate %", Value: grades.pass_rate ?? 0 },
                    { Metric: "Average rating", Value: grades.avg_rating ?? "" },
                    { Metric: "Attendance today %", Value: attendanceToday.rate ?? 0 },
                    { Metric: "Classwork total", Value: classwork.total ?? 0 },
                    { Metric: "Classwork published", Value: classwork.published ?? 0 },
                    { Metric: "Classwork draft", Value: classwork.draft ?? 0 },
                ],
            },
            {
                name: "Attendance 14d", title: "Attendance Rate (Last 14 Days)", subtitle,
                rows: attendanceTrend.map((d) => ({ Day: d.label, "Rate %": d.rate, Records: d.total })),
            },
            {
                name: "Grades", title: "Grade Distribution (Final Rating)", subtitle,
                rows: gradeDistribution.map((d) => ({ Bracket: d.name, Students: d.students })),
            },
            {
                name: "Grade Levels", title: "Enrollment by Grade Level", subtitle,
                rows: enrollmentByGradeLevel.map((d) => ({ "Grade Level": d.name, Students: d.students })),
            },
            {
                name: "Failing", title: "Failing Students", subtitle,
                rows: failingStudents.map((f) => ({
                    Student: f.name, "Student ID": f.sid || "", Subject: f.subject,
                    Section: f.section || "", Faculty: f.faculty, Rating: f.rating,
                })),
            },
            {
                name: "At-Risk Classes", title: "At-Risk Classes (pass rate < 60%)", subtitle,
                rows: atRiskClasses.map((c) => ({
                    Class: c.title, Code: c.code, Faculty: c.faculty,
                    "Pass Rate %": c.pass_rate, Failing: c.failed,
                })),
            },
            {
                name: "Faculty", title: "Faculty Load & Pass Rate", subtitle,
                rows: topFaculty.map((f) => ({
                    Faculty: f.name, Classes: f.classes, Graded: f.graded, "Pass Rate %": f.pass_rate,
                })),
            },
        ];
        exportWorkbook(`Admin-Analytics${period.sy ? `-${String(period.sy).replace(/\s/g, "")}` : ""}`, sheets);
    };

    return (
        <Layout breadcrumb={Breadcrumb.Faculty(["Analytics"])}>
            <div className="global-page-background app-page-board adm-board">

                {/* ── Header ── */}
                <div className="app-page-header">
                    <div className="app-page-intro">
                        <Badge count="Live analytics" className="app-page-badge" />
                        <Title level={2}>Admin Analytics Dashboard</Title>
                        <Space size={8} wrap>
                            <Text type="secondary">
                                <CalendarOutlined style={{ marginRight: 4 }} />
                                {periodLabel || "No active period set"}
                            </Text>
                            {lastUpdated && (
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                    <ClockCircleOutlined style={{ marginRight: 4 }} />
                                    Updated {lastUpdated.toLocaleTimeString()}
                                </Text>
                            )}
                        </Space>
                    </div>
                    <div className="app-page-tools">
                        <AntTooltip title={lastUpdated ? `Last updated ${lastUpdated.toLocaleTimeString()}` : "Refresh"}>
                            <Button icon={<ReloadOutlined />} onClick={() => refetch()} loading={isFetching}>
                                Refresh
                            </Button>
                        </AntTooltip>
                        <Button icon={<PrinterOutlined />} onClick={() => window.print()}>Print</Button>
                        <Button icon={<FileExcelOutlined />} onClick={handleExport}>Export</Button>
                        <Link to="/admin-grade-approval">
                            <Button type="primary" icon={<AuditOutlined />}>Grade Approval</Button>
                        </Link>
                    </div>
                </div>

                {isLoading ? <DashboardSkeleton /> : (
                <>
                {/* ── KPI strip (deltas vs previous quarter) ── */}
                <div className="app-page-stats app-page-stats--six">
                    <Stat mod="blue"   icon={<TeamOutlined />}   value={totals.students ?? 0}   label="Students Enrolled"
                        delta={previous && <Delta value={(totals.students ?? 0) - previous.students} vs={previous.label} />} />
                    <Stat mod="violet" icon={<UserOutlined />}   value={totals.faculty ?? 0}    label="Faculty Teaching"
                        delta={previous && <Delta value={(totals.faculty ?? 0) - previous.faculty} vs={previous.label} />} />
                    <Stat mod="cyan"   icon={<BookOutlined />}   value={totals.classrooms ?? 0} label="Classrooms"
                        delta={previous && <Delta value={(totals.classrooms ?? 0) - previous.classrooms} vs={previous.label} />} />
                    <Stat mod="amber"  icon={<ReadOutlined />}   value={totals.subjects ?? 0}   label="Subjects" />
                    <Stat mod="green"  icon={<TrophyOutlined />} value={`${grades.pass_rate ?? 0}%`} label={`Pass Rate · ${grades.graded ?? 0} graded`}
                        delta={previous?.pass_rate != null && grades.graded > 0
                            ? <Delta value={(grades.pass_rate ?? 0) - previous.pass_rate} unit="pp" vs={previous.label} />
                            : null} />
                    <Stat mod="red"    icon={<FieldTimeOutlined />}
                        value={`${overview?.attendance?.period_rate ?? attendanceToday.rate ?? 0}%`}
                        label="Attendance Rate"
                        delta={previous?.attendance_rate != null && overview?.attendance?.period_rate != null
                            ? <Delta value={overview.attendance.period_rate - previous.attendance_rate} unit="pp" vs={previous.label} />
                            : null} />
                </div>

                {/* ── Hero: attendance trend ── */}
                <Card
                    className="panel-card adm-hero-card"
                    bordered={false}
                    title={<span><LineChartOutlined /> Attendance Rate — Last 14 Days</span>}
                    extra={
                        <Space wrap size={6}>
                            <Chip color="green">{attendanceToday.present ?? 0} present</Chip>
                            <Chip color="amber">{attendanceToday.late ?? 0} late</Chip>
                            <Chip color="red">{attendanceToday.absent ?? 0} absent</Chip>
                            <Chip color="blue">{attendanceToday.rate ?? 0}% today</Chip>
                        </Space>
                    }
                >
                    {trendHasData ? (
                        <ResponsiveContainer width="100%" height={240}>
                            <AreaChart data={attendanceTrend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="admAtt" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor={C.blue} stopOpacity={0.28} />
                                        <stop offset="100%" stopColor={C.blue} stopOpacity={0.02} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="label" tick={TICK} axisLine={AXIS_LINE} tickLine={false} />
                                <YAxis domain={[0, 100]} unit="%" tick={TICK} axisLine={false} tickLine={false} />
                                <ChartTip {...TIP_PROPS} cursor={{ stroke: "rgba(148,163,184,0.35)" }} />
                                <Area
                                    type="monotone"
                                    dataKey="rate"
                                    name="Attendance %"
                                    stroke={C.blue}
                                    strokeWidth={2}
                                    fill="url(#admAtt)"
                                    dot={false}
                                    activeDot={{ r: 4, strokeWidth: 0 }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    ) : (
                        <Empty description="No attendance recorded in the last 14 days" />
                    )}
                </Card>

                {/* ── Masonry board ── */}
                <div className="adm-masonry">


                    {/* Grade distribution */}
                    <div className="adm-masonry__item">
                        <Card className="panel-card" bordered={false}
                            title={<span><BarChartOutlined /> Grade Distribution</span>}
                            extra={<Chip color="blue">{grades.graded ?? 0} graded</Chip>}
                        >
                            {gradeDistribution.some((d) => d.students > 0) ? (
                                <ResponsiveContainer width="100%" height={220}>
                                    <BarChart data={gradeDistribution} margin={{ top: 18, right: 4, left: -18, bottom: 0 }}>
                                        <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
                                        <XAxis dataKey="name" tick={{ ...TICK, fontSize: 10 }} axisLine={AXIS_LINE} tickLine={false} interval={0} />
                                        <YAxis allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
                                        <ChartTip {...TIP_PROPS} cursor={BAR_CURSOR} />
                                        <Bar dataKey="students" name="Students" radius={[4, 4, 0, 0]} maxBarSize={38}>
                                            <LabelList dataKey="students" position="top" style={{ fill: "var(--text-muted, #94a3b8)", fontSize: 11, fontWeight: 700 }} />
                                            {gradeDistribution.map((d, i) => <Cell key={i} fill={d.fill} />)}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <Empty description="No grade data yet" />
                            )}
                        </Card>
                    </div>

                    {/* Pass vs Failed */}
                    <div className="adm-masonry__item">
                        <Card className="panel-card" bordered={false}
                            title={<span><PieChartOutlined /> Pass vs Failed</span>}
                            extra={<Chip color={(grades.pass_rate ?? 0) >= 75 ? "green" : "red"}>{grades.pass_rate ?? 0}% pass</Chip>}
                        >
                            {grades.graded ? (
                                <Donut
                                    segments={[
                                        { name: "Passed", value: grades.passed || 0, color: C.green },
                                        { name: "Failed", value: grades.failed || 0, color: C.red },
                                    ]}
                                    center={grades.graded}
                                    caption={`graded · avg ${grades.avg_rating ?? "—"}`}
                                />
                            ) : (
                                <Empty description="No graded students yet" />
                            )}
                        </Card>
                    </div>

                    {/* Attendance today breakdown */}
                    <div className="adm-masonry__item">
                        <Card className="panel-card" bordered={false}
                            title={<span><FieldTimeOutlined /> Attendance Today</span>}
                            extra={<Chip color="blue">{attendanceToday.total ?? 0} records</Chip>}
                        >
                            {attendanceToday.total ? (
                                <Donut
                                    segments={[
                                        { name: "Present", value: attendanceToday.present ?? 0, color: C.green },
                                        { name: "Late",    value: attendanceToday.late ?? 0,    color: C.amber },
                                        { name: "Absent",  value: attendanceToday.absent ?? 0,  color: C.red },
                                    ]}
                                    center={`${attendanceToday.rate ?? 0}%`}
                                    caption="attended today"
                                />
                            ) : (
                                <Empty description="No attendance recorded today" />
                            )}
                        </Card>
                    </div>

                    {/* Attendance heatmap (12 weeks) */}
                    <div className="adm-masonry__item">
                        <Card className="panel-card" bordered={false}
                            title={<span><CalendarOutlined /> Attendance Heatmap</span>}
                            extra={<Chip color="blue">last 12 weeks</Chip>}
                        >
                            {hasHeat ? (
                                <>
                                    <div className="adm-heatmap">
                                        <div className="adm-heatmap__days">
                                            {["", "Mon", "", "Wed", "", "Fri", ""].map((d, i) => <span key={i}>{d}</span>)}
                                        </div>
                                        <div className="adm-heatmap__weeks">
                                            {heatWeeks.map((w) => (
                                                <div className="adm-heatmap__week" key={w.key}>
                                                    {w.days.map((d) => (
                                                        <AntTooltip
                                                            key={d.key}
                                                            title={d.future ? null : d.total > 0 ? `${d.label} — ${d.rate}% of ${d.total} records` : `${d.label} — no records`}
                                                        >
                                                            <span
                                                                className={`adm-heatmap__cell${d.future ? " is-future" : ""}${d.total === 0 ? " is-empty" : ""}`}
                                                                style={d.total > 0 ? { background: `rgba(59, 130, 246, ${0.14 + 0.72 * ((d.rate ?? 0) / 100)})` } : undefined}
                                                            />
                                                        </AntTooltip>
                                                    ))}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="adm-heatmap__legend">
                                        <span>Low</span>
                                        {[0.14, 0.32, 0.5, 0.68, 0.86].map((a) => (
                                            <span key={a} className="adm-heatmap__cell" style={{ background: `rgba(59,130,246,${a})` }} />
                                        ))}
                                        <span>High attendance</span>
                                    </div>
                                </>
                            ) : (
                                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No attendance in the last 12 weeks" />
                            )}
                        </Card>
                    </div>

                    {/* Enrollment by grade level */}
                    <div className="adm-masonry__item">
                        <Card className="panel-card" bordered={false}
                            title={<span><BankOutlined /> Enrollment by Grade Level</span>}
                            extra={<Chip color="violet">{enrollmentByGradeLevel.length} grade level{enrollmentByGradeLevel.length === 1 ? "" : "s"}</Chip>}
                        >
                            {enrollmentByGradeLevel.length ? (
                                <ResponsiveContainer width="100%" height={Math.max(120, enrollmentByGradeLevel.length * 42)}>
                                    <BarChart data={enrollmentByGradeLevel} layout="vertical" margin={{ top: 0, right: 34, left: 0, bottom: 0 }}>
                                        <CartesianGrid stroke={GRID} strokeDasharray="3 3" horizontal={false} />
                                        <XAxis type="number" allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
                                        <YAxis type="category" dataKey="name" width={104} tick={{ ...TICK, fontSize: 11 }} axisLine={AXIS_LINE} tickLine={false} />
                                        <ChartTip {...TIP_PROPS} cursor={BAR_CURSOR} />
                                        <Bar dataKey="students" name="Students" fill={C.violet} radius={[0, 4, 4, 0]} barSize={16}>
                                            <LabelList dataKey="students" position="right" style={{ fill: "var(--text-muted, #94a3b8)", fontSize: 11, fontWeight: 700 }} />
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <Empty description="No enrollment data yet" />
                            )}
                        </Card>
                    </div>

                    {/* Failing students */}
                    <div className="adm-masonry__item">
                        <Card className="panel-card" bordered={false}
                            title={<span><WarningOutlined style={{ color: C.red }} /> Failing Students</span>}
                            extra={<Chip color={failingStudents.length ? "red" : "green"}>{failingStudents.length}</Chip>}
                        >
                            {failingStudents.length ? (
                                <div className="adm-list">
                                    {failingStudents.map((f, i) => (
                                        <div
                                            className="adm-list__row adm-list__row--click"
                                            key={`${f.student_id}-${i}`}
                                            role="button"
                                            tabIndex={0}
                                            onClick={() => setStudentId(f.student_id)}
                                            onKeyDown={(e) => { if (e.key === "Enter") setStudentId(f.student_id); }}
                                        >
                                            <Avatar style={{ background: "rgba(239,68,68,0.14)", color: C.red }} icon={<UserOutlined />} />
                                            <div className="adm-list__body">
                                                <strong>{f.name}</strong>
                                                <span>{f.subject}{f.section ? ` · ${f.section}` : ""} — {f.faculty}</span>
                                            </div>
                                            <div className="adm-list__aside"><Chip color="red">{f.rating}</Chip><RightOutlined style={{ fontSize: 10, color: "var(--text-muted)" }} /></div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No failing students 🎉" />
                            )}
                        </Card>
                    </div>

                    {/* At-risk classes */}
                    <div className="adm-masonry__item">
                        <Card className="panel-card" bordered={false}
                            title={<span><FileTextOutlined /> At-Risk Classes</span>}
                            extra={<Chip color={atRiskClasses.length ? "amber" : "green"}>{atRiskClasses.length}</Chip>}
                        >
                            {atRiskClasses.length ? (
                                <div className="adm-list">
                                    {atRiskClasses.map((c, i) => (
                                        <div className="adm-list__row" key={`${c.title}-${i}`}>
                                            <Avatar style={{ background: "rgba(245,158,11,0.14)", color: C.amber }} icon={<BookOutlined />} />
                                            <div className="adm-list__body">
                                                <strong>{c.title}</strong>
                                                <span>{c.code ? `${c.code} · ` : ""}{c.faculty} — {c.failed} failing</span>
                                            </div>
                                            <div className="adm-list__aside">
                                                <Chip color={c.pass_rate < 40 ? "red" : "amber"}>{c.pass_rate}%</Chip>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No at-risk classes" />
                            )}
                        </Card>
                    </div>

                    {/* Faculty load */}
                    <div className="adm-masonry__item">
                        <Card className="panel-card" bordered={false}
                            title={<span><RiseOutlined /> Faculty Load & Pass Rate</span>}
                            extra={<Chip color="violet">{topFaculty.length}</Chip>}
                        >
                            {topFaculty.length ? (
                                <div className="adm-list">
                                    {topFaculty.map((f, i) => (
                                        <div className="adm-list__row" key={`${f.name}-${i}`}>
                                            <Avatar style={{ background: "rgba(139,92,246,0.14)", color: C.violet }} icon={<UserOutlined />} />
                                            <div className="adm-list__body">
                                                <strong>{f.name}</strong>
                                                <span>{f.classes} classes · {f.graded} graded</span>
                                            </div>
                                            <div className="adm-list__aside">
                                                <Chip color={f.pass_rate >= 75 ? "green" : f.pass_rate >= 50 ? "amber" : "red"}>{f.pass_rate}%</Chip>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No faculty data yet" />
                            )}
                        </Card>
                    </div>

                    {/* Classwork pipeline */}
                    <div className="adm-masonry__item">
                        <Card className="panel-card" bordered={false}
                            title={<span><ReadOutlined /> Classwork Pipeline</span>}
                            extra={<Chip color="blue">{classwork.total ?? 0} total</Chip>}
                        >
                            {classwork.total ? (
                                <div className="adm-meter">
                                    <div className="adm-meter__row">
                                        <span><CheckCircleOutlined style={{ color: C.green, marginRight: 5 }} />Published</span>
                                        <Progress percent={cwPublishedPct} showInfo={false} size="small" strokeColor={C.green} trailColor="rgba(148,163,184,0.16)" />
                                        <strong>{classwork.published ?? 0}</strong>
                                    </div>
                                    <div className="adm-meter__row">
                                        <span><CloseCircleOutlined style={{ color: C.amber, marginRight: 5 }} />Draft</span>
                                        <Progress percent={cwDraftPct} showInfo={false} size="small" strokeColor={C.amber} trailColor="rgba(148,163,184,0.16)" />
                                        <strong>{classwork.draft ?? 0}</strong>
                                    </div>
                                </div>
                            ) : (
                                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No classwork yet" />
                            )}
                        </Card>
                    </div>


                    {/* Quick links */}
                    <div className="adm-masonry__item">
                        <Card className="panel-card" bordered={false} title={<span><ApartmentOutlined /> Quick Links</span>}>
                            <div className="adm-quick-links">
                                <Link to="/admin-students" className="adm-quick-link">
                                    <TeamOutlined />
                                    <span className="adm-quick-link__text">
                                        <strong>Students</strong>
                                        <small>Enrollment, sections &amp; learner records</small>
                                    </span>
                                    <RightOutlined />
                                </Link>
                                <Link to="/admin/attendance" className="adm-quick-link">
                                    <FieldTimeOutlined />
                                    <span className="adm-quick-link__text">
                                        <strong>Attendance</strong>
                                        <small>Daily records &amp; excuse slips</small>
                                    </span>
                                    <RightOutlined />
                                </Link>
                                <Link to="/admin-schoolyear" className="adm-quick-link">
                                    <CalendarOutlined />
                                    <span className="adm-quick-link__text">
                                        <strong>School Years</strong>
                                        <small>Periods, quarters &amp; insights</small>
                                    </span>
                                    <RightOutlined />
                                </Link>
                            </div>
                        </Card>
                    </div>

                </div>
                </>
                )}

                {/* ── Printable report (visible via window.print only) ── */}
                <div className="sy-print">
                    <div className="sy-print__head">
                        <h1>{SCHOOL.name} — Admin Analytics Report</h1>
                        <div className="sy-print__sub">
                            {[periodLabel || null, `Generated ${new Date().toLocaleString()}`].filter(Boolean).join("  ·  ")}
                        </div>
                    </div>

                    <table className="sy-print__kpi">
                        <tbody>
                            <tr>
                                <td><strong>{totals.students ?? 0}</strong><span>Students</span></td>
                                <td><strong>{totals.faculty ?? 0}</strong><span>Faculty</span></td>
                                <td><strong>{totals.classrooms ?? 0}</strong><span>Classrooms</span></td>
                                <td><strong>{totals.subjects ?? 0}</strong><span>Subjects</span></td>
                                <td><strong>{grades.pass_rate ?? 0}%</strong><span>Pass Rate</span></td>
                                <td><strong>{attendanceToday.rate ?? 0}%</strong><span>Attendance Today</span></td>
                            </tr>
                        </tbody>
                    </table>

                    <h2>Failing Students ({failingStudents.length})</h2>
                    <table className="sy-print__table">
                        <thead><tr><th>Student</th><th>Subject</th><th>Section</th><th>Faculty</th><th>Rating</th></tr></thead>
                        <tbody>
                            {failingStudents.length === 0
                                ? <tr><td colSpan={5}>None</td></tr>
                                : failingStudents.map((f, i) => (
                                    <tr key={i}><td>{f.name}</td><td>{f.subject}</td><td>{f.section || "—"}</td><td>{f.faculty}</td><td>{f.rating}</td></tr>
                                ))}
                        </tbody>
                    </table>

                    <h2>At-Risk Classes ({atRiskClasses.length})</h2>
                    <table className="sy-print__table">
                        <thead><tr><th>Class</th><th>Code</th><th>Faculty</th><th>Pass %</th><th>Failing</th></tr></thead>
                        <tbody>
                            {atRiskClasses.length === 0
                                ? <tr><td colSpan={5}>None</td></tr>
                                : atRiskClasses.map((c, i) => (
                                    <tr key={i}><td>{c.title}</td><td>{c.code || "—"}</td><td>{c.faculty}</td><td>{c.pass_rate}</td><td>{c.failed}</td></tr>
                                ))}
                        </tbody>
                    </table>

                    <h2>Enrollment by Grade Level</h2>
                    <table className="sy-print__table">
                        <thead><tr><th>Grade Level</th><th>Students</th></tr></thead>
                        <tbody>
                            {enrollmentByGradeLevel.length === 0
                                ? <tr><td colSpan={2}>No data</td></tr>
                                : enrollmentByGradeLevel.map((d, i) => (
                                    <tr key={i}><td>{d.name}</td><td>{d.students}</td></tr>
                                ))}
                        </tbody>
                    </table>

                    <div className="sy-print__foot">Generated {new Date().toLocaleString()} · {SCHOOL.name}</div>
                </div>

            </div>

            {/* Student drill-down (failing students list) */}
            <StudentSummaryDrawer
                open={!!studentId}
                student={studentSummary?.student || null}
                rows={studentSummary?.rows || []}
                onClose={() => setStudentId(null)}
            />
        </Layout>
    );
};

export default React.memo(DashboardPage);
