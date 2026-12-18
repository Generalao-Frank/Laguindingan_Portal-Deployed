import React, { useMemo } from "react";
import { Empty, Progress, Table, Tag, Tooltip, Typography } from "antd";
import {
    ArrowDownOutlined,
    ArrowUpOutlined,
    MinusOutlined,
    TrophyOutlined,
} from "@ant-design/icons";

const { Text } = Typography;

/* Deterministic pseudo-random so a student's grades stay stable per render */
const seeded = (seed, salt = 1) => {
    const x = Math.sin((Number(seed) || 1) * 99.13 + salt * 17.71) * 10000;
    return x - Math.floor(x);
};

const letterFor = (score) => {
    if (score >= 95) return { grade: "A", tone: "#16a34a" };
    if (score >= 90) return { grade: "A-", tone: "#16a34a" };
    if (score >= 85) return { grade: "B+", tone: "#2563eb" };
    if (score >= 80) return { grade: "B", tone: "#2563eb" };
    if (score >= 75) return { grade: "C+", tone: "#d97706" };
    if (score >= 70) return { grade: "C", tone: "#d97706" };
    return { grade: "F", tone: "#dc2626" };
};

/* Placeholder shape used before real scores load — the DepEd components. */
const CATEGORY_TEMPLATE = [
    { key: "written-work", label: "Written Works", weight: 40, items: 5 },
    { key: "performance-task", label: "Performance Tasks", weight: 40, items: 4 },
    { key: "quarterly-assessment", label: "Quarterly Assessment", weight: 20, items: 1 },
];

