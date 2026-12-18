import React, { useState } from "react";
import { Badge, Empty, Segmented, Skeleton, Tag, Typography } from "antd";
import {
    CalendarOutlined,
    CarryOutOutlined,
    WarningOutlined,
} from "@ant-design/icons";
import { useHistory } from "react-router-dom";
import dayjs from "dayjs";

import StudentShell from "./StudentShell";
import { useStudentDueWork } from "~/hooks/useStudentPortal";
import "./StudentPages.scss";

const { Title, Text } = Typography;

const TYPE_COLORS = {
    assignment: "blue",
    quiz: "purple",
    exam: "magenta",
    activity: "cyan",
    project: "geekblue",
};

const dueLabel = (dueDate, overdue) => {
    if (!dueDate) return "No due date";
    const due = dayjs(dueDate);
    const diff = due.startOf("day").diff(dayjs().startOf("day"), "day");
    if (overdue || diff < 0) {
        const days = Math.abs(diff);
        return days === 0
            ? "Was due today"
            : `${days} day${days > 1 ? "s" : ""} overdue`;
    }
    if (diff === 0) return `Today, ${due.format("h:mm A")}`;
    if (diff === 1) return `Tomorrow, ${due.format("h:mm A")}`;
    return due.format("ddd, MMM D • h:mm A");
};

const TodoList = ({ items, overdue, onOpen }) =>
    items.length ? (
        <div className="student-list">
            {items.map((item) => (
                <button
                    key={item.classwork_id}
                    type="button"
                    className={`student-list__item${overdue ? " is-overdue" : ""}`}
                    onClick={() => onOpen(item.class_slug)}
                >
                    <div className="student-list__main">
                        <strong>{item.title}</strong>
                        <span className="student-list__meta">
                            {item.subject || item.class_name}
                            {item.points_possible
                                ? ` • ${item.points_possible} pts`
                                : ""}
                        </span>
                    </div>
                    <div className="student-list__side">
                        <Tag
                            color={
                                TYPE_COLORS[(item.type || "").toLowerCase()] ||
                                "default"
                            }
                        >
                            {item.type || "task"}
                        </Tag>
                        <span
                            className={`student-due student-due--${overdue ? "danger" : "muted"}`}
                        >
                            <CalendarOutlined />{" "}
                            {dueLabel(item.due_date, overdue)}
                        </span>
                    </div>
                </button>
            ))}
        </div>
    ) : (
        <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
                overdue
                    ? "No missing work. You're all caught up! 🎉"
                    : "Nothing due in the next 7 days."
            }
        />
    );

export default function StudentTodosPage() {
    const history = useHistory();
    const { data, isFetching } = useStudentDueWork();
    const [view, setView] = useState("upcoming");

    const upcoming = data?.upcoming || [];
    const missing = data?.missing || [];

    const openClass = (slug) =>
        slug && history.push(`/classroom-details/${slug}`);

    return (
        <StudentShell title="To-dos">
            <div className="student-page">
                <div className="student-page__head">
                    <Title level={4}>
                        <CarryOutOutlined /> My To-dos
                    </Title>
                    <Text type="secondary">
                        Assigned work due soon, and anything you&apos;ve missed
                        in the last 30 days.
                    </Text>
                </div>

                <Segmented
                    block
                    value={view}
                    onChange={setView}
                    className="student-segmented"
                    options={[
                        {
                            value: "upcoming",
                            label: (
                                <span className="student-segmented__opt">
                                    Upcoming{" "}
                                    <Badge
                                        count={upcoming.length}
                                        size="small"
                                        color="#2e3192"
                                    />
                                </span>
                            ),
                        },
                        {
                            value: "missing",
                            label: (
                                <span className="student-segmented__opt">
                                    <WarningOutlined /> Missing{" "}
                                    <Badge
                                        count={missing.length}
                                        size="small"
                                        color="#ed1c24"
                                    />
                                </span>
                            ),
                        },
                    ]}
                />

                {isFetching && !data ? (
                    <Skeleton active paragraph={{ rows: 5 }} />
                ) : view === "upcoming" ? (
                    <TodoList
                        items={upcoming}
                        overdue={false}
                        onOpen={openClass}
                    />
                ) : (
                    <TodoList items={missing} overdue onOpen={openClass} />
                )}
            </div>
        </StudentShell>
    );
}
