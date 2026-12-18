import React, { useMemo, useState } from "react";
import {
    Avatar,
    Badge,
    Button,
    Card,
    Dropdown,
    Empty,
    Input,
    Pagination,
    Select,
    Typography,
} from "antd";
import {
    BookOutlined,
    IdcardOutlined,
    MailOutlined,
    MessageOutlined,
    MoreOutlined,
    PhoneOutlined,
    SearchOutlined,
    TeamOutlined,
    UserOutlined,
} from "@ant-design/icons";
import { Breadcrumb, Layout } from "~/components";
import { useStudents } from "~/hooks";
import useSubjects from "~/hooks/useSubjects";
import { PROFILE } from "~/utils/constant";
import useGlobalStore from "~/states/globalState";
import { isStudentOnline, formatLastSeen } from "~/utils/helper";
import StudentProfileDrawer from "~/pages/faculty/classroom/StudentProfileDrawer";
import "./StudentDirectoryPage.scss";

const { Title, Text } = Typography;

const getFullName = (student) =>
    [student?.fname, student?.mname ? `${student.mname.charAt(0)}.` : "", student?.lname]
        .filter(Boolean)
        .join(" ");

const getInitials = (student) =>
    `${student?.fname?.[0] || "S"}${student?.lname?.[0] || "T"}`;

