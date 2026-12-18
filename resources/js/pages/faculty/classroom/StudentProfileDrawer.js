import React, { useMemo } from "react";
import {
    Drawer,
    Tabs,
    Tag,
    Tooltip,
    Typography,
    Button,
    Space,
    Empty,
    Progress,
    Table,
} from "antd";
import {
    MailOutlined,
    PhoneOutlined,
    EnvironmentOutlined,
    CalendarOutlined,
    IdcardOutlined,
    TeamOutlined,
    BookOutlined,
    CheckCircleOutlined,
    FileDoneOutlined,
    TrophyOutlined,
    ClockCircleOutlined,
    MessageOutlined,
    UserOutlined,
    BarChartOutlined,
    HistoryOutlined,
    ReadOutlined,
    RiseOutlined,
    FallOutlined,
    WarningOutlined,
    SolutionOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip as RTooltip,
    BarChart,
    Bar,
    Cell,
    RadarChart,
    PolarGrid,
    PolarAngleAxis,
    Radar,
} from "recharts";

import { UserAvatar } from "~/components";
import { PROFILE } from "~/utils/constant";
import useGlobalStore from "~/states/globalState";
import useStudentProfile from "~/hooks/useStudentProfile";
import StudentGrades from "./StudentGrades";
import "~/assets/scss/StudentProfileDrawer.scss";

const { Text, Title, Paragraph } = Typography;

/* deterministic pseudo-random keyed by student (used only by sample activity) */
const seeded = (seed, salt = 1) => {
    const x = Math.sin((Number(seed) || 1) * 91.7 + salt * 13.3) * 10000;
    return x - Math.floor(x);
};

const standingFor = (gwa) => {
    if (!gwa) return { label: "No grades yet", tone: "#94a3b8" };
    if (gwa <= 1.45) return { label: "Dean's Lister", tone: "#16a34a" };
    if (gwa <= 2.0) return { label: "Very Good", tone: "#2563eb" };
    if (gwa <= 3.0) return { label: "Passing", tone: "#d97706" };
    return { label: "At Risk", tone: "#dc2626" };
};

const InfoRow = ({ icon, label, value }) => (
    <div className="student-drawer__info-row">
        <span className="student-drawer__info-icon">{icon}</span>
        <div className="student-drawer__info-copy">
            <span className="student-drawer__info-label">{label}</span>
            <span className="student-drawer__info-value">
                {value || <span className="student-drawer__muted">—</span>}
            </span>
        </div>
    </div>
);

const ChartCard = ({ title, icon, children, hint }) => (
    <div className="student-drawer__chart-card">
        <div className="student-drawer__chart-head">
            <span className="student-drawer__chart-title">
                {icon} {title}
            </span>
            {hint && <span className="student-drawer__chart-hint">{hint}</span>}
        </div>
        <div className="student-drawer__chart-body">{children}</div>
    </div>
);

const StudentProfileDrawer = () => {
    const { studentProfile, selectedStudent, studentClassContext, setField } =
        useGlobalStore();

    const ctxStudent = selectedStudent?.student || {};
    const studentId =
        ctxStudent?.id || selectedStudent?.sid || selectedStudent?.id;
    const classSlug = studentClassContext?.classId || null;

    const { data: profile, isLoading } = useStudentProfile(
        studentId,
        classSlug,
        studentProfile,
    );

    // Prefer freshly-fetched student record, fall back to what we were handed
    const info = profile?.student || ctxStudent || {};
    const fullName =
        `${info?.fname || ""} ${info?.mname || ""} ${info?.lname || ""}`
            .replace(/\s+/g, " ")
            .trim() ||
        selectedStudent?.studentName ||
        "";

    /* ── Real academic dataset from the API (with safe fallbacks) ── */
    const academics = useMemo(() => {
        const stats = profile?.stats || {};
        const subjectsByTerm = (profile?.subjects_by_term || []).map((t) => ({
           
            key: t.term_key,
            label: t.term_label,
            current: t.current,
            gwa: Number(t.gwa) || 0,
            pct: Number(t.pct) || 0,
            subjects: (t.subjects || []).map((s) => ({
                ...s,
                key: `${t.term_key}-${s.code}-${s.class_id}`,
                gwa: Number(s.gwa) || 0,
                pct: Number(s.pct) || 0,
            })),
        }));
        const allSubjects = subjectsByTerm.flatMap((t) => t.subjects);

        return {
            subjectsByTerm,
            allSubjects,
            totalUnits: stats.total_units || 0,
            cumulativeGwa: Number(stats.cumulative_gwa) || 0,
            cumulativePct: Number(stats.cumulative_pct) || 0,
            attendance: stats.attendance_rate ?? 0,
            rank: stats.rank ?? null,
            subjectsCount: stats.subjects_count || allSubjects.length,
            trend: profile?.trend || [],
            radar: profile?.radar || [],
            current: profile?.current || null,
            currentTerm:
                subjectsByTerm.find((t) => t.current) || subjectsByTerm[0],
        };
    }, [profile]);

    const standing = standingFor(academics.cumulativeGwa);

    /* ── Faculty insights — actionable observations from real data ── */
    const insights = useMemo(() => {
        const list = [];
        const att = Number(academics.attendance) || 0;

        // Attendance signal
        if (att >= 90) {
            list.push({
                tone: "good",
                icon: <CheckCircleOutlined />,
                title: "Excellent attendance",
                detail: `${att}% attendance rate — consistently present in class.`,
            });
        } else if (att > 0 && att < 75) {
            list.push({
                tone: "risk",
                icon: <ClockCircleOutlined />,
                title: "Attendance concern",
                detail: `Only ${att}% attendance — below the usual 75% requirement. Consider reaching out.`,
            });
        } else if (att > 0) {
            list.push({
                tone: "info",
                icon: <ClockCircleOutlined />,
                title: "Fair attendance",
                detail: `${att}% attendance — acceptable, but worth monitoring.`,
            });
        }

        // Term-over-term trend
        const tr = academics.trend || [];
        if (tr.length >= 2) {
            const prev = Number(tr[tr.length - 2]?.score) || 0;
            const last = Number(tr[tr.length - 1]?.score) || 0;
            const delta = last - prev;
            if (delta >= 3) {
                list.push({
                    tone: "good",
                    icon: <RiseOutlined />,
                    title: "Improving trend",
                    detail: `Term average rose ${delta.toFixed(0)} pts (${prev}% → ${last}%).`,
                });
            } else if (delta <= -3) {
                list.push({
                    tone: "warn",
                    icon: <FallOutlined />,
                    title: "Declining trend",
                    detail: `Term average dropped ${Math.abs(delta).toFixed(0)} pts (${prev}% → ${last}%). Worth a check-in.`,
                });
            }
        }

        // Failing subjects this term
        const termSubjects = academics.currentTerm?.subjects || [];
        const failing = termSubjects.filter((s) => s.gwa > 3.0);
        if (failing.length > 0) {
            list.push({
                tone: "risk",
                icon: <WarningOutlined />,
                title: `Failing ${failing.length} subject${failing.length === 1 ? "" : "s"}`,
                detail: failing.map((s) => s.code).join(", "),
            });
        }

        // Strongest subject this term
        const graded = termSubjects.filter((s) => s.pct > 0);
        if (graded.length > 0) {
            const best = graded.reduce((a, b) => (b.pct > a.pct ? b : a));
            if (best.pct >= 85) {
                list.push({
                    tone: "good",
                    icon: <TrophyOutlined />,
                    title: "Strongest subject",
                    detail: `${best.code} — ${best.name} (${best.pct}%).`,
                });
            }
        }

        // Weakest assessment area from the radar profile
        const radarDims = (academics.radar || []).filter(
            (d) => Number(d.value) > 0,
        );
        if (radarDims.length > 0) {
            const weakest = radarDims.reduce((a, b) =>
                Number(b.value) < Number(a.value) ? b : a,
            );
            if (Number(weakest.value) < 70) {
                list.push({
                    tone: "warn",
                    icon: <BarChartOutlined />,
                    title: `Needs support in ${weakest.dim}`,
                    detail: `Scoring ${weakest.value}% in this area — extra practice or guidance may help.`,
                });
            }
        }

        // Honors standing
        if (academics.cumulativeGwa > 0 && academics.cumulativeGwa <= 1.45) {
            list.push({
                tone: "good",
                icon: <TrophyOutlined />,
                title: "Dean's Lister standing",
                detail: `Cumulative GWA of ${academics.cumulativeGwa.toFixed(2)} qualifies for honors.`,
            });
        }

        if (list.length === 0) {
            list.push({
                tone: "info",
                icon: <SolutionOutlined />,
                title: "Not enough data yet",
                detail: "Insights appear once grades and attendance are recorded.",
            });
        }

        return list.slice(0, 6);
    }, [academics]);

    const close = () => {
        setField("studentProfile", false);
        setField("studentClassContext", null);
    };

    const section = info?.section?.name || "Section not assigned";
    const dob = info?.dob ? dayjs(info.dob).format("MMMM D, YYYY") : null;

    /* ── Tabs ── */
    const overviewTab = {
        key: "overview",
        label: (
            <span className="student-drawer__tab">
                <UserOutlined /> Overview
            </span>
        ),
        children: (
            <div className="student-drawer__panel">
                <section className="student-drawer__section">
                    <h4 className="student-drawer__section-title">
                        Faculty Insights
                    </h4>
                    <div className="student-drawer__insights">
                        {insights.map((it, i) => (
                            <div
                                key={i}
                                className={`student-drawer__insight student-drawer__insight--${it.tone}`}
                            >
                                <span className="student-drawer__insight-icon">
                                    {it.icon}
                                </span>
                                <div className="student-drawer__insight-copy">
                                    <strong>{it.title}</strong>
                                    <span>{it.detail}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                <div className="student-drawer__chart-grid">
                    <ChartCard
                        title="Grade Trend"
                        icon={<RiseOutlined />}
                        hint="Score % per term"
                    >
                        <ResponsiveContainer width="100%" height={200}>
                            <AreaChart data={academics.trend}>
                                <defs>
                                    <linearGradient
                                        id="sdTrend"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop
                                            offset="5%"
                                            stopColor="#2196f3"
                                            stopOpacity={0.35}
                                        />
                                        <stop
                                            offset="95%"
                                            stopColor="#2196f3"
                                            stopOpacity={0}
                                        />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                    stroke="rgba(148,163,184,0.25)"
                                />
                                <XAxis
                                    dataKey="term"
                                    tick={{ fontSize: 10 }}
                                    tickLine={false}
                                    axisLine={false}
                                />
                                <YAxis
                                    domain={[60, 100]}
                                    tick={{ fontSize: 10 }}
                                    tickLine={false}
                                    axisLine={false}
                                    width={28}
                                />
                                <RTooltip />
                                <Area
                                    type="monotone"
                                    dataKey="score"
                                    stroke="#2196f3"
                                    strokeWidth={2}
                                    fill="url(#sdTrend)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </ChartCard>

                    <ChartCard
                        title="Performance Profile"
                        icon={<BarChartOutlined />}
                        hint="By assessment area"
                    >
                        <ResponsiveContainer width="100%" height={200}>
                            <RadarChart
                                data={academics.radar}
                                outerRadius={72}
                            >
                                <PolarGrid stroke="rgba(148,163,184,0.3)" />
                                <PolarAngleAxis
                                    dataKey="dim"
                                    tick={{ fontSize: 10 }}
                                />
                                <Radar
                                    dataKey="value"
                                    stroke="#1769aa"
                                    fill="#42a5f5"
                                    fillOpacity={0.35}
                                />
                                <RTooltip />
                            </RadarChart>
                        </ResponsiveContainer>
                    </ChartCard>
                </div>

                <section className="student-drawer__section">
                    <h4 className="student-drawer__section-title">
                        Contact Information
                    </h4>
                    <div className="student-drawer__info-grid">
                        <InfoRow
                            icon={<MailOutlined />}
                            label="Email"
                            value={info?.email}
                        />
                        <InfoRow
                            icon={<PhoneOutlined />}
                            label="Phone"
                            value={info?.phone}
                        />
                        <InfoRow
                            icon={<EnvironmentOutlined />}
                            label="Address"
                            value={info?.address}
                        />
                        <InfoRow
                            icon={<CalendarOutlined />}
                            label="Date of Birth"
                            value={dob}
                        />
                    </div>
                </section>

                <section className="student-drawer__section">
                    <h4 className="student-drawer__section-title">
                        Academic Details
                    </h4>
                    <div className="student-drawer__info-grid">
                        <InfoRow
                            icon={<IdcardOutlined />}
                            label="Student ID"
                            value={info?.student_id}
                        />
                        <InfoRow
                            icon={<TeamOutlined />}
                            label="Department"
                            value={section}
                        />
                        <InfoRow
                            icon={<BookOutlined />}
                            label="Course"
                            value={info?.course?.course_name}
                        />
                        <InfoRow
                            icon={<ReadOutlined />}
                            label="Units Earned"
                            value={`${academics.totalUnits} units`}
                        />
                    </div>
                </section>

                {info?.about && (
                    <section className="student-drawer__section">
                        <h4 className="student-drawer__section-title">About</h4>
                        <Paragraph className="student-drawer__about">
                            {info.about}
                        </Paragraph>
                    </section>
                )}
            </div>
        ),
    };

    const gradesTab = {
        key: "grades",
        label: (
            <span className="student-drawer__tab">
                <BarChartOutlined /> Grades
            </span>
        ),
        children: (
            <div className="student-drawer__panel">
                <ChartCard
                    title="Current Term — Subject Scores"
                    icon={<SolutionOutlined />}
                    hint={academics.currentTerm?.label}
                >
                    <ResponsiveContainer width="100%" height={220}>
                        <BarChart
                            data={(academics.currentTerm?.subjects || []).map(
                                (s) => ({ name: s.code, score: s.pct }),
                            )}
                        >
                            <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke="rgba(148,163,184,0.25)"
                            />
                            <XAxis
                                dataKey="name"
                                tick={{ fontSize: 10 }}
                                tickLine={false}
                                axisLine={false}
                            />
                            <YAxis
                                domain={[0, 100]}
                                tick={{ fontSize: 10 }}
                                tickLine={false}
                                axisLine={false}
                                width={28}
                            />
                            <RTooltip />
                            <Bar dataKey="score" radius={[6, 6, 0, 0]}>
                                {(academics.currentTerm?.subjects || []).map(
                                    (s, i) => (
                                        <Cell
                                            key={i}
                                            fill={
                                                s.pct >= 90
                                                    ? "#16a34a"
                                                    : s.pct >= 80
                                                      ? "#2563eb"
                                                      : s.pct >= 75
                                                        ? "#d97706"
                                                        : "#dc2626"
                                            }
                                        />
                                    ),
                                )}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

                <StudentGrades
                    student={selectedStudent}
                    categories={academics.current?.grades?.categories}
                    overall={academics.current?.grades?.overall_pct}
                    live={!!classSlug}
                />
            </div>
        ),
    };

    const subjectsTab = {
        key: "subjects",
        label: (
            <span className="student-drawer__tab">
                <ReadOutlined /> Subjects
            </span>
        ),
        children: (
            <div className="student-drawer__panel">
                <Text type="secondary" className="student-drawer__panel-intro">
                    All subjects handled across terms — current and previous —
                    with assigned instructors.
                </Text>

                {academics.subjectsByTerm.length === 0 && (
                    <Empty
                        description={
                            isLoading
                                ? "Loading subjects…"
                                : "No enrolled subjects found"
                        }
                    />
                )}
                {academics.subjectsByTerm.map((term) => (
                        <div
                            className="student-drawer__term-block"
                            key={term.key}
                        >
                            <div className="student-drawer__term-head">
                                <span className="student-drawer__term-label">
                                    {term.label}
                                    {term.current && (
                                        <Tag
                                            color="blue"
                                            style={{ marginLeft: 8 }}
                                        >
                                            Current
                                        </Tag>
                                    )}
                                </span>
                                <span className="student-drawer__term-gwa">
                                    GWA{" "}
                                    <strong
                                        style={{
                                            color: standingFor(term.gwa).tone,
                                        }}
                                    >
                                        {term.gwa.toFixed(1)}
                                    </strong>
                                </span>
                            </div>
                            <Table
                                className="student-drawer__subject-table"
                                size="small"
                                pagination={false}
                                rowKey="key"
                                dataSource={term.subjects}
                                columns={[
                                    {
                                        title: "Code",
                                        dataIndex: "code",
                                        width: 78,
                                        render: (c) => (
                                            <Tag className="student-drawer__code-tag">
                                                {c}
                                            </Tag>
                                        ),
                                    },
                                    {
                                        title: "Subject",
                                        dataIndex: "name",
                                    },
                                    {
                                        title: "Instructor",
                                        dataIndex: "instructor",
                                        responsive: ["md"],
                                    },
                                    {
                                        title: "Units",
                                        dataIndex: "units",
                                        width: 60,
                                        align: "center",
                                    },
                                    {
                                        title: "Grade",
                                        dataIndex: "gwa",
                                        width: 72,
                                        align: "center",
                                        render: (g) => (
                                            <strong
                                                style={{
                                                    color: standingFor(g).tone,
                                                }}
                                            >
                                                {g.toFixed(1)}
                                            </strong>
                                        ),
                                    },
                                ]}
                            />
                        </div>
                    ))}
            </div>
        ),
    };

    const classDetailsTab = studentClassContext
        ? {
              key: "class",
              label: (
                  <span className="student-drawer__tab">
                      <SolutionOutlined /> Class Details
                  </span>
              ),
              children: (
                  <div className="student-drawer__panel">
                      <div className="student-drawer__class-hero">
                          <div className="student-drawer__class-hero-icon">
                              <BookOutlined />
                          </div>
                          <div>
                              <h3 className="student-drawer__class-name">
                                  {studentClassContext.className}
                              </h3>
                              <Space size={6} wrap>
                                  {studentClassContext.subjectCode && (
                                      <Tag>{studentClassContext.subjectCode}</Tag>
                                  )}
                                  {studentClassContext.section && (
                                      <Tag>
                                          Sec {studentClassContext.section}
                                      </Tag>
                                  )}
                              </Space>
                          </div>
                      </div>

                      <div className="student-drawer__info-grid">
                          <InfoRow
                              icon={<BookOutlined />}
                              label="Subject"
                              value={studentClassContext.subjectName}
                          />
                          <InfoRow
                              icon={<EnvironmentOutlined />}
                              label="Room"
                              value={studentClassContext.room}
                          />
                          <InfoRow
                              icon={<CalendarOutlined />}
                              label="Schedule"
                              value={studentClassContext.day}
                          />
                          <InfoRow
                              icon={<TeamOutlined />}
                              label="Section"
                              value={studentClassContext.section}
                          />
                      </div>

                      {/* Attendance summary (live) */}
                      <section className="student-drawer__section">
                          <h4 className="student-drawer__section-title">
                              Attendance in this Class
                          </h4>
                          <div className="student-drawer__class-grades">
                              <div className="student-drawer__class-grade">
                                  <span className="student-drawer__class-grade-label">
                                      Present
                                  </span>
                                  <span
                                      className="student-drawer__class-grade-value"
                                      style={{ color: "#16a34a" }}
                                  >
                                      {academics.current?.attendance
                                          ?.present ?? 0}
                                  </span>
                              </div>
                              <div className="student-drawer__class-grade">
                                  <span className="student-drawer__class-grade-label">
                                      Late
                                  </span>
                                  <span
                                      className="student-drawer__class-grade-value"
                                      style={{ color: "#d97706" }}
                                  >
                                      {academics.current?.attendance?.late ??
                                          0}
                                  </span>
                              </div>
                              <div className="student-drawer__class-grade">
                                  <span className="student-drawer__class-grade-label">
                                      Absent
                                  </span>
                                  <span
                                      className="student-drawer__class-grade-value"
                                      style={{ color: "#dc2626" }}
                                  >
                                      {academics.current?.attendance
                                          ?.absent ?? 0}
                                  </span>
                              </div>
                              <div className="student-drawer__class-grade student-drawer__class-grade--accent">
                                  <span className="student-drawer__class-grade-label">
                                      Rate
                                  </span>
                                  <span className="student-drawer__class-grade-value">
                                      {academics.current?.attendance?.rate ??
                                          0}
                                      %
                                  </span>
                              </div>
                          </div>
                      </section>

                      <section className="student-drawer__section">
                          <h4 className="student-drawer__section-title">
                              Grades in this Class
                          </h4>
                          <div className="student-drawer__class-grade-detail">
                              <StudentGrades
                                  student={selectedStudent}
                                  categories={
                                      academics.current?.grades?.categories
                                  }
                                  overall={
                                      academics.current?.grades?.overall_pct
                                  }
                                  live
                              />
                          </div>
                      </section>
                  </div>
              ),
          }
        : null;

    const activityTab = {
        key: "activity",
        label: (
            <span className="student-drawer__tab">
                <HistoryOutlined /> Activity
            </span>
        ),
        children: (
            <div className="student-drawer__panel">
                <ActivityTimeline seed={studentId || 1} />
            </div>
        ),
    };

    const tabs = [
        overviewTab,
        gradesTab,
        subjectsTab,
        ...(classDetailsTab ? [classDetailsTab] : []),
        activityTab,
    ];

    return (
        <Drawer
            className="student-drawer student-drawer--wide"
            placement="right"
            width={920}
            open={studentProfile}
            onClose={close}
            closable={false}
            title={null}
            bodyStyle={{ padding: 0 }}
        >
            <div className="student-drawer__shell">
                {/* ── Fixed hero ── */}
                <div className="student-drawer__hero">
                    <button
                        className="student-drawer__close"
                        onClick={close}
                        aria-label="Close"
                    >
                        ✕
                    </button>
                    <div className="student-drawer__hero-top">
                        <div className="student-drawer__hero-main">
                            <UserAvatar
                                imageUrl={`${PROFILE}${info?.user?.image}`}
                                userId={info?.user?.id}
                                size={84}
                                isShowOnline
                            />
                            <div className="student-drawer__identity">
                                <Title
                                    level={4}
                                    className="student-drawer__name"
                                >
                                    {fullName || "Unnamed Student"}
                                </Title>
                                <Space size={6} wrap>
                                    <Tag className="student-drawer__pill">
                                        <IdcardOutlined />{" "}
                                        {info?.student_id ||
                                            selectedStudent?.studentId ||
                                            "No ID"}
                                    </Tag>
                                    <Tag className="student-drawer__pill">
                                        <TeamOutlined /> {section}
                                    </Tag>
                                    {studentClassContext && (
                                        <Tag className="student-drawer__pill student-drawer__pill--context">
                                            <BookOutlined />{" "}
                                            {studentClassContext.subjectCode ||
                                                studentClassContext.className}
                                        </Tag>
                                    )}
                                </Space>
                            </div>
                        </div>

                    </div>

                    {/* Metric strip */}
                    <div className="student-drawer__metrics">
                        <div className="student-drawer__metric student-drawer__metric--gpa">
                            <Progress
                                type="circle"
                                percent={
                                    academics.cumulativeGwa
                                        ? Math.max(
                                              0,
                                              Math.min(
                                                  100,
                                                  Math.round(
                                                      ((5 -
                                                          academics.cumulativeGwa) /
                                                          4) *
                                                          100,
                                                  ),
                                              ),
                                          )
                                        : 0
                                }
                                width={52}
                                strokeColor={standing.tone}
                                format={() => (
                                    <span
                                        className="student-drawer__metric-gwa"
                                        style={{ color: standing.tone }}
                                    >
                                        {academics.cumulativeGwa
                                            ? academics.cumulativeGwa.toFixed(2)
                                            : "—"}
                                    </span>
                                )}
                            />
                            <div className="student-drawer__metric-copy">
                                <span className="student-drawer__metric-label">
                                    Cumulative GWA
                                </span>
                                <span
                                    className="student-drawer__metric-sub"
                                    style={{ color: standing.tone }}
                                >
                                    {standing.label}
                                </span>
                            </div>
                        </div>

                        <Metric
                            icon={<CheckCircleOutlined />}
                            value={`${academics.attendance}%`}
                            label="Attendance"
                            tone="green"
                        />
                        <Metric
                            icon={<ReadOutlined />}
                            value={academics.totalUnits}
                            label="Units"
                            tone="blue"
                        />
                        <Metric
                            icon={<FileDoneOutlined />}
                            value={academics.allSubjects.length}
                            label="Subjects"
                            tone="purple"
                        />
                        {studentClassContext && academics.rank ? (
                            <Metric
                                icon={<TrophyOutlined />}
                                value={`#${academics.rank}`}
                                label="Class Rank"
                                tone="amber"
                            />
                        ) : null}
                    </div>
                </div>

                {/* ── Scrollable tabs ── */}
                {selectedStudent ? (
                    <Tabs
                        items={tabs}
                        defaultActiveKey={
                            studentClassContext ? "class" : "overview"
                        }
                        className="student-drawer__tabs"
                        tabBarGutter={22}
                    />
                ) : (
                    <div className="student-drawer__panel">
                        <Empty description="No student selected" />
                    </div>
                )}
            </div>
        </Drawer>
    );
};

const Metric = ({ icon, value, label, tone }) => (
    <div className={`student-drawer__metric student-drawer__metric--${tone}`}>
        <span className="student-drawer__metric-icon">{icon}</span>
        <div className="student-drawer__metric-copy">
            <span className="student-drawer__metric-value">{value}</span>
            <span className="student-drawer__metric-label">{label}</span>
        </div>
    </div>
);

const ActivityTimeline = ({ seed }) => {
    const events = useMemo(() => {
        const templates = [
            { icon: <FileDoneOutlined />, text: "Submitted Lab Exercise 3", tone: "blue" },
            { icon: <CheckCircleOutlined />, text: "Marked present in class", tone: "green" },
            { icon: <TrophyOutlined />, text: "Scored 95% on Quiz 2", tone: "amber" },
            { icon: <MessageOutlined />, text: "Posted a question in the stream", tone: "purple" },
            { icon: <FileDoneOutlined />, text: "Submitted Midterm Project", tone: "blue" },
            { icon: <ClockCircleOutlined />, text: "Late submission: Lab Assignment 1", tone: "red" },
            { icon: <CheckCircleOutlined />, text: "Completed Final Exam", tone: "green" },
        ];
        return templates.map((t, i) => ({
            ...t,
            key: i,
            when: dayjs()
                .subtract(Math.round(seeded(seed, i + 10) * 24) + i, "day")
                .format("MMM D, YYYY"),
        }));
    }, [seed]);

    return (
        <div className="student-drawer__timeline">
            {events.map((e) => (
                <div className="student-drawer__event" key={e.key}>
                    <span
                        className={`student-drawer__event-icon student-drawer__event-icon--${e.tone}`}
                    >
                        {e.icon}
                    </span>
                    <div className="student-drawer__event-body">
                        <span className="student-drawer__event-text">
                            {e.text}
                        </span>
                        <span className="student-drawer__event-when">
                            {e.when}
                        </span>
                    </div>
                </div>
            ))}
            <Text type="secondary" className="student-drawer__note">
                Recent activity is a sample view; live wiring can be added when
                the events feed is available.
            </Text>
        </div>
    );
};

export default StudentProfileDrawer;
