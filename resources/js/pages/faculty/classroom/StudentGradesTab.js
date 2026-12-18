import React, { useMemo, useState } from "react";
import { Empty, Segmented, Skeleton, Tag, Typography } from "antd";
import {
    EditOutlined,
    FileDoneOutlined,
    RocketOutlined,
    TrophyOutlined,
} from "@ant-design/icons";
import { useParams } from "react-router-dom";

import useGradeSheet from "~/hooks/useGradeSheet";
import useProfile from "~/hooks/useProfile";
import {
    CLASS_WORK_TYPES,
    DEFAULT_WEIGHTS,
    QUARTERS,
} from "~/utils/constant";
import { descriptor, gradeColor } from "~/utils/grade";
import "./StudentGradesTab.scss";

const { Text, Title } = Typography;

const TYPE_ICON = {
    "written-work": <EditOutlined />,
    "performance-task": <RocketOutlined />,
    "quarterly-assessment": <FileDoneOutlined />,
};

const Grade = ({ value, size = "md" }) => {
    const blank = value === null || value === undefined || isNaN(value);
    return (
        <span
            className={`sg-grade sg-grade--${size}`}
            style={blank ? undefined : { color: gradeColor(value) }}
        >
            {blank ? "–" : value}
        </span>
    );
};

const StudentGradesTab = () => {
    const { id } = useParams();
    const { data: sheet, isLoading } = useGradeSheet(id);
    const { data: profile } = useProfile();

    const [quarter, setQuarter] = useState("first");

    const weights = sheet?.weights || DEFAULT_WEIGHTS;

    const row = useMemo(() => {
        const rows = sheet?.student_with_grades || [];
        if (!rows.length) return null;
        const ownId = profile?.profile?.id;
        return (
            rows.find((r) => Number(r.sid) === Number(ownId)) || rows[0]
        );
    }, [sheet, profile]);

    const quarterData = row?.quarters?.[quarter] || {};
    const components = quarterData.components || {};

    const columns = useMemo(() => {
        const byQuarter = sheet?.classwork?.[quarter] || {};
        return CLASS_WORK_TYPES.map((type) => ({
            ...type,
            items: byQuarter[type.key] || [],
            weight: weights[type.weightKey] ?? DEFAULT_WEIGHTS[type.weightKey],
        }));
    }, [sheet, quarter, weights]);

    const myScore = (item) =>
        item.scores?.find((s) => Number(s.student_id) === Number(row?.sid))
            ?.score;

    if (isLoading) return <Skeleton active paragraph={{ rows: 6 }} />;

    if (!row) {
        return (
            <Empty description="No grades yet — scores appear here once your teacher checks your work." />
        );
    }

    const quarterGrade = quarterData.quarterlyGrade;
    const finalGrade = row.finalGradeScore;

    return (
        <div className="sg">
            <Segmented
                block
                value={quarter}
                onChange={setQuarter}
                options={QUARTERS.map((q) => ({
                    value: q.key,
                    label: q.value,
                }))}
                className="sg__quarters"
            />

            <div className="sg__hero">
                <div className="sg__hero-main">
                    <Grade value={quarterGrade} size="xl" />
                    <span className="sg__hero-label">
                        {quarterGrade !== null && quarterGrade !== undefined
                            ? descriptor(quarterGrade)
                            : "No grade yet this quarter"}
                    </span>
                </div>
                {quarterData.initialGrade !== null &&
                    quarterData.initialGrade !== undefined && (
                        <div className="sg__hero-side">
                            <span>Initial Grade</span>
                            <Grade value={quarterData.initialGrade} />
                        </div>
                    )}
            </div>

            {columns.map((column) => {
                const part = components[column.weightKey] || {};
                return (
                    <div className="sg__component" key={column.key}>
                        <div className="sg__component-head">
                            <Title level={5}>
                                {TYPE_ICON[column.key]} {column.value}s
                            </Title>
                            <Tag>{column.weight}%</Tag>
                        </div>

                        {column.items.length ? (
                            <div className="sg__items">
                                {column.items.map((item) => {
                                    const score = myScore(item);
                                    const possible = Number(
                                        item.points_possible || 0,
                                    );
                                    const blank =
                                        score === null ||
                                        score === undefined ||
                                        score === "";
                                    const low =
                                        !blank &&
                                        possible > 0 &&
                                        Number(score) / possible < 0.5;
                                    return (
                                        <div
                                            className={`sg__item${low ? " is-low" : ""}`}
                                            key={item.id}
                                        >
                                            <span className="sg__item-title">
                                                {item.title || "Activity"}
                                            </span>
                                            <span className="sg__item-score">
                                                <strong>
                                                    {blank ? "–" : score}
                                                </strong>
                                                <em>/ {possible}</em>
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <Text
                                type="secondary"
                                className="sg__component-empty"
                            >
                                No {column.value.toLowerCase()}s this quarter
                                yet.
                            </Text>
                        )}

                        <div className="sg__component-foot">
                            <span>
                                Total <strong>{part.earned ?? 0}</strong>
                            </span>
                            <span>
                                PS <strong>{part.percentageScore ?? 0}</strong>
                            </span>
                            <span>
                                WS <strong>{part.weightedScore ?? 0}</strong>
                            </span>
                        </div>
                    </div>
                );
            })}

            <div className="sg__final">
                <div className="sg__final-head">
                    <Title level={5}>
                        <TrophyOutlined /> Final Grade
                    </Title>
                    <Text type="secondary">
                        Average of quarters · passing is 75
                    </Text>
                </div>
                <div className="sg__final-quarters">
                    {QUARTERS.map((q, index) => (
                        <div className="sg__final-q" key={q.key}>
                            <span>{q.short}</span>
                            <Grade
                                value={
                                    row[`q${index + 1}GradeScore`] ?? null
                                }
                            />
                        </div>
                    ))}
                    <div className="sg__final-q sg__final-q--result">
                        <span>Final</span>
                        <Grade value={finalGrade} size="lg" />
                    </div>
                </div>
                {finalGrade !== null && finalGrade !== undefined && (
                    <div className="sg__final-meta">
                        <Tag
                            color={
                                Number(finalGrade) >= 75 ? "green" : "red"
                            }
                        >
                            {Number(finalGrade) >= 75 ? "Passed" : "Failed"}
                        </Tag>
                        <Text type="secondary">{descriptor(finalGrade)}</Text>
                    </div>
                )}
            </div>
        </div>
    );
};

export default StudentGradesTab;