export default function StudentDirectoryPage() {
    const [page, setPage] = useState(0);
    const [searchText, setSearchText] = useState("");
    const [pageSize, setPageSize] = useState(9);
    const [subjectId, setSubjectId] = useState(null);
    const { data: subjectsData } = useSubjects();
    const subjects = useMemo(
        () => (Array.isArray(subjectsData) ? subjectsData : []),
        [subjectsData],
    );
    const filter = {
        ...(searchText.trim() && { keywords: searchText.trim() }),
        ...(subjectId && { subject_id: subjectId }),
    };
    const { data, isFetching } = useStudents(
        page,
        pageSize,
        Object.keys(filter).length ? filter : null,
        "faculty",
    );
    const { setField: setFieldGlobal } = useGlobalStore();

    // Open a private, real-time chat window with the student (shared with the
    // profile drawer's Message button).

    // Global directory → open the profile with no class context (all-subjects view)
    const openProfile = (student) => {
        setFieldGlobal("studentClassContext", null);
        setFieldGlobal("selectedStudent", {
            studentName: getFullName(student),
            studentId: student?.student_id,
            student: {
                ...student,
                course: {
                    section: student?.section?.name,
                    course_name: student?.course_name,
                },
                user: { id: student?.user_id, image: student?.image },
            },
        });
        setFieldGlobal("studentProfile", true);
    };

    const students = useMemo(
        () => (Array.isArray(data?.students) ? data.students : []),
        [data],
    );

    const total = Number(data?.total) || 0;

    const stats = useMemo(() => {
        const withEmail = students.filter((s) => Boolean(s?.email)).length;
        const uniqueSections = new Set(
            students.map((s) => s?.section).filter(Boolean),
        ).size;

        return {
            total,
            active: students.length,
            sections: uniqueSections,
            withEmail,
        };
    }, [total, students]);

    const handleSearchChange = (e) => {
        setSearchText(e.target.value);
        setPage(0);
    };

    const handleSubjectChange = (value) => {
        setSubjectId(value ?? null);
        setPage(0);
    };

    const studentMenuItems = (student) => [
        {
            key: "view",
            label: "View profile",
            icon: <IdcardOutlined />,
        },
        {
            key: "message",
            label: "Send message",
            icon: <MessageOutlined />,
            disabled: !(student?.user_id || student?.user?.id),
        },
        { type: "divider" },
        {
            key: "email",
            label: student?.email ? "Send email" : "No email on file",
            icon: <MailOutlined />,
            disabled: !student?.email,
        },
    ];

    const handleMenuClick = (key, student) => {
        if (key === "view") openProfile(student);
        else if (key === "email" && student?.email)
            window.open(`mailto:${student.email}`, "_blank");
    };

    return (
        <Layout breadcrumb={Breadcrumb.Faculty("Students")}>
            <div className="student-directory global-page-background app-page-board">

                {/* ── Header ── */}
                <div className="app-page-header">
                    <div className="app-page-intro">
                        <Badge
                            count={`${stats.total} students`}
                            className="app-page-badge"
                        />
                        <Title level={2}>Student Directory</Title>
                        <Text>
                            Manage and review learner records, sections, and contact information
                            — all in one organized directory.
                        </Text>
                    </div>

                    <div className="app-page-tools">
                        <Button icon={<MailOutlined />}>
                            Notify Students
                        </Button>
                    </div>
                </div>

                {/* ── Stats ── */}
                <div className="app-page-stats">
                    <div className="app-page-stat app-page-stat--blue">
                        <BookOutlined />
                        <div>
                            <strong>{stats.total}</strong>
                            <span>Total Students</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--green">
                        <UserOutlined />
                        <div>
                            <strong>{stats.active}</strong>
                            <span>Enrolled</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--amber">
                        <TeamOutlined />
                        <div>
                            <strong>{stats.sections}</strong>
                            <span>Departments</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--violet">
                        <MailOutlined />
                        <div>
                            <strong>{stats.withEmail}</strong>
                            <span>With Email</span>
                        </div>
                    </div>
                </div>

                {/* ── Student List Card ── */}
                <Card
                    className="data-list-card"
                    title="Student Management"
                    extra={
                        <Text className="data-list-card__count">
                            {total} student
                            {total !== 1 ? "s" : ""}
                        </Text>
                    }
                >
                    {/* Toolbar */}
                    <div className="data-toolbar">
                        <Input
                            allowClear
                            size="large"
                            placeholder="Search by name, LRN, email, section, phone…"
                            prefix={<SearchOutlined />}
                            value={searchText}
                            onChange={handleSearchChange}
                            className="data-search"
                        />
                        <Select
                            allowClear
                            size="large"
                            placeholder="Filter by subject"
                            value={subjectId}
                            onChange={handleSubjectChange}
                            className="data-filter"
                            options={subjects.map((s) => ({
                                value: s.id,
                                label: `${s.subject_code} — ${s.subject_name}`,
                            }))}
                        />
                    </div>

                    {/* Meta bar */}
                    <div className="data-meta">
                        <Text className="data-meta__text">
                            Showing {students.length} of {total} student
                            {total !== 1 ? "s" : ""}
                        </Text>
                        <Text className="data-meta__text">
                            Sorted by enrollment date
                        </Text>
                    </div>

                    {/* Student rows */}
                    {students.length ? (
                        <>
                            <div className="data-list">
                                {students.map((student, index) => {
                                    const online = isStudentOnline(student);
                                    const lastSeen = formatLastSeen(student);
                                    return (
                                        <div
                                            className="student-row"
                                            key={student?.id || student?.student_id || index}
                                        >
                                            <div
                                                className={
                                                    "student-row__avatar-wrap" +
                                                    (online
                                                        ? " student-row__avatar-wrap--online"
                                                        : "")
                                                }
                                            >
                                                <Avatar
                                                    size={48}
                                                    className="student-row__avatar"
                                                    src={
                                                        student?.image
                                                            ? `${PROFILE}${student.image}`
                                                            : undefined
                                                    }
                                                    icon={<UserOutlined />}
                                                >
                                                    {getInitials(student)}
                                                </Avatar>
                                                <span
                                                    className={
                                                        "student-row__online-dot" +
                                                        (online
                                                            ? " student-row__online-dot--on"
                                                            : " student-row__online-dot--off")
                                                    }
                                                    title={
                                                        online
                                                            ? "Online"
                                                            : lastSeen
                                                              ? `Last seen ${lastSeen}`
                                                              : "Offline"
                                                    }
                                                />
                                            </div>

                                            <div className="student-row__body">
                                                <div className="student-row__top">
                                                    <button
                                                        type="button"
                                                        className="student-row__name student-row__name--link"
                                                        onClick={() =>
                                                            openProfile(student)
                                                        }
                                                        title="View student profile"
                                                    >
                                                        {getFullName(student) || "Student"}
                                                    </button>
                                                    <span
                                                        className={
                                                            "student-row__presence" +
                                                            (online
                                                                ? " student-row__presence--on"
                                                                : "")
                                                        }
                                                    >
                                                        {online
                                                            ? "Online now"
                                                            : lastSeen
                                                              ? `Last seen ${lastSeen}`
                                                              : "Offline"}
                                                    </span>
                                                    <Text className="student-row__email">
                                                        {student?.email || "No email provided"}
                                                    </Text>
                                                </div>

                                                <div className="student-row__meta">
                                                    <span>
                                                        <IdcardOutlined />
                                                        {student?.student_id || "No ID"}
                                                    </span>
                                                    <span>
                                                        <BookOutlined />
                                                        {student?.course_name || "No course"}
                                                    </span>
                                                    <span>
                                                        <PhoneOutlined />
                                                        {student?.phone || "No phone"}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="student-row__aside">
                                                <span className="student-row__dept-tag">
                                                    {student?.section || "Section"}
                                                </span>
                                                <Dropdown
                                                    menu={{
                                                        items: studentMenuItems(
                                                            student,
                                                        ),
                                                        onClick: ({ key }) =>
                                                            handleMenuClick(
                                                                key,
                                                                student,
                                                            ),
                                                    }}
                                                    trigger={["click"]}
                                                    placement="bottomRight"
                                                >
                                                    <Button
                                                        type="text"
                                                        className="student-row__more-btn"
                                                        icon={<MoreOutlined />}
                                                    />
                                                </Dropdown>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="data-pagination">
                                <Pagination
                                    current={page + 1}
                                    pageSize={pageSize}
                                    total={total}
                                    onChange={(p, size) => {
                                        setPage(p - 1);
                                        setPageSize(size);
                                    }}
                                    showSizeChanger
                                    pageSizeOptions={["9", "18", "36"]}
                                    showTotal={(total, range) =>
                                        `${range[0]}–${range[1]} of ${total} students`
                                    }
                                />
                            </div>
                        </>
                    ) : (
                        <Empty
                            description={
                                isFetching
                                    ? "Loading students..."
                                    : "No students found for the selected filters."
                            }
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                        />
                    )}
                </Card>
            </div>
            <StudentProfileDrawer />
        </Layout>
    );
}
