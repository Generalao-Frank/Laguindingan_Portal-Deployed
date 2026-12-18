import React from "react";
import { List, Tag, Typography, Empty, Skeleton } from "antd";
import { HistoryOutlined, RightOutlined } from "@ant-design/icons";
import { useHistory } from "react-router-dom";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

import StudentShell from "./StudentShell";
import { useStudentActivities } from "~/hooks/useStudentPortal";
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

export default function StudentActivitiesPage() {
    const history = useHistory();
    // Kunin lahat para sure na kasama lahat ng activities
    const { data: activityPage, isFetching } = useStudentActivities(50); 
    const activities = activityPage?.data || [];

    return (
        <StudentShell title="Recent Activity">
            <div className="student-page">
                <div className="student-page__head">
                    <Title level={4}>
                        <HistoryOutlined /> Recent Activity
                    </Title>
                    <Text type="secondary">
                        Updates, submissions, and graded items from your classes.
                    </Text>
                </div>

                <section className="student-section">
                    {isFetching && !activityPage ? (
                        <Skeleton active paragraph={{ rows: 6 }} />
                    ) : activities.length ? (
                        <div className="student-activity">
                            {activities.map((activity) => (
                                <button
                                    key={activity.id}
                                    type="button"
                                    className="student-activity__item"
                                    onClick={() =>
                                        history.push(`/student-activities/${activity.id}`)
                                    }
                                >
                                    <span className="student-activity__dot" />
                                    <div className="student-activity__body">
                                        <div className="student-activity__top">
                                            <Tag color={activityColor(activity.type)}>
                                                {(activity.type || "update")
                                                    .replace(/_/g, " ")
                                                    .toLowerCase()}
                                            </Tag>
                                            <span className="student-activity__time">
                                                {activity.created_at
                                                    ? dayjs(activity.created_at).fromNow()
                                                    : ""}
                                            </span>
                                        </div>
                                        <strong>{activity.title}</strong>
                                        {(activity.description || activity.class_name) && (
                                            <span className="student-activity__desc">
                                                {[activity.class_name, activity.description]
                                                    .filter(Boolean)
                                                    .join(" — ")}
                                            </span>
                                        )}
                                    </div>
                                    <RightOutlined className="student-activity__chevron" />
                                </button>
                            ))}
                        </div>
                    ) : (
                        <Empty description="No activity yet. Updates from your classes will show up here." />
                    )}
                </section>
            </div>
        </StudentShell>
    );
}