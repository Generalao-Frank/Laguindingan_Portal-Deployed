import React, { useMemo, useState } from "react";
import {
    Spin,
    Row,
    Col,
    Card,
    Typography,
    Button,
    Drawer,
    Input,
    Avatar,
    Empty,
    Tag,
    Segmented,
    Select,
    Tooltip,
} from "antd";
import {
    BookOutlined,
    TeamOutlined,
    EyeOutlined,
    SearchOutlined,
    UserOutlined,
    TrophyFilled,
    CrownFilled,
    AppstoreOutlined,
    RiseOutlined,
    WarningOutlined,
    ClusterOutlined,
} from "@ant-design/icons";
import { Layout } from "~/components";
import { PROFILE } from "~/utils/constant";
import useFacultySubjectsOverview from "~/hooks/useFacultySubjectsOverview";
import "~/assets/scss/SubjectsPage.scss";

const { Title, Text } = Typography;

const RANK_COLORS = ["#f59e0b", "#94a3b8", "#b45309"]; // gold, silver, bronze
const TONE_COLOR = { high: "#16a34a", mid: "#d97706", low: "#ef4444", idle: "#94a3b8" };

const avgTone = (a) =>
    a == null ? "idle" : a >= 85 ? "high" : a >= 70 ? "mid" : "low";

/* Per-subject aggregates derived from the student list. */
const decorateSubject = (s) => {
    const list = Array.isArray(s.students) ? s.students : [];
    const graded = list.filter((x) => x.average != null);
    const classAvg = graded.length
        ? Math.round(graded.reduce((a, x) => a + x.average, 0) / graded.length)
        : null;
    const atRisk = list.filter((x) => x.average == null || x.average < 70).length;
    const top = list.find((x) => x.average != null) || null;
    return { ...s, classAvg, atRisk, top, gradedCount: graded.length };
};


