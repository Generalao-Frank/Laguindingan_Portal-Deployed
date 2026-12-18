import React, { useMemo } from "react";
import {
    Avatar,
    Badge,
    Button,
    Card,
    Col,
    Empty,
    Row,
    Spin,
    Tag,
    Typography,
    message,
} from "antd";
import {
    AppstoreOutlined,
    BankOutlined,
    BookOutlined,
    CalendarOutlined,
    EditOutlined,
    EnvironmentOutlined,
    IdcardOutlined,
    MailOutlined,
    PhoneOutlined,
    ReadOutlined,
    SafetyCertificateOutlined,
    ScheduleOutlined,
    SettingOutlined,
    SolutionOutlined,
    TeamOutlined,
    TrophyOutlined,
    UserOutlined,
} from "@ant-design/icons";
import secureLocalStorage from "react-secure-storage";
import { Layout } from "~/components";
import { useProfile } from "~/hooks";
import { DIR_LOCATION } from "~/utils/constant";
import "~/assets/scss/ProfileBoard.scss";

const { Title, Text, Paragraph } = Typography;

const pickFirst = (...values) => values.find((value) => value);

const ProfilePage = () => {
    const role = secureLocalStorage.getItem("userRole");
    const { data: profile, isFetching, isLoading } = useProfile();

    const facultyProfile = useMemo(() => {
        const firstName = profile?.fname || profile?.first_name || "Faculty";
        const middleName = profile?.mname || profile?.middle_name || "";
        const lastName = profile?.lname || profile?.last_name || "Member";
        const fullName = [firstName, middleName, lastName]
            .filter(Boolean)
            .join(" ")
            .replace(/\s+/g, " ")
            .trim();

        const gradeLevel = pickFirst(
            profile?.grade_level?.name,
            profile?.grade_level,
            "—",
        );

        const section = pickFirst(
            profile?.section?.name,
            profile?.section,
            "—",
        );

        const rank = pickFirst(
            profile?.rank,
            profile?.designation,
            profile?.position,
            role === "admin" ? "School Administrator" : "Teacher",
        );

        const email = profile?.email || "teacher@school.edu.ph";
        const phone = pickFirst(
            profile?.phone,
            profile?.contact_no,
            "+63 912 345 6789",
        );
        const office = pickFirst(
            profile?.office,
            profile?.office_address,
            "Faculty Room",
        );
        const employeeId = pickFirst(
            profile?.employee_id,
            profile?.faculty_id,
            profile?.id_number,
            "—",
        );
        const consultation = pickFirst(
            profile?.consultation_hours,
            profile?.consultation,
            "Monday to Friday • 1:00 PM - 3:00 PM",
        );
        const yearsOfService = pickFirst(
            profile?.years_of_service,
            profile?.tenure,
            5,
        );
        const image = profile?.image
            ? `${DIR_LOCATION.profile}${profile.image}`
            : null;

        return {
            fullName,
            initials: `${firstName?.[0] || "F"}${lastName?.[0] || "M"}`,
            gradeLevel,
            section,
            rank,
            email,
            phone,
            office,
            employeeId,
            consultation,
            yearsOfService,
            image,
            bio: pickFirst(
                profile?.bio,
                profile?.summary,
                `Dedicated ${rank.toLowerCase()} committed to quality instruction and learner mentorship.`,
            ),
        };
    }, [profile, role]);

    const academicAreas = useMemo(
        () => [
            "Curriculum Development",
            "Student Advising",
            "Instructional Design",
            "Assessment and Evaluation",
            "Academic Research",
        ],
        [],
    );

    const teachingAssignments = useMemo(
        () => [
            {
                code: "IT 101",
                title: "Introduction to Computing",
                term: "1st Quarter",
            },
            {
                code: "IT 204",
                title: "Web Systems and Technologies",
                term: "1st Quarter",
            },
            {
                code: "IT 305",
                title: "Database Management Systems",
                term: "2nd Quarter",
            },
        ],
        [],
    );

    const credentials = useMemo(
        () => [
            "Master of Science in Information Technology",
            "Licensed Professional Teacher",
            "Outcomes-Based Education Training",
        ],
        [],
    );

    const profileHighlights = useMemo(
        () => [
            {
                label: "Professional Role",
                value: facultyProfile.rank,
                note: "Current academic designation",
            },
            {
                label: "Office Base",
                value: facultyProfile.office,
                note: "Primary faculty workspace",
            },
            {
                label: "Consultation Hours",
                value: facultyProfile.consultation,
                note: "Regular schedule for student support",
            },
        ],
        [
            facultyProfile.consultation,
            facultyProfile.office,
            facultyProfile.rank,
        ],
    );

    const responsibilities = useMemo(
        () => [
            "Deliver classroom instruction and align learning outcomes with DepEd standards.",
            "Provide academic consultation, mentoring, and follow-up support for students.",
            "Coordinate classroom materials, attendance readiness, and learning activities.",
            "Support school records, evaluation, and learning-programme improvement.",
        ],
        [],
    );

    const profileStats = useMemo(
        () => [
            {
                label: "Courses Handled",
                value: teachingAssignments.length,
                icon: <ReadOutlined />,
                tone: "blue",
            },
            {
                label: "Academic Areas",
                value: academicAreas.length,
                icon: <AppstoreOutlined />,
                tone: "violet",
            },
            {
                label: "Credentials",
                value: credentials.length,
                icon: <SafetyCertificateOutlined />,
                tone: "cyan",
            },
            {
                label: "Years of Service",
                value: facultyProfile.yearsOfService,
                icon: <TrophyOutlined />,
                tone: "amber",
            },
        ],
        [
            academicAreas.length,
            credentials.length,
            facultyProfile.yearsOfService,
            teachingAssignments.length,
        ],
    );

    return (
        <Layout>
            <div className="profile-board global-page-background app-page-board">
                <Spin spinning={isLoading || isFetching}>
                    {/* ── Header (matches QuizListPage style) ── */}
                    <div className="app-page-header quiz-board__header">
                        <div className="app-page-intro">
                            <Badge
                                count={facultyProfile.rank}
                                className="app-page-badge"
                            />
                            <Title level={2}>Faculty Profile</Title>
                            <Text>
                                Review and manage your academic identity,
                                teaching load, credentials, and consultation
                                schedule — all in one organized workspace.
                            </Text>
                        </div>

                        <div className="quiz-board__tools">
                            <div className="quiz-board__actions">
                                <Button
                                    icon={<SettingOutlined />}
                                    onClick={() =>
                                        message.info(
                                            "Account settings can be connected here next.",
                                        )
                                    }
                                >
                                    Account Settings
                                </Button>
                                <Button
                                    type="primary"
                                    icon={<EditOutlined />}
                                    onClick={() =>
                                        message.info(
                                            "Profile editing can be connected here next.",
                                        )
                                    }
                                >
                                    Update Profile
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* ── Stats (matches app-page-stats style) ── */}
                    <div className="app-page-stats quiz-board__stats">
                        {profileStats.map((stat) => (
                            <div
                                key={stat.label}
                                className={`app-page-stat app-page-stat--${stat.tone}`}
                            >
                                {stat.icon}
                                <div>
                                    <strong>{stat.value}</strong>
                                    <span>{stat.label}</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* ── Hero / Identity Card ── */}
                    <Card className="profile-card profile-board__hero-card">
                        <div className="profile-board__hero">
                            <div className="profile-board__hero-side">
                                <Avatar
                                    size={120}
                                    src={facultyProfile.image}
                                    icon={<UserOutlined />}
                                    className="profile-board__avatar"
                                >
                                    {!facultyProfile.image &&
                                        facultyProfile.initials}
                                </Avatar>
                                <Tag
                                    color="blue"
                                    bordered={false}
                                    className="profile-board__avatar-tag"
                                >
                                    <SolutionOutlined /> Faculty Personnel
                                </Tag>
                            </div>

                            <div className="profile-board__hero-copy">
                                <Text className="profile-board__eyebrow">
                                    Academic Profile
                                </Text>
                                <Title
                                    level={2}
                                    className="profile-board__heading"
                                >
                                    {facultyProfile.fullName}
                                </Title>
                                <Text
                                    type="secondary"
                                    className="profile-board__subtext"
                                >
                                    {facultyProfile.rank} under the{" "}
                                    Assigned to {facultyProfile.section}.
                                </Text>
                                <Paragraph className="profile-board__summary">
                                    {facultyProfile.bio}
                                </Paragraph>

                                <div className="profile-board__chips">
                                    <Tag color="blue" bordered={false}>
                                        <BankOutlined /> {facultyProfile.gradeLevel}
                                    </Tag>
                                    <Tag color="green" bordered={false}>
                                        <TeamOutlined />{" "}
                                        {facultyProfile.section}
                                    </Tag>
                                    <Tag color="purple" bordered={false}>
                                        <IdcardOutlined />{" "}
                                        {facultyProfile.employeeId}
                                    </Tag>
                                </div>
                            </div>
                        </div>
                    </Card>

                    {/* ── Detail Sections ── */}
                    <Row gutter={[18, 18]}>
                        <Col xs={24} lg={8}>
                            <Card
                                className="profile-card"
                                title="Faculty Information"
                            >
                                <div className="profile-list">
                                    <div className="profile-list__item">
                                        <MailOutlined />
                                        <span>{facultyProfile.email}</span>
                                    </div>
                                    <div className="profile-list__item">
                                        <PhoneOutlined />
                                        <span>{facultyProfile.phone}</span>
                                    </div>
                                    <div className="profile-list__item">
                                        <EnvironmentOutlined />
                                        <span>{facultyProfile.office}</span>
                                    </div>
                                    <div className="profile-list__item">
                                        <TeamOutlined />
                                        <span>{facultyProfile.section}</span>
                                    </div>
                                    <div className="profile-list__item">
                                        <IdcardOutlined />
                                        <span>{facultyProfile.employeeId}</span>
                                    </div>
                                    <div className="profile-list__item">
                                        <ScheduleOutlined />
                                        <span>
                                            {facultyProfile.consultation}
                                        </span>
                                    </div>
                                </div>
                            </Card>

                            <Card
                                className="profile-card"
                                title="Academic Focus"
                            >
                                <div className="profile-tag-list">
                                    {academicAreas.map((item) => (
                                        <Tag
                                            key={item}
                                            color="blue"
                                            bordered={false}
                                        >
                                            {item}
                                        </Tag>
                                    ))}
                                </div>
                            </Card>

                            <Card
                                className="profile-card"
                                title="Faculty Highlights"
                            >
                                <div className="profile-highlight-list">
                                    {profileHighlights.map((item) => (
                                        <div
                                            key={item.label}
                                            className="profile-highlight-list__item"
                                        >
                                            <Text className="profile-highlight-list__label">
                                                {item.label}
                                            </Text>
                                            <Text className="profile-highlight-list__value">
                                                {item.value}
                                            </Text>
                                            <Text type="secondary">
                                                {item.note}
                                            </Text>
                                        </div>
                                    ))}
                                </div>
                            </Card>
                        </Col>

                        <Col xs={24} lg={16}>
                            <Card
                                className="profile-card"
                                title="College and Department"
                            >
                                <div className="profile-detail-grid">
                                    <div className="profile-detail-grid__item">
                                        <Text className="profile-detail-grid__label">
                                            College
                                        </Text>
                                        <Text className="profile-detail-grid__value">
                                            {facultyProfile.gradeLevel}
                                        </Text>
                                    </div>
                                    <div className="profile-detail-grid__item">
                                        <Text className="profile-detail-grid__label">
                                            Department
                                        </Text>
                                        <Text className="profile-detail-grid__value">
                                            {facultyProfile.section}
                                        </Text>
                                    </div>
                                    <div className="profile-detail-grid__item">
                                        <Text className="profile-detail-grid__label">
                                            Academic Rank
                                        </Text>
                                        <Text className="profile-detail-grid__value">
                                            {facultyProfile.rank}
                                        </Text>
                                    </div>
                                    <div className="profile-detail-grid__item">
                                        <Text className="profile-detail-grid__label">
                                            Profile Type
                                        </Text>
                                        <Text className="profile-detail-grid__value">
                                            Faculty Personnel
                                        </Text>
                                    </div>
                                </div>
                            </Card>

                            <Card
                                className="profile-card"
                                title="Professional Summary"
                                extra={<CalendarOutlined />}
                            >
                                <div className="profile-summary-grid">
                                    <div className="profile-summary-grid__item">
                                        <Text className="profile-summary-grid__label">
                                            Primary Function
                                        </Text>
                                        <Text className="profile-summary-grid__value">
                                            Classroom instruction, learner
                                            support, and academic coordination.
                                        </Text>
                                    </div>
                                    <div className="profile-summary-grid__item">
                                        <Text className="profile-summary-grid__label">
                                            Student Support
                                        </Text>
                                        <Text className="profile-summary-grid__value">
                                            Conducts consultations, mentoring,
                                            and follow-up for class performance.
                                        </Text>
                                    </div>
                                    <div className="profile-summary-grid__item">
                                        <Text className="profile-summary-grid__label">
                                            Department Contribution
                                        </Text>
                                        <Text className="profile-summary-grid__value">
                                            Assists with academic planning,
                                            documentation, and program
                                            development.
                                        </Text>
                                    </div>
                                    <div className="profile-summary-grid__item">
                                        <Text className="profile-summary-grid__label">
                                            Current Profile Status
                                        </Text>
                                        <Text className="profile-summary-grid__value">
                                            Active faculty account with
                                            classroom and profile access
                                            enabled.
                                        </Text>
                                    </div>
                                </div>
                            </Card>

                            <Card
                                className="profile-card"
                                title="Teaching Assignments"
                                extra={<ReadOutlined />}
                            >
                                {teachingAssignments.length === 0 ? (
                                    <Empty description="No teaching assignments available" />
                                ) : (
                                    <div className="profile-stack">
                                        {teachingAssignments.map((item) => (
                                            <div
                                                key={item.code}
                                                className="profile-stack__item"
                                            >
                                                <div>
                                                    <Text className="profile-stack__title">
                                                        {item.code} - {item.title}
                                                    </Text>
                                                    <div>
                                                        <Text type="secondary">
                                                            {item.term}
                                                        </Text>
                                                    </div>
                                                </div>
                                                <Tag
                                                    color="processing"
                                                    bordered={false}
                                                >
                                                    Active
                                                </Tag>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </Card>

                            <Card
                                className="profile-card"
                                title="Key Responsibilities"
                                extra={<TeamOutlined />}
                            >
                                <div className="profile-stack">
                                    {responsibilities.map((item) => (
                                        <div
                                            key={item}
                                            className="profile-stack__item profile-stack__item--simple"
                                        >
                                            <TeamOutlined className="profile-stack__icon" />
                                            <Text>{item}</Text>
                                        </div>
                                    ))}
                                </div>
                            </Card>

                            <Card
                                className="profile-card"
                                title="Credentials and Training"
                                extra={<SafetyCertificateOutlined />}
                            >
                                <div className="profile-stack">
                                    {credentials.map((item) => (
                                        <div
                                            key={item}
                                            className="profile-stack__item profile-stack__item--simple"
                                        >
                                            <BookOutlined className="profile-stack__icon" />
                                            <Text>{item}</Text>
                                        </div>
                                    ))}
                                </div>
                            </Card>
                        </Col>
                    </Row>
                </Spin>
            </div>
        </Layout>
    );
};

export default React.memo(ProfilePage);
