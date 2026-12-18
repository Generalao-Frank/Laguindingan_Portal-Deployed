import React, { useEffect, useMemo, useState } from "react";
import {
    Avatar,
    Badge,
    Button,
    Card,
    Empty,
    Input,
    Progress,
    Spin,
    Typography,
    message,
} from "antd";
import {
    BellOutlined,
    BookOutlined,
    CheckCircleFilled,
    CheckCircleOutlined,
    EnvironmentOutlined,
    LineChartOutlined,
    LockFilled,
    MoreOutlined,
    RiseOutlined,
    RocketOutlined,
    SearchOutlined,
    TeamOutlined,
    UserOutlined,
} from "@ant-design/icons";
import { useMutation, useQueryClient } from "react-query";
import { useHistory } from "react-router-dom";
import dayjs from "dayjs";

import { Layout } from "~/components";
import "./ClassroomPage.scss";
import FormAddClassroom from "./FormAddClassroom";
import ClassroomCard, { normalizeClassroom } from "./ClassroomCard";
import useClassroom from "~/hooks/useClassroom";
import useClassroomStore from "~/states/classroomState";
import { DEFAULT_BANNER, HERO_IMAGE, PROFILE } from "~/utils/constant";
import { getStorage } from "~/utils/helper";

const { Title, Text } = Typography;

/* ---- Day-aware sorting (mirrors the mobile ClassroomListScreen) ---- */
const DAY_LOOKUP = {
    Sun: ["sunday", "sun"],
    Mon: ["monday", "mon"],
    Tue: ["tuesday", "tue", "tues"],
    Wed: ["wednesday", "wed"],
    Thu: ["thursday", "thu", "thurs"],
    Fri: ["friday", "fri"],
    Sat: ["saturday", "sat"],
};
const DAY_KEY_TO_DOW = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

const matchesDay = (itemDay, key) => {
    if (!itemDay) return false;
    const haystack = String(itemDay).toLowerCase();
    return (DAY_LOOKUP[key] || []).some((n) => haystack.includes(n));
};

/* Days until a class's day, counting from today (today = 0 … 6). Unknown sinks. */
const daysFromToday = (itemDay) => {
    if (!itemDay) return Infinity;
    const todayDow = dayjs().day();
    let best = Infinity;
    for (const key of Object.keys(DAY_KEY_TO_DOW)) {
        if (matchesDay(itemDay, key)) {
            const diff = (DAY_KEY_TO_DOW[key] - todayDow + 7) % 7;
            if (diff < best) best = diff;
        }
    }
    return best;
};

/* Minutes-since-midnight for a "HH:mm:ss" start time, for same-day ordering. */
const startMinutes = (timeIn) => {
    if (!timeIn) return Infinity;
    const t = dayjs(timeIn, "HH:mm:ss");
    return t.isValid() ? t.hour() * 60 + t.minute() : Infinity;
};

