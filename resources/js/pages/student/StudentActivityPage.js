import React, { useMemo } from "react";
import { Button, Empty, Skeleton, Tag, Typography } from "antd";
import {
    ArrowLeftOutlined,
    BookOutlined,
    CalendarOutlined,
    ClockCircleOutlined,
    EnvironmentOutlined,
    HistoryOutlined,
    RightOutlined,
    TeamOutlined,
    UserOutlined,
} from "@ant-design/icons";
import { useHistory, useParams } from "react-router-dom";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

import StudentShell from "./StudentShell";
import { useStudentActivity } from "~/hooks/useStudentPortal";
import "./StudentPages.scss";

dayjs.extend(relativeTime);

const { Title, Text } = Typography;

const ACTIVITY_COLORS = {
    grade: "gold",
    score: "gold",
    quiz: "purple",
    classwork: "blue",
    attendance: "green",
    submission: "cyan",
    comment: "geekblue",
};

const activityColor = (type) => {
    const key = (type || "").toLowerCase();
    const match = Object.keys(ACTIVITY_COLORS).find((k) => key.includes(k));
    return match ? ACTIVITY_COLORS[match] : "blue";
};

const prettyLabel = (key) =>
    String(key)
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

const formatTime = (time) => {
    if (!time) return null;
    const parsed = dayjs(time, "HH:mm:ss");
    return parsed.isValid() ? parsed.format("h:mm A") : time;
};

export default function StudentActivityPage() {
    const history = useHistory();
    const { id } = useParams();
    const { data: activity, isFetching, isError } = useStudentActivity(id);

    const goBack = () =>
        history.length > 2
            ? history.goBack()
            : history.push("/student-dashboard");

    const classroom = activity?.classroom;

    const metaEntries = useMemo(() => {
        const meta = activity?.meta;
        if (!meta || typeof meta !== "object") return [];
        return Object.entries(meta).filter(
            ([, value]) =>
                value !== null &&
                value !== "" &&
                ["string", "number", "boolean"].includes(typeof value),
        );
    }, [activity]);

    const schedule = classroom
        ? [
              classroom.day,
              [formatTime(classroom.time_in), formatTime(classroom.time_out)]
                  .filter(Boolean)
                  .join(" – "),
          ]
              .filter(Boolean)
              .join(" • ")
        : null;

    return (
        <StudentShell title="Activity Details">
            <div className="student-page student-activity-details">
                <div className="student-detail__topbar">
                    <Button
                        type="text"
                        icon={<ArrowLeftOutlined />}
                        onClick={goBack}
                        className="student-detail__back"
                    >
                        Back
                    </Button>
                </div>

                {isFetching && !activity ? (
                    <Skeleton active paragraph={{ rows: 6 }} />
                ) : isError || !activity?.id ? (
                    <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description="We couldn't find this activity."
                    >
                        <Button type="primary" onClick={goBack}>
                            Go back
                        </Button>
                    </Empty>
                ) : (
                    <>
                        <section className="student-detail__card">
                            <div className="student-detail__tags">
                                <Tag color={activityColor(activity.type)}>
                                    {(activity.type || "update")
                                        .replace(/_/g, " ")
                                        .toLowerCase()}
                                </Tag>
                                <span className="student-detail__time">
                                    <HistoryOutlined />{" "}
                                    {activity.created_at
                                        ? `${dayjs(activity.created_at).format(
                                              "MMM D, YYYY • h:mm A",
                                          )} (${dayjs(activity.created_at).fromNow()})`
                                        : ""}
                                </span>
                            </div>
                            <Title level={4}>{activity.title}</Title>
                            {activity.description && (
                                <Text className="student-detail__desc">
                                    {activity.description}
                                </Text>
                            )}

                            {metaEntries.length > 0 && (
                                <div className="student-detail__meta">
                                    {metaEntries.map(([key, value]) => (
                                        <div
                                            key={key}
                                            className="student-detail__meta-row"
                                        >
                                            <span>{prettyLabel(key)}</span>
                                            <strong>{String(value)}</strong>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        {classroom && (
                            <section className="student-detail__card">
                                <div className="student-detail__section-title">
                                    <BookOutlined /> Classroom
                                </div>
                                <div className="student-detail__class-name">
                                    <strong>
                                        {classroom.subject_name ||
                                            classroom.class_name ||
                                            "Class"}
                                    </strong>
                                    {classroom.subject_code && (
                                        <Tag>{classroom.subject_code}</Tag>
                                    )}
                                </div>
                                {classroom.class_name &&
                                    classroom.subject_name && (
                                        <Text type="secondary">
                                            {classroom.class_name}
                                        </Text>
                                    )}

                                <div className="student-detail__class-facts">
                                    {classroom.teacher && (
                                        <span>
                                            <UserOutlined /> {classroom.teacher}
                                        </span>
                                    )}
                                    {classroom.section && (
                                        <span>
                                            <TeamOutlined /> {classroom.section}
                                        </span>
                                    )}
                                    {schedule && (
                                        <span>
                                            <CalendarOutlined /> {schedule}
                                        </span>
                                    )}
                                    {classroom.room && (
                                        <span>
                                            <EnvironmentOutlined />{" "}
                                            {classroom.room}
                                        </span>
                                    )}
                                </div>

                                {classroom.slug && (
                                    <Button
                                        block
                                        type="primary"
                                        className="student-detail__open-class"
                                        onClick={() =>
                                            history.push(
                                                `/classroom-details/${classroom.slug}`,
                                            )
                                        }
                                    >
                                        Open Classroom <RightOutlined />
                                    </Button>
                                )}
                            </section>
                        )}

                        {!classroom && (
                            <div className="student-empty-note">
                                <Text type="secondary">
                                    <ClockCircleOutlined /> This update isn&apos;t
                                    linked to a specific class.
                                </Text>
                            </div>
                        )}
                    </>
                )}
            </div>
        </StudentShell>
    );
}