export default function SubjectsPage() {
    const { data: rawSubjects = [], isLoading } = useFacultySubjectsOverview();
    const [preview, setPreview] = useState(null); // selected subject
    const [subjectQuery, setSubjectQuery] = useState("");
    const [studentQuery, setStudentQuery] = useState("");
    const [sortBy, setSortBy] = useState("rank"); // rank | name | graded
    const [sectionFilter, setSectionFilter] = useState("all");

    const subjects = useMemo(
        () => rawSubjects.map(decorateSubject),
        [rawSubjects],
    );

    // Page-level aggregates across every assigned subject.
    const pageStats = useMemo(() => {
        const students = subjects.reduce(
            (a, s) => a + (s.student_count || 0),
            0,
        );
        const withAvg = subjects.filter((s) => s.classAvg != null);
        const overallAvg = withAvg.length
            ? Math.round(
                  withAvg.reduce((a, s) => a + s.classAvg, 0) / withAvg.length,
              )
            : null;
        const atRisk = subjects.reduce((a, s) => a + s.atRisk, 0);
        return { subjects: subjects.length, students, overallAvg, atRisk };
    }, [subjects]);

    const visibleSubjects = useMemo(() => {
        const q = subjectQuery.trim().toLowerCase();
        if (!q) return subjects;
        return subjects.filter(
            (s) =>
                s.subject_name.toLowerCase().includes(q) ||
                (s.subject_code || "").toLowerCase().includes(q),
        );
    }, [subjects, subjectQuery]);

    // Subject-level stats for the open drawer.
    const stats = useMemo(() => {
        const list = preview?.students || [];
        const graded = list.filter((s) => s.average != null);
        const classAvg = graded.length
            ? Math.round(graded.reduce((a, s) => a + s.average, 0) / graded.length)
            : null;
        const dist = { high: 0, mid: 0, low: 0, idle: 0 };
        list.forEach((s) => {
            if (s.average == null) dist.idle++;
            else if (s.average >= 85) dist.high++;
            else if (s.average >= 70) dist.mid++;
            else dist.low++;
        });
        const atRisk = dist.low + dist.idle;
        return { total: list.length, classAvg, atRisk, dist };
    }, [preview]);

    // Top 3 graded students, always from the backend rank order.
    const topThree = useMemo(
        () =>
            (preview?.students || [])
                .filter((s) => s.average != null)
                .slice(0, 3),
        [preview],
    );

    const processedStudents = useMemo(() => {
        let list = [...(preview?.students || [])];
        if (sectionFilter !== "all") {
            list = list.filter((s) => (s.section || "—") === sectionFilter);
        }
        const q = studentQuery.trim().toLowerCase();
        if (q) list = list.filter((s) => s.name.toLowerCase().includes(q));
        if (sortBy === "name") {
            list.sort((a, b) => a.name.localeCompare(b.name));
        } else if (sortBy === "graded") {
            list.sort((a, b) => b.graded_count - a.graded_count);
        }
        // "rank" keeps the backend order (already sorted by average desc).
        return list;
    }, [preview, studentQuery, sortBy, sectionFilter]);

    // Ranking badges only apply when viewing the full rank order.
    const rankingActive =
        sortBy === "rank" && !studentQuery && sectionFilter === "all";

    const openPreview = (subject) => {
        setPreview(subject);
        setStudentQuery("");
        setSortBy("rank");
        setSectionFilter("all");
    };

    return (
        <Layout>
            <div className="subjects-page app-page-board global-page-background">
                <div className="app-page-header">
                    <div className="app-page-intro">
                        <Title level={2}>
                            <BookOutlined style={{ marginRight: 10 }} />
                            My Subjects
                        </Title>
                        <Text>
                            Subjects assigned to you this school year and
                            quarter.
                        </Text>
                    </div>
                    {!isLoading && subjects.length > 0 && (
                        <div className="app-page-tools">
                            <Input
                                allowClear
                                prefix={<SearchOutlined />}
                                placeholder="Search subjects…"
                                value={subjectQuery}
                                onChange={(e) => setSubjectQuery(e.target.value)}
                                className="subjects-page__search"
                            />
                        </div>
                    )}
                </div>

                {isLoading ? (
                    <div className="page-spinner">
                        <Spin size="large" tip="Loading subjects…" />
                    </div>
                ) : subjects.length === 0 ? (
                    <Card className="subjects-empty-card">
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="No subjects assigned this quarter"
                        />
                    </Card>
                ) : (
                    <>
                        <div className="subjects-stats app-page-stats">
                            <div className="app-page-stat app-page-stat--violet">
                                <AppstoreOutlined />
                                <div>
                                    <strong>{pageStats.subjects}</strong>
                                    <span>Subjects</span>
                                </div>
                            </div>
                            <div className="app-page-stat app-page-stat--blue">
                                <TeamOutlined />
                                <div>
                                    <strong>{pageStats.students}</strong>
                                    <span>Students</span>
                                </div>
                            </div>
                            <div className="app-page-stat app-page-stat--green">
                                <RiseOutlined />
                                <div>
                                    <strong>
                                        {pageStats.overallAvg == null
                                            ? "—"
                                            : `${pageStats.overallAvg}%`}
                                    </strong>
                                    <span>Overall avg</span>
                                </div>
                            </div>
                            <div className="app-page-stat app-page-stat--red">
                                <WarningOutlined />
                                <div>
                                    <strong>{pageStats.atRisk}</strong>
                                    <span>At-risk</span>
                                </div>
                            </div>
                        </div>

                        {visibleSubjects.length === 0 ? (
                            <Card className="subjects-empty-card">
                                <Empty
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                    description={`No subjects match “${subjectQuery}”`}
                                />
                            </Card>
                        ) : (
                            <Row gutter={[20, 20]}>
                                {visibleSubjects.map((s) => {
                                    const tone = avgTone(s.classAvg);
                                    return (
                                        <Col xs={24} key={s.id}>
                                            <Card
                                                className="subject-card"
                                                onClick={() => openPreview(s)}
                                            >
                                                <div className="subject-card__top">
                                                    <span className="subject-card__icon">
                                                        <BookOutlined />
                                                    </span>
                                                    <Tag className="subject-card__code">
                                                        {s.subject_code || "—"}
                                                    </Tag>
                                                </div>
                                                <Title
                                                    level={4}
                                                    className="subject-card__name"
                                                >
                                                    {s.subject_name}
                                                </Title>
                                                <div className="subject-card__meta">
                                                    <span>
                                                        <TeamOutlined />{" "}
                                                        {s.student_count} student
                                                        {s.student_count === 1
                                                            ? ""
                                                            : "s"}
                                                    </span>
                                                    {s.sections?.length > 0 && (
                                                        <span>
                                                            <ClusterOutlined />{" "}
                                                            {s.sections.length}{" "}
                                                            section
                                                            {s.sections
                                                                .length === 1
                                                                ? ""
                                                                : "s"}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="subject-card__avg">
                                                    <div className="subject-card__avg-head">
                                                        <span>Class average</span>
                                                        <span
                                                            className={`subject-card__avg-val subject-card__avg-val--${tone}`}
                                                        >
                                                            {s.classAvg == null
                                                                ? "—"
                                                                : `${s.classAvg}%`}
                                                        </span>
                                                    </div>
                                                    <div className="subject-card__avg-track">
                                                        <span
                                                            className="subject-card__avg-fill"
                                                            style={{
                                                                width: `${s.classAvg || 0}%`,
                                                                background:
                                                                    TONE_COLOR[
                                                                        tone
                                                                    ],
                                                            }}
                                                        />
                                                    </div>
                                                </div>

                                                <div className="subject-card__insights">
                                                    <div className="subject-card__insight">
                                                        <span className="subject-card__insight-val">
                                                            {s.gradedCount}
                                                        </span>
                                                        <span className="subject-card__insight-label">
                                                            Graded
                                                        </span>
                                                    </div>
                                                    <div className="subject-card__insight subject-card__insight--risk">
                                                        <span className="subject-card__insight-val">
                                                            {s.atRisk}
                                                        </span>
                                                        <span className="subject-card__insight-label">
                                                            At-risk
                                                        </span>
                                                    </div>
                                                    <div className="subject-card__insight">
                                                        {s.top ? (
                                                            <Tooltip
                                                                title={`Top: ${s.top.name}`}
                                                            >
                                                                <Avatar
                                                                    size={24}
                                                                    src={
                                                                        s.top
                                                                            .image
                                                                            ? `${PROFILE}${s.top.image}`
                                                                            : null
                                                                    }
                                                                    icon={
                                                                        <UserOutlined />
                                                                    }
                                                                />
                                                            </Tooltip>
                                                        ) : (
                                                            <span className="subject-card__insight-val">
                                                                —
                                                            </span>
                                                        )}
                                                        <span className="subject-card__insight-label">
                                                            Top
                                                        </span>
                                                    </div>
                                                </div>

                                                {s.sections?.length > 0 && (
                                                    <div className="subject-card__sections">
                                                        {s.sections.map(
                                                            (sec) => (
                                                                <span
                                                                    key={sec}
                                                                    className="subject-card__section"
                                                                >
                                                                    {sec}
                                                                </span>
                                                            ),
                                                        )}
                                                    </div>
                                                )}
                                                <Button
                                                    block
                                                    icon={<EyeOutlined />}
                                                    className="subject-card__btn"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        openPreview(s);
                                                    }}
                                                >
                                                    Preview students
                                                </Button>
                                            </Card>
                                        </Col>
                                    );
                                })}
                            </Row>
                        )}
                    </>
                )}

                <Drawer
                    open={!!preview}
                    onClose={() => setPreview(null)}
                    width={460}
                    className="subject-drawer app-modal"
                    title={
                        preview && (
                            <div className="subject-drawer__title">
                                <span className="subject-drawer__title-name">
                                    {preview.subject_name}
                                </span>
                                <span className="subject-drawer__title-sub">
                                    {preview.subject_code} ·{" "}
                                    {preview.student_count} students
                                </span>
                            </div>
                        )
                    }
                >
                    {preview && (
                        <>
                            {/* Summary stats */}
                            <div className="subject-stats">
                                <div className="subject-stat">
                                    <span className="subject-stat__value">
                                        {stats.classAvg == null
                                            ? "—"
                                            : `${stats.classAvg}%`}
                                    </span>
                                    <span className="subject-stat__label">
                                        Class avg
                                    </span>
                                </div>
                                <div className="subject-stat">
                                    <span className="subject-stat__value">
                                        {stats.total}
                                    </span>
                                    <span className="subject-stat__label">
                                        Students
                                    </span>
                                </div>
                                <div className="subject-stat subject-stat--risk">
                                    <span className="subject-stat__value">
                                        {stats.atRisk}
                                    </span>
                                    <span className="subject-stat__label">
                                        At-risk
                                    </span>
                                </div>
                            </div>

                            {/* Top performers podium */}
                            {topThree.length > 0 && (
                                <div className="subject-podium">
                                    <div className="subject-podium__head">
                                        <TrophyFilled /> Top performers
                                    </div>
                                    <div className="subject-podium__row">
                                        {topThree.map((st, i) => (
                                            <div
                                                key={st.student_id}
                                                className={`subject-podium__item subject-podium__item--${i}`}
                                            >
                                                <span className="subject-podium__badge">
                                                    {i === 0 ? (
                                                        <CrownFilled
                                                            style={{
                                                                color: RANK_COLORS[0],
                                                            }}
                                                        />
                                                    ) : (
                                                        <TrophyFilled
                                                            style={{
                                                                color: RANK_COLORS[
                                                                    i
                                                                ],
                                                            }}
                                                        />
                                                    )}
                                                </span>
                                                <Avatar
                                                    size={44}
                                                    src={
                                                        st.image
                                                            ? `${PROFILE}${st.image}`
                                                            : null
                                                    }
                                                    icon={<UserOutlined />}
                                                />
                                                <span className="subject-podium__name">
                                                    {st.name}
                                                </span>
                                                <span className="subject-podium__avg">
                                                    {st.average}%
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Distribution bar */}
                            {stats.total > 0 && (
                                <div className="subject-dist">
                                    {[
                                        { k: "high", c: "#16a34a", label: "≥85%" },
                                        { k: "mid", c: "#d97706", label: "70–84%" },
                                        { k: "low", c: "#ef4444", label: "<70%" },
                                        { k: "idle", c: "#94a3b8", label: "Ungraded" },
                                    ].map(
                                        (seg) =>
                                            stats.dist[seg.k] > 0 && (
                                                <Tooltip
                                                    key={seg.k}
                                                    title={`${seg.label}: ${stats.dist[seg.k]}`}
                                                >
                                                    <span
                                                        className="subject-dist__seg"
                                                        style={{
                                                            flex: stats.dist[
                                                                seg.k
                                                            ],
                                                            background: seg.c,
                                                        }}
                                                    />
                                                </Tooltip>
                                            ),
                                    )}
                                </div>
                            )}

                            <Input
                                allowClear
                                size="large"
                                prefix={<SearchOutlined />}
                                placeholder="Search student…"
                                value={studentQuery}
                                onChange={(e) => setStudentQuery(e.target.value)}
                                className="subject-drawer__search"
                            />

                            <div className="subject-drawer__controls">
                                <Segmented
                                    size="small"
                                    value={sortBy}
                                    onChange={setSortBy}
                                    options={[
                                        { label: "Rank", value: "rank" },
                                        { label: "Name", value: "name" },
                                        { label: "Graded", value: "graded" },
                                    ]}
                                />
                                {preview.sections?.length > 1 && (
                                    <Select
                                        size="small"
                                        value={sectionFilter}
                                        onChange={setSectionFilter}
                                        style={{ minWidth: 130 }}
                                        options={[
                                            { value: "all", label: "All sections" },
                                            ...preview.sections.map((s) => ({
                                                value: s,
                                                label: `Sec ${s}`,
                                            })),
                                        ]}
                                    />
                                )}
                            </div>

                            {processedStudents.length === 0 ? (
                                <Empty
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                    description="No students"
                                />
                            ) : (
                                <div className="subject-students">
                                    {processedStudents.map((st, idx) => {
                                        // Rank badges only in full rank view.
                                        const rank = rankingActive ? idx : null;
                                        const atRisk =
                                            st.average == null ||
                                            st.average < 70;
                                        return (
                                            <div
                                                key={st.student_id}
                                                className={`subject-student${
                                                    rank != null && rank < 3
                                                        ? " subject-student--top"
                                                        : ""
                                                }${
                                                    atRisk
                                                        ? " subject-student--risk"
                                                        : ""
                                                }`}
                                            >
                                                <span className="subject-student__rank">
                                                    {rank != null &&
                                                    rank < 3 ? (
                                                        rank === 0 ? (
                                                            <CrownFilled
                                                                style={{
                                                                    color: RANK_COLORS[0],
                                                                }}
                                                            />
                                                        ) : (
                                                            <TrophyFilled
                                                                style={{
                                                                    color: RANK_COLORS[
                                                                        rank
                                                                    ],
                                                                }}
                                                            />
                                                        )
                                                    ) : (
                                                        rank != null
                                                            ? rank + 1
                                                            : ""
                                                    )}
                                                </span>
                                                <Avatar
                                                    size={38}
                                                    src={
                                                        st.image
                                                            ? `${PROFILE}${st.image}`
                                                            : null
                                                    }
                                                    icon={<UserOutlined />}
                                                />
                                                <div className="subject-student__body">
                                                    <span className="subject-student__name">
                                                        {st.name}
                                                    </span>
                                                    <span className="subject-student__meta">
                                                        {st.graded_count} graded
                                                        {st.section
                                                            ? ` · Sec ${st.section}`
                                                            : ""}
                                                    </span>
                                                </div>
                                                <span
                                                    className={`subject-student__avg subject-student__avg--${avgTone(
                                                        st.average,
                                                    )}`}
                                                >
                                                    {st.average == null
                                                        ? "—"
                                                        : `${st.average}%`}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </>
                    )}
                </Drawer>
            </div>
        </Layout>
    );
}
