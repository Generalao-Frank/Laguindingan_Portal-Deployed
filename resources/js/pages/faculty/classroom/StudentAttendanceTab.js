import React, { useMemo } from "react";
import { Card, Empty, Tag, Typography } from "antd";
import {
    CalendarOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    CloseCircleOutlined,
    SafetyCertificateOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import "./StudentAttendanceTab.scss";

const { Text, Title } = Typography;

const STATUS_META = {
    present: { label: "Present", color: "green", icon: <CheckCircleOutlined /> },
    late: { label: "Late", color: "gold", icon: <ClockCircleOutlined /> },
    excused: {
        label: "Excused",
        color: "blue",
        icon: <SafetyCertificateOutlined />,
    },
    absent: { label: "Absent", color: "red", icon: <CloseCircleOutlined /> },
};

const StudentAttendanceTab = ({ attendance }) => {
    const { rows, summary } = useMemo(() => {
        const records = Array.isArray(attendance?.attendances)
            ? attendance.attendances
            : [];
        const dates = Array.isArray(attendance?.attendance_dates)
            ? attendance.attendance_dates
            : [];

        const byDate = {};
        records.forEach((record) => {
            const day = String(record?.date_time || "").split(" ")[0];
            if (day) byDate[day] = record;
        });

        const list = [...dates]
            .sort((a, b) => (a < b ? 1 : -1))
            .map((date) => ({
                date,
                record: byDate[date] || null,
                status: byDate[date]?.status || null,
            }));

        const counts = { present: 0, late: 0, excused: 0, absent: 0 };
        list.forEach((row) => {
            if (row.status && counts[row.status] !== undefined) {
                counts[row.status] += 1;
            }
        });
        const attended = counts.present + counts.late + counts.excused;
        const rate = dates.length
            ? Math.round((attended / dates.length) * 100)
            : null;

        return { rows: list, summary: { ...counts, rate, total: dates.length } };
    }, [attendance]);

    return (
        <div className="my-attendance">
            <div className="my-attendance__stats">
                <div className="my-attendance__stat my-attendance__stat--rate">
                    <strong>
                        {summary.rate === null ? "—" : `${summary.rate}%`}
                    </strong>
                    <span>Attendance</span>
                </div>
                <div className="my-attendance__stat">
                    <strong>{summary.present}</strong>
                    <span>Present</span>
                </div>
                <div className="my-attendance__stat">
                    <strong>{summary.late}</strong>
                    <span>Late</span>
                </div>
                <div className="my-attendance__stat">
                    <strong>{summary.excused}</strong>
                    <span>Excused</span>
                </div>
                <div className="my-attendance__stat">
                    <strong>{summary.absent}</strong>
                    <span>Absent</span>
                </div>
            </div>

            <Card className="my-attendance__card">
                <Title level={5} className="my-attendance__title">
                    <CalendarOutlined /> My Attendance Record
                </Title>

                {rows.length === 0 ? (
                    <Empty description="No attendance sessions yet for this class." />
                ) : (
                    <div className="my-attendance__list">
                        {rows.map((row) => {
                            const meta = row.status
                                ? STATUS_META[row.status]
                                : null;
                            const time = row.record?.date_time
                                ? dayjs(row.record.date_time).format("h:mm A")
                                : null;
                            return (
                                <div
                                    className="my-attendance__row"
                                    key={row.date}
                                >
                                    <div className="my-attendance__date">
                                        <strong>
                                            {dayjs(row.date).format(
                                                "MMM D, YYYY",
                                            )}
                                        </strong>
                                        <span>
                                            {dayjs(row.date).format("dddd")}
                                            {time ? ` • ${time}` : ""}
                                        </span>
                                    </div>
                                    {meta ? (
                                        <Tag
                                            color={meta.color}
                                            icon={meta.icon}
                                            className="my-attendance__tag"
                                        >
                                            {meta.label}
                                        </Tag>
                                    ) : (
                                        <Tag className="my-attendance__tag">
                                            Not recorded
                                        </Tag>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                <Text type="secondary" className="my-attendance__note">
                    If an absence is wrong or you have an excuse letter, talk to
                    your teacher.
                </Text>
            </Card>
        </div>
    );
};

export default StudentAttendanceTab;