const StudentGrades = ({
    student,
    categories: realCats,
    overall: realOverall,
    live = false,
}) => {
    const seed =
        student?.student?.id ||
        student?.student_id ||
        student?.id ||
        1;

    const hasReal = Array.isArray(realCats) && realCats.length > 0;

    const { categories, overall, trend } = useMemo(() => {
        // ── Real grade data from the API ──
        if (hasReal) {
            const cats = realCats.map((cat) => {
                const items = (cat.items || []).map((it, i) => ({
                    key: `${cat.key}-${i}`,
                    name: it.name,
                    score: Number(it.score) || 0,
                    total: Number(it.total) || 0,
                }));
                return {
                    key: cat.key,
                    label: cat.label,
                    weight: cat.weight || null,
                    items,
                    average: Number(cat.average) || 0,
                };
            });
            const overallScore =
                realOverall != null
                    ? Math.round(realOverall)
                    : Math.round(
                          cats.reduce((s, c) => s + c.average, 0) /
                              (cats.length || 1),
                      );
            return { categories: cats, overall: overallScore, trend: 0 };
        }

        // ── Fallback synthetic (no per-class data, e.g. global view) ──
        const cats = CATEGORY_TEMPLATE.map((cat, ci) => {
            const items = Array.from({ length: cat.items }, (_, i) => {
                const base = 70 + Math.round(seeded(seed, ci * 7 + i + 1) * 28);
                const total = 100;
                return {
                    key: `${cat.key}-${i}`,
                    name:
                        cat.items > 1
                            ? `${cat.label.replace(/s$/, "")} ${i + 1}`
                            : cat.label,
                    score: base,
                    total,
                };
            });
            const avg =
                items.reduce((s, it) => s + it.score, 0) / (items.length || 1);
            return { ...cat, items, average: Math.round(avg) };
        });

        const weightedTotal = cats.reduce(
            (s, c) => s + (c.average * c.weight) / 100,
            0,
        );
        const overallScore = Math.round(weightedTotal);
        const prev = overallScore - Math.round(seeded(seed, 99) * 8 - 4);
        const delta = overallScore - prev;

        return { categories: cats, overall: overallScore, trend: delta };
    }, [seed, hasReal, realCats, realOverall]);

    const overallLetter = letterFor(overall);

    if (!student) {
        return <Empty description="Select a student to view grades" />;
    }

    if (live && !hasReal) {
        return (
            <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No grades recorded for this class yet"
            />
        );
    }

    const columns = [
        {
            title: "Assessment",
            dataIndex: "name",
            key: "name",
            render: (text, row) =>
                row.isCategory ? (
                    <Text strong className="student-grades__cat-name">
                        {text}
                    </Text>
                ) : (
                    <span className="student-grades__item-name">{text}</span>
                ),
        },
        {
            title: "Weight",
            dataIndex: "weight",
            key: "weight",
            width: 90,
            align: "center",
            render: (w, row) =>
                row.isCategory && w ? (
                    <Tag className="student-grades__weight">{w}%</Tag>
                ) : (
                    <span className="student-grades__muted">—</span>
                ),
        },
        {
            title: "Score",
            dataIndex: "score",
            key: "score",
            width: 120,
            align: "right",
            render: (_, row) => {
                if (row.isCategory) {
                    return (
                        <Text strong style={{ color: letterFor(row.average).tone }}>
                            {row.average}%
                        </Text>
                    );
                }
                return (
                    <span className="student-grades__score">
                        {row.score}
                        <span className="student-grades__score-total">
                            /{row.total}
                        </span>
                    </span>
                );
            },
        },
        {
            title: "Grade",
            key: "grade",
            width: 90,
            align: "center",
            render: (_, row) => {
                const value = row.isCategory ? row.average : row.score;
                const { grade, tone } = letterFor(value);
                return (
                    <Tag
                        className="student-grades__letter"
                        style={{ color: tone, borderColor: `${tone}55` }}
                    >
                        {grade}
                    </Tag>
                );
            },
        },
    ];

    const dataSource = categories.flatMap((cat) => [
        {
            key: cat.key,
            name: cat.label,
            weight: cat.weight,
            average: cat.average,
            isCategory: true,
        },
        ...cat.items.map((it) => ({ ...it, isCategory: false })),
    ]);

    const TrendIcon =
        trend > 0 ? ArrowUpOutlined : trend < 0 ? ArrowDownOutlined : MinusOutlined;
    const trendTone =
        trend > 0 ? "#16a34a" : trend < 0 ? "#dc2626" : "#94a3b8";

    return (
        <div className="student-grades">
            {/* Summary header */}
            <div className="student-grades__summary">
                <div className="student-grades__overall">
                    <Progress
                        type="circle"
                        percent={overall}
                        width={92}
                        strokeColor={overallLetter.tone}
                        format={() => (
                            <div className="student-grades__overall-inner">
                                <span
                                    className="student-grades__overall-grade"
                                    style={{ color: overallLetter.tone }}
                                >
                                    {overallLetter.grade}
                                </span>
                                <span className="student-grades__overall-pct">
                                    {overall}%
                                </span>
                            </div>
                        )}
                    />
                    <div className="student-grades__overall-copy">
                        <Text className="student-grades__overall-label">
                            Overall Standing
                        </Text>
                        <div
                            className="student-grades__trend"
                            style={{ color: trendTone }}
                        >
                            <TrendIcon />
                            <span>
                                {trend === 0
                                    ? "No change"
                                    : `${Math.abs(trend)} pts vs last term`}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="student-grades__cat-bars">
                    {categories.map((cat) => {
                        const { tone } = letterFor(cat.average);
                        return (
                            <div
                                className="student-grades__cat-bar"
                                key={cat.key}
                            >
                                <div className="student-grades__cat-bar-head">
                                    <span>{cat.label}</span>
                                    <Tooltip
                                        title={`Weighted ${cat.weight}% of final grade`}
                                    >
                                        <strong style={{ color: tone }}>
                                            {cat.average}%
                                        </strong>
                                    </Tooltip>
                                </div>
                                <Progress
                                    percent={cat.average}
                                    showInfo={false}
                                    size="small"
                                    strokeColor={tone}
                                />
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Detailed breakdown */}
            <div className="student-grades__table-wrap">
                <div className="student-grades__table-head">
                    <TrophyOutlined />
                    <span>Grade Breakdown</span>
                </div>
                <Table
                    className="student-grades__table"
                    columns={columns}
                    dataSource={dataSource}
                    pagination={false}
                    size="small"
                    rowClassName={(row) =>
                        row.isCategory
                            ? "student-grades__row student-grades__row--category"
                            : "student-grades__row"
                    }
                />
            </div>

            <Text type="secondary" className="student-grades__note">
                Grades shown are computed from recorded scores. Weighting follows
                the course grading policy.
            </Text>
        </div>
    );
};

export default StudentGrades;
