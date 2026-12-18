import React, { useMemo, useState } from "react";
import { Avatar, Badge, Button, Dropdown, Empty, List, Progress, Skeleton, Tag, Typography, message } from "antd"; // ✅ Idinagdag ang message
import {
    AlertOutlined,
    ArrowRightOutlined,
    BellOutlined,
    BookOutlined,
    CalendarOutlined,
    CarryOutOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    FileTextOutlined,
    FolderOpenOutlined,
    HistoryOutlined,
    LineChartOutlined,
        FileDoneOutlined,
     MoreOutlined,
    RightOutlined,
    TeamOutlined,
    TrophyOutlined,
    UserOutlined,
} from "@ant-design/icons";
import { useHistory } from "react-router-dom";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";

import StudentShell from "./StudentShell";
import useProfile from "~/hooks/useProfile";
import useClassroom from "~/hooks/useClassroom";
import axiosConfig from "~/utils/axiosConfig"; // ✅ Idinagdag ito para sa pag-mark as read
import {
    useStudentActivities,
    useStudentDueWork,
    useStudentHomeInsights,
    useStudentInstructors,
} from "~/hooks/useStudentPortal";

dayjs.extend(relativeTime);
import { PROFILE } from "~/utils/constant";
import "./StudentPages.scss";

const { Title, Text } = Typography;

const DAY_LOOKUP = {
    0: ["sunday", "sun"],
    1: ["monday", "mon"],
    2: ["tuesday", "tue", "tues"],
    3: ["wednesday", "wed"],
    4: ["thursday", "thu", "thurs"],
    5: ["friday", "fri"],
    6: ["saturday", "sat"],
};

const isToday = (itemDay) => {
    if (!itemDay) return false;
    const haystack = String(itemDay).toLowerCase();
    return (DAY_LOOKUP[dayjs().day()] || []).some((n) => haystack.includes(n));
};

const greetingByHour = () => {
    const hour = dayjs().hour();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
};

const dueLabel = (dueDate) => {
    if (!dueDate) return { text: "No due date", tone: "muted" };
    const due = dayjs(dueDate);
    const startToday = dayjs().startOf("day");
    const diff = due.startOf("day").diff(startToday, "day");
    if (diff < 0)
        return {
            text: `${Math.abs(diff)} day${Math.abs(diff) > 1 ? "s" : ""} overdue`,
            tone: "danger",
        };
    if (diff === 0) return { text: `Due today • ${due.format("h:mm A")}`, tone: "warning" };
    if (diff === 1) return { text: `Due tomorrow • ${due.format("h:mm A")}`, tone: "warning" };
    return { text: `Due ${due.format("ddd, MMM D")}`, tone: "muted" };
};

const TYPE_COLORS = {
    assignment: "blue",
    quiz: "purple",
    exam: "magenta",
    activity: "cyan",
    project: "geekblue",
};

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