export default function ClassroomMainPage({ isMobile = false }) {
    const history = useHistory();
    const queryClient = useQueryClient();
    const role = getStorage("userRole");

    const { data: classrooms, isFetching } = useClassroom();
    const { storeClassroom, setField, classroom } = useClassroomStore();

    const [query, setQuery] = useState("");

    const mutation = useMutation(storeClassroom, {
        onMutate: () => {
            setField("isSubmit", true);
        },
        onSuccess: (data) => {
            if (data && !data?.error) {
                queryClient.invalidateQueries("classroom-list");
                const action = data?.data === "saved" ? "created" : "saved";
                message.success(`Classroom successfully ${action}!`);
                setField("formClassroom", false);
                setField("isClear", true);
                setField("isSubmit", false);
                setField("classroom", null);
                return;
            }

            setField("isSubmit", false);
        },
        onError: () => {
            message.error("Failed to create classroom. Please try again.");
            setField("isSubmit", false);
        },
    });

    const classroomList = useMemo(() => {
        if (!Array.isArray(classrooms)) {
            return [];
        }
        return classrooms.map((item, index) => normalizeClassroom(item, index));
    }, [classrooms]);

    const filteredClassrooms = useMemo(() => {
        const loweredQuery = query.trim().toLowerCase();

        const filtered = classroomList.filter((item) => {
            const searchable = [
                item?.subjectName,
                item?.subjectCode,
                item?.class_name,
                item?.sectionLabel,
                item?.roomLabel,
                item?.day,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            return !loweredQuery || searchable.includes(loweredQuery);
        });

        /* Today's classes on top, then upcoming days in order, earliest start
         * first within the same day. Original order is the stable tiebreaker. */
        return filtered
            .map((item, i) => ({ item, i }))
            .sort((a, b) => {
                const dayDiff =
                    daysFromToday(a.item.day) - daysFromToday(b.item.day);
                if (dayDiff !== 0) return dayDiff;
                const timeDiff =
                    startMinutes(a.item.time_in) - startMinutes(b.item.time_in);
                if (timeDiff !== 0) return timeDiff;
                return a.i - b.i;
            })
            .map(({ item }) => item);
    }, [classroomList, query]);

    const boardStats = useMemo(() => {
        const totalClassrooms = classroomList.length;
        const totalStudents = classroomList.reduce(
            (sum, item) => sum + item.studentCount,
            0,
        );
        const activeClasses = classroomList.filter(
            (item) => !item?.is_locked,
        ).length;
        return {
            totalClassrooms,
            totalStudents,
            activeClasses,
        };
    }, [classroomList]);

    const handleNavigate = (slug) => {
        history.push(`/classroom-details/${slug}`);
    };

    return (
        <Layout>
            <div className="classroom-board global-page-background app-page-board">
                <div className="app-page-header classroom-board__header">
                    <div className="app-page-intro">
                        <Badge
                            count={`${boardStats.activeClasses} active`}
                            className="app-page-badge"
                        />
                        <Title level={2}>My Classrooms</Title>
                        <Text>
                            Manage your class sections, schedules, students, and
                            learning materials — all in one place.
                        </Text>
                    </div>

                    <div className="classroom-board__tools">
                        <Input
                            allowClear
                            size={isMobile ? "middle" : "large"}
                            prefix={<SearchOutlined />}
                            placeholder="Search by subject, code, section or room…"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            className="classroom-board__search"
                        />

                    </div>
                </div>

                <div className="app-page-stats">
                    <div className="app-page-stat app-page-stat--blue">
                        <BookOutlined />
                        <div>
                            <strong>{boardStats.totalClassrooms}</strong>
                            <span>Total Classes</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--green">
                        <CheckCircleOutlined />
                        <div>
                            <strong>{boardStats.activeClasses}</strong>
                            <span>Active</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--violet">
                        <TeamOutlined />
                        <div>
                            <strong>{boardStats.totalStudents}</strong>
                            <span>Students</span>
                        </div>
                    </div>
                </div>

                <div className="classroom-board__filter-bar">
                    <div className="classroom-board__filter-left">
                        <Text className="classroom-board__filter-count">
                            Showing{" "}
                            <strong>{filteredClassrooms.length}</strong> of{" "}
                            {classroomList.length}
                        </Text>
                    </div>
                    <div className="classroom-board__filter-right">
                        {isFetching && (
                            <Text className="classroom-board__refresh-note">
                                Loading classrooms…
                            </Text>
                        )}
                    </div>
                </div>

                {isFetching ? (
                    <div className="page-spinner">
                        <Spin size="large" tip="Loading classes…" />
                    </div>
                ) : filteredClassrooms.length > 0 ? (
                    <div className="classroom-rows">
                        {filteredClassrooms.map((item) => (
                            <ClassroomCard
                                key={item.key}
                                item={item}
                                onOpen={handleNavigate}
                            />
                        ))}
                    </div>
                ) : (
                    <Card className="classroom-empty-card">
                        {role === "faculty" ? (
                            <Empty
                                description={
                                    <div>
                                        <Title level={4}>
                                            No Classrooms Assigned
                                        </Title>
                                        <Text type="secondary">
                                            You have no classrooms yet. Classrooms
                                            are created and assigned by the admin
                                            in the School Year settings.
                                        </Text>
                                    </div>
                                }
                                imageStyle={{ height: 120 }}
                            />
                        ) : (
                            <Empty
                                description={
                                    <div>
                                        <Title level={4}>
                                            No Classrooms Enrolled
                                        </Title>
                                        <Text type="secondary">
                                            You have not joined any classrooms
                                            yet.
                                        </Text>
                                    </div>
                                }
                                imageStyle={{ height: 120 }}
                            />
                        )}
                    </Card>
                )}
            </div>

            {role === "faculty" && (
                <FormAddClassroom
                    submitForm={(params) => {
                        params.id = classroom?.id || null;
                        mutation.mutate(params);
                    }}
                />
            )}
        </Layout>
    );
}
