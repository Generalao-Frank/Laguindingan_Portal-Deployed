import React from "react";
import { Empty, Skeleton, Tag, Typography } from "antd";
import { FileTextOutlined, TrophyOutlined } from "@ant-design/icons";
import dayjs from "dayjs";

import StudentShell from "./StudentShell";
import { useStudentAcademicRecord } from "~/hooks/useStudentPortal";
import "./StudentPages.scss";

const { Title, Text } = Typography;

const gradeTone = (grade) => {
    if (grade === null || grade === undefined || grade === "") return "muted";
    const g = Number(grade);
    if (Number.isNaN(g)) return "muted";
    if (g >= 90) return "green";
    if (g >= 85) return "blue";
    if (g >= 80) return "amber";
    if (g >= 75) return "orange";
    return "red";
};

const GradeChip = ({ label, value }) => (
    <div className={`student-grade-chip student-grade-chip--${gradeTone(value)}`}>
        <span>{label}</span>
        <strong>{value ?? "—"}</strong>
    </div>
);

export default function StudentRecordsPage() {
    const { data, isFetching } = useStudentAcademicRecord();

    const terms = data?.terms || [];

    return (
        <StudentShell title="Grades">
            <div className="student-page">
                <div className="student-page__head">
                    <Title level={4}>
                        <FileTextOutlined /> Academic Records
                    </Title>
                    <Text type="secondary">
                        Official grades released by your teachers, grouped by
                        school year.
                        {data?.student?.lrn ? ` LRN: ${data.student.lrn}` : ""}
                    </Text>
                </div>

                {isFetching && !data ? (
                    <Skeleton active paragraph={{ rows: 6 }} />
                ) : terms.length ? (
                    terms.map((term) => (
                        <section
                            className="student-section student-term"
                            key={term.school_year}
                        >
                            <div className="student-term__head">
                                <div>
                                    <Title level={5}>
                                        S.Y. {term.school_year}
                                    </Title>
                                    {term.descriptor && (
                                        <Text type="secondary">
                                            {term.descriptor}
                                        </Text>
                                    )}
                                </div>
                                {term.average !== null &&
                                    term.average !== undefined && (
                                        <div
                                            className={`student-term__avg student-term__avg--${gradeTone(term.average)}`}
                                        >
                                            <TrophyOutlined />
                                            <div>
                                                <strong>{term.average}</strong>
                                                <span>General Average</span>
                                            </div>
                                        </div>
                                    )}
                            </div>

                            <div className="student-term__subjects">
                                {(term.subjects || []).map((subject) => (
                                    <div
                                        className="student-subject"
                                        key={subject.class_id}
                                    >
                                        <div className="student-subject__info">
                                            <strong>
                                                {subject.subject ||
                                                    subject.class_name}
                                            </strong>
                                            <span>
                                                {[
                                                    subject.faculty,
                                                    subject.section,
                                                ]
                                                    .filter(Boolean)
                                                    .join(" • ")}
                                            </span>
                                        </div>

                                        {subject.status === "released" ? (
                                            <div className="student-subject__grades">
                                                <GradeChip
                                                    label="Q1"
                                                    value={subject.q1_grade}
                                                />
                                                <GradeChip
                                                    label="Q2"
                                                    value={subject.q2_grade}
                                                />
                                                <GradeChip
                                                    label="Q3"
                                                    value={subject.q3_grade}
                                                />
                                                <GradeChip
                                                    label="Final"
                                                    value={subject.final_grade}
                                                />
                                            </div>
                                        ) : (
                                            <Tag className="student-subject__pending">
                                                Grades not yet released
                                            </Tag>
                                        )}

                                        {subject.remarks && (
                                            <Text
                                                type="secondary"
                                                className="student-subject__remarks"
                                            >
                                                {subject.remarks}
                                            </Text>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>
                    ))
                ) : (
                    <Empty
                        description="No academic records yet. Grades appear here once your teachers submit them and the school approves."
                        imageStyle={{ height: 100 }}
                    />
                )}
            </div>
        </StudentShell>
    );
}