export default function StudentDashboardPage() {
    const history = useHistory();
    const { data: profile } = useProfile();
    const { data: classrooms, isFetching: loadingClasses } = useClassroom();
    const { data: insights, isFetching: loadingInsights } = useStudentHomeInsights();
    const { data: dueWork, isFetching: loadingDue } = useStudentDueWork();
    const { data: activityPage, isFetching: loadingActivity, refetch: refetchActivities } = useStudentActivities(15); // ✅ Nilagyan ng refetch
    const { data: instructorPage, isFetching: loadingTeachers } = useStudentInstructors(10);

    const [isActivityExpanded, setIsActivityExpanded] = useState(false);

    const firstName = profile?.fname || profile?.name?.split(" ")[0] || "Learner";
    const avatar = profile?.image ? `${PROFILE}${profile.image}` : null;

    const overall = insights?.overall || {};
    const perClass = insights?.classes || [];
    const upcoming = dueWork?.upcoming || [];
    const missing = dueWork?.missing || [];
    const activities = activityPage?.data || [];
    const teachers = instructorPage?.data || [];

       // ✅ NOTIFICATION LOGIC (Study Materials/Reviewers LANG) 
    const notifications = useMemo(() => {
        return activities
            .filter((a) => {
                const t = (a.type || "").toLowerCase();
                const title = (a.title || "").toLowerCase();
                return t.includes("material") || title.includes("reviewer") || title.includes("study material") || t.includes("classwork") || t.includes("grade");
            })
            .map((a) => {
                const isMaterial = (a.type || "").toLowerCase().includes("material");
                const isGrade = (a.type || "").toLowerCase().includes("grade");
                
                let targetLink = "#";
                
                if (isGrade) {
                    // ✅ Deretso sa Academic Records page kapag grade
                    targetLink = `/academic-records`;
                } else if (a.class_slug) {
                    // ✅ Deretso sa specific tab kapag activity or reviewer
                    targetLink = `/classroom-details/${a.class_slug}?tab=${isMaterial ? 'reviewer' : 'classwork'}`;
                }

                let label = "New Activity";
                let icon = <FileDoneOutlined style={{ color: "#0ea5e9", fontSize: 18 }} />;

                if (isMaterial) {
                    label = "New Reviewer";
                    icon = <BookOutlined style={{ color: "#2563eb", fontSize: 18 }} />;
                } else if (isGrade) {
                    label = "Grade Released";
                    icon = <TrophyOutlined style={{ color: "#d97706", fontSize: 18 }} />; // Kulay gold
                }

                return {
                    ...a,
                    notifLabel: label, // ✅ Gagamitin na natin yung label variable
                    icon: icon,        // ✅ Gagamitin na natin yung icon variable
                    link: targetLink
                };
            })
            .sort((a, b) => dayjs(b.created_at).unix() - dayjs(a.created_at).unix());
    }, [activities]);

    // ✅ Bilang ng unread
    const newCount = notifications.filter((a) => !a.is_read && dayjs().diff(dayjs(a.created_at), "hours") < 24).length;

    // ✅ Handle click (deretso sa link)
        const handleReadNotification = async (item) => {
        try {
            if (!item.is_read) {
                await axiosConfig.post(`my-activities/${item.id}/read`);
                refetchActivities();
            }
            if (item.link && item.link !== "#") {
                history.push(item.link); // ✅ Deretso sa classroom details!
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleMarkAllRead = async () => {
        try {
            await axiosConfig.post(`my-activities/mark-all-read`);
            refetchActivities();
            message.success("All notifications marked as read!");
        } catch (error) {
            console.error(error);
        }
    };
       // ✅ BAGONG FUNCTION PARA SA MARK ALL AS UNREAD
    const handleMarkAllUnread = async () => {
        try {
            await axiosConfig.post(`my-activities/mark-all-unread`);
            refetchActivities();
            message.success("All notifications marked as unread!");
        } catch (error) {
            console.error(error);
        }
    };
         const notificationMenu = (
        <div style={{ width: 340, background: "#fff", borderRadius: 12, boxShadow: "0 4px 12px rgba(0,0,0,0.15)", overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid #f0f0f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fafafa" }}>
                <span style={{ fontWeight: 600 }}>Notifications</span>
                <Dropdown
                    menu={{
                        items: [
                            { key: 'mark-read', label: 'Mark all as read', onClick: handleMarkAllRead },
                            { key: 'mark-unread', label: 'Mark all as unread', onClick: handleMarkAllUnread },
                        ]
                    }}
                    trigger={["click"]}
                    placement="bottomRight"
                >
                    <Button type="text" size="small" icon={<MoreOutlined />} style={{ borderRadius: 6 }} />
                </Dropdown>
            </div>
            
            <List
                dataSource={notifications}
                locale={{ emptyText: "No new notifications" }}
                style={{ maxHeight: 350, overflowY: "auto" }}
                renderItem={(item) => (
                    <div
                        style={{ 
                            padding: "12px 16px", 
                            cursor: "pointer", 
                            background: item.is_read ? "#fff" : "#f0f7ff",
                            borderBottom: "1px solid #f0f0f0",
                            transition: "background 0.2s"
                        }}
                        // ✅ BAGONG ONCLICK: Papasok sa mismong div
                        onClick={() => handleReadNotification(item)} 
                        onMouseEnter={(e) => e.currentTarget.style.background = "#f5f5f5"}
                        onMouseLeave={(e) => e.currentTarget.style.background = item.is_read ? "#fff" : "#f0f7ff"}
                    >
                        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                            {item.icon}
                            <div style={{ display: "flex", flexDirection: "column" }}>
                                <Text strong={!item.is_read} style={{ fontSize: 13 }}>{item.title}</Text>
                                <Text style={{ fontSize: 11, color: item.is_read ? "#6b7280" : "#2563eb", fontWeight: 500 }}>{item.notifLabel}</Text>
                                {item.class_name && <Text style={{ fontSize: 11, color: "#9ca3af" }}>{item.class_name}</Text>}
                                <Text style={{ fontSize: 11, color: "#9ca3af" }}>{dayjs(item.created_at).fromNow()}</Text>
                            </div>
                        </div>
                    </div>
                )}
            />
        </div>
    );

    const todayClasses = useMemo(() => {
        if (!Array.isArray(classrooms)) return [];
        return classrooms
            .filter((item) => isToday(item?.day))
            .sort((a, b) => {
                const ta = a?.time_in ? dayjs(a.time_in, "HH:mm:ss") : null;
                const tb = b?.time_in ? dayjs(b.time_in, "HH:mm:ss") : null;
                return (ta?.isValid() ? ta.unix() : Infinity) -
                    (tb?.isValid() ? tb.unix() : Infinity);
            });
    }, [classrooms]);

    const displayedActivities = isActivityExpanded ? activities : activities.slice(0, 3);
    const openClass = (slug) => slug && history.push(`/classroom-details/${slug}`);

    const stats = [
        {
            key: "classes",
            icon: <BookOutlined />,
            tone: "blue",
            value: overall.classes ?? perClass.length ?? 0,
            label: "My Classes",
        },
        {
            key: "attendance",
            icon: <CheckCircleOutlined />,
            tone: "green",
            value: overall.attendance_rate !== null && overall.attendance_rate !== undefined ? `${overall.attendance_rate}%` : "—",
            label: "Attendance",
        },
        {
            key: "average",
            icon: <LineChartOutlined />,
            tone: "violet",
            value: overall.average_score_pct !== null && overall.average_score_pct !== undefined ? `${overall.average_score_pct}%` : "—",
            label: "Avg. Score",
        },
        {
            key: "todos",
            icon: <CarryOutOutlined />,
            tone: missing.length ? "red" : "amber",
            value: upcoming.length + missing.length,
            label: "To-dos",
        },
    ];

    return (
        <StudentShell title="Home">
            <div className="student-page student-home">
                <section className="student-hero">
                    <div className="student-hero__text">
                        <Text className="student-hero__date">
                            <CalendarOutlined /> {dayjs().format("dddd, MMMM D, YYYY")}
                        </Text>
                        <Title level={3}>
                            {greetingByHour()}, {firstName}! 
                        </Title>
                        <Text className="student-hero__sub">
                            {missing.length
                                ? `You have ${missing.length} missing ${missing.length > 1 ? "tasks" : "task"} to catch up on.`
                                : upcoming.length
                                  ? `You have ${upcoming.length} upcoming ${upcoming.length > 1 ? "tasks" : "task"} this week. Keep it up!`
                                  : "You're all caught up. Great job! "}
                        </Text>
                    </div>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '18px', marginRight: '20px' }}>
                        <Dropdown overlay={notificationMenu} trigger={["click"]} placement="bottomRight" arrow>
                            <Badge count={newCount} size="small" offset={[-2, 2]}>
                                <Button 
                                    shape="circle" 
                                    type="text" 
                                    icon={<BellOutlined style={{ fontSize: 18, color: "#fff" }} />} 
                                    style={{ 
                                        width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.3)", marginTop: "8px"
                                    }}
                                />
                            </Badge>
                        </Dropdown>
                        <Avatar size={56} src={avatar} className="student-hero__avatar">
                            {firstName[0]?.toUpperCase()}
                        </Avatar>
                    </div>
                </section>

                {/* ... (Stats, Quicklinks, Alert, Today's Classes, Due Soon, Performance, Teachers ay pareho lang) ... */}
                {/* Ipasa ko na lang ang code sa ibaba para hindi ka na mag-scroll nang sobra */}
                
                <section className="student-stats">
                    {loadingInsights && !insights ? <Skeleton active paragraph={{ rows: 2 }} /> : (
                        stats.map((stat) => (
                            <div key={stat.key} className={`student-stat student-stat--${stat.tone}`}>
                                <span className="student-stat__icon">{stat.icon}</span>
                                <strong>{stat.value}</strong>
                                <span className="student-stat__label">{stat.label}</span>
                            </div>
                        ))
                    )}
                </section>

              <section className="student-quicklinks">
    <button type="button" onClick={() => history.push("/student-todos")}><CarryOutOutlined /> My To-dos</button>
    <button type="button" onClick={() => history.push("/academic-records")}><TrophyOutlined /> My Grades</button>
    <button type="button" onClick={() => history.push("/archive")}><FolderOpenOutlined /> Archived Classes</button>
  
    <button type="button" onClick={() => history.push("/student-activities")}><HistoryOutlined /> Recent Activity</button>
</section>

                {missing.length > 0 && (
                    <button type="button" className="student-alert" onClick={() => history.push("/student-todos")}>
                        <AlertOutlined />
                        <span><strong>{missing.length} missing</strong> {missing.length > 1 ? "tasks" : "task"} — tap to review and turn them in.</span>
                        <RightOutlined />
                    </button>
                )}

                {/* <section className="student-section">
                    <div className="student-section__head">
                        <Title level={5}><ClockCircleOutlined /> Today&apos;s Classes</Title>
                        <Button type="link" size="small" onClick={() => history.push("/classroom")}>All classes <ArrowRightOutlined /></Button>
                    </div>
                    {loadingClasses && !classrooms ? <Skeleton active paragraph={{ rows: 2 }} /> : todayClasses.length ? (
                        <div className="student-today">
                            {todayClasses.map((item, idx) => (
                                <button key={item?.id || idx} type="button" className="student-today__card" onClick={() => openClass(item?.slug)}>
                                    <span className="student-today__time">{item?.time_in ? dayjs(item.time_in, "HH:mm:ss").format("h:mm A") : "TBA"}</span>
                                    <strong className="student-today__subject">{item?.subject?.subject_name || item?.class_name || "Class"}</strong>
                                    <span className="student-today__meta">{[item?.section?.name, item?.room || item?.room_no].filter(Boolean).join(" • ") || item?.class_name}</span>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="student-empty-note"><Text type="secondary">View your class schedules by clicking the button below.</Text></div>
                    )}
                </section> */}

                <section className="student-section">
                    <div className="student-section__head">
                        <Title level={5}><FileTextOutlined /> Due Soon</Title>
                        <Button type="link" size="small" onClick={() => history.push("/student-todos")}>View all <ArrowRightOutlined /></Button>
                    </div>
                    {loadingDue && !dueWork ? <Skeleton active paragraph={{ rows: 3 }} /> : upcoming.length ? (
                        <div className="student-list">
                            {upcoming.slice(0, 4).map((item) => {
                                const due = dueLabel(item.due_date);
                                return (
                                    <button key={item.classwork_id} type="button" className="student-list__item" onClick={() => openClass(item.class_slug)}>
                                        <div className="student-list__main">
                                            <strong>{item.title}</strong>
                                            <span className="student-list__meta">{item.subject || item.class_name} {item.points_possible ? ` • ${item.points_possible} pts` : ""}</span>
                                        </div>
                                        <div className="student-list__side">
                                            <Tag color={TYPE_COLORS[(item.type || "").toLowerCase()] || "default"}>{item.type || "task"}</Tag>
                                            <span className={`student-due student-due--${due.tone}`}>{due.text}</span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="student-empty-note"><Text type="secondary">Nothing due in the next 7 days.</Text></div>
                    )}
                </section>

                <section className="student-section">
                    <div className="student-section__head">
                        <Title level={5}><TrophyOutlined /> My Class Performance</Title>
                    </div>
                    {loadingInsights && !insights ? <Skeleton active paragraph={{ rows: 3 }} /> : perClass.length ? (
                        <div className="student-perf">
                            {perClass.map((cls) => (
                                <button key={cls.class_id} type="button" className="student-perf__card" onClick={() => openClass(cls.class_slug)}>
                                    <div className="student-perf__head">
                                        <strong>{cls.subject_code || cls.class_name}</strong>
                                        <span className="student-perf__name">{cls.class_name}</span>
                                    </div>
                                    <div className="student-perf__bars">
                                        <div className="student-perf__bar"><span>Attendance</span><Progress percent={cls.attendance_rate ?? 0} size="small" strokeColor="#16a34a" format={(p) => cls.attendance_rate === null ? "—" : `${p}%`} /></div>
                                        <div className="student-perf__bar"><span>Avg. Score</span><Progress percent={cls.average_score_pct ?? 0} size="small" strokeColor="#2e3192" format={(p) => cls.average_score_pct === null ? "—" : `${p}%`} /></div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No enrolled classes yet." />
                    )}
                </section>

                <section className="student-section">
                    <div className="student-section__head">
                        <Title level={5}><TeamOutlined /> My Teachers</Title>
                    </div>
                    {loadingTeachers && !instructorPage ? <Skeleton active paragraph={{ rows: 2 }} /> : teachers.length ? (
                        <div className="student-teachers">
                            {teachers.map((teacher) => {
                                const name = [teacher.fname, teacher.lname].filter(Boolean).join(" ");
                                const subjects = (teacher.shared_subjects || []).map((s) => s.subject_code || s.class_name).filter(Boolean).slice(0, 3).join(" • ");
                                return (
                                    <div key={teacher.id} className="student-teacher">
                                        <Avatar size={44} src={teacher.photo ? `${PROFILE}${teacher.photo}` : null} icon={<UserOutlined />} />
                                        <strong>{name}</strong>
                                        <span>{subjects || teacher.position}</span>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="student-empty-note"><Text type="secondary">Your teachers will appear here once classes start.</Text></div>
                    )}
                </section>
{/* 
                <section className="student-section">
                    <div className="student-section__head">
                        <Title level={5}><HistoryOutlined /> Recent Activity</Title>
                        {activities.length > 3 && (
                            <Button type="link" size="small" onClick={() => setIsActivityExpanded(!isActivityExpanded)}>
                                {isActivityExpanded ? "Show Less" : "Show All"}
                            </Button>
                        )}
                    </div>
                    {loadingActivity && !activityPage ? <Skeleton active paragraph={{ rows: 3 }} /> : activities.length ? (
                        <div className="student-activity">
                            {displayedActivities.map((activity) => (
                                <button key={activity.id} type="button" className="student-activity__item" onClick={() => history.push(`/student-activities/${activity.id}`)}>
                                    <span className="student-activity__dot" />
                                    <div className="student-activity__body">
                                        <div className="student-activity__top">
                                            <Tag color={activityColor(activity.type)}>{(activity.type || "update").replace(/_/g, " ").toLowerCase()}</Tag>
                                            <span className="student-activity__time">{activity.created_at ? dayjs(activity.created_at).fromNow() : ""}</span>
                                        </div>
                                        <strong>{activity.title}</strong>
                                        {(activity.description || activity.class_name) && (
                                            <span className="student-activity__desc">{[activity.class_name, activity.description].filter(Boolean).join(" — ")}</span>
                                        )}
                                    </div>
                                    <RightOutlined className="student-activity__chevron" />
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="student-empty-note"><Text type="secondary">No activity yet. Updates from your classes will show up here.</Text></div>
                    )}
                </section> */}
            </div>
        </StudentShell>
    );
}