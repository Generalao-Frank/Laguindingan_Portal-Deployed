import {
    Card,
    Button,
    Spin,
    Empty,
    Typography,
    List,
    Tabs,
    Tooltip,
    Input,
    Select,
    Space,
    Grid,
     message,
} from "antd";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
    Layout,
    HeaderTitle,
    Breadcrumb,
    UserAvatar,
} from "~/components";
import { getStorage, getCookie } from "~/utils/helper";
import axios from "~/utils/axiosConfig";

import useClassroomStudents from "~/hooks/useClassroomStudents";
import useClassroomAttendance from "~/hooks/useClassroomAttendance";
import { useParams, useLocation } from "react-router-dom";
import {
    ApartmentOutlined,
    BookOutlined,
    FileDoneOutlined,
    FileTextOutlined,
    CloudUploadOutlined,
    MoreOutlined,
    SearchOutlined,
    SortAscendingOutlined,
    LockOutlined,
    ClockCircleOutlined,
    SettingOutlined,
    TeamOutlined,
} from "@ant-design/icons";
import AttendanceDetails from "./AttendanceDetails";
import StudentAttendanceTab from "./StudentAttendanceTab";
import StudentGradesTab from "./StudentGradesTab";
import { PROFILE } from "~/utils/constant";
import ClassworkTab from "./ClassworkTab";
import ClassRecordTab from "./ClassRecordTab";
import StudyMaterialsTab from "./StudyMaterialsTab"; 
import SettingsTab from "./SettingsTab";
import AttendanceTab from "./AttendanceTab";
import StudentProfileDrawer from "./StudentProfileDrawer";
import useGlobalStore from "~/states/globalState";

import useClassRoomSettings from "~/hooks/useClassRoomSettings";
import "~/assets/scss/ClassroomDetailsBoard.scss";

const { Title, Text, Paragraph, Link } = Typography;
const { useBreakpoint } = Grid;

const ClassroomDetailsLoader = () => (
    <div className="classroom-details-board global-page-background">
        <div className="glass-panel classroom-details-tabs-wrap">
            <div className="page-spinner">
                <Spin size="large" tip="Loading class…" />
            </div>
        </div>
    </div>
);

const tabLabel = (icon, label, isRailLayout = false) => (
    <span className="classroom-details-tab-label">
        <span
            className={`classroom-details-tab-label__icon${
                isRailLayout
                    ? " classroom-details-tab-label__icon--rail"
                    : ""
            }`}
        >
            {icon}
        </span>
        <span>{label}</span>
    </span>
);

const StudentsTab = React.memo(
    ({ students, isFetching, onOpenProfile, onRefresh }) => {
        const [searchText, setSearchText] = useState("");
        const [sortBy, setSortBy] = useState("name-asc");
        const [generating, setGenerating] = useState(false); // ✅ BAGO

        // ✅ BAGO: kuhaon ang section_id sa mga students
        const sectionId = useMemo(() => {
            const first = students?.[0]?.student || {};
            return first?.section_id ?? first?.section?.id ?? null;
        }, [students]);

        // ✅ BAGO: Auto-generate handler
   const handleGenerateRollNumbers = async () => {
    if (!sectionId) {
        message.warning("No section found for these students.");
        return;
    }
    setGenerating(true);
    try {
        // ✅ Wala nay /api/ prefix, ug wala nay manual headers!
        // Automatic na ang token ug baseURL gikan sa axiosConfig
        const { data } = await axios.post(
            `sections/${sectionId}/generate-roll-numbers`
        );

        message.success(data.message || "Roll numbers generated!");
        if (onRefresh) onRefresh();
    } catch (err) {
        message.error(
            err?.response?.data?.message ||
                "Failed to generate roll numbers."
        );
    } finally {
        setGenerating(false);
    }
};

        const stats = useMemo(() => {
            const sections = new Set();
            students.forEach((st) => {
                const info = st?.student || {};
                if (info?.section?.name)
                    sections.add(info.section.name);
            });
            return {
                total: students.length,
                sections: sections.size,
            };
        }, [students]);

        const filteredStudents = useMemo(() => {
            const query = searchText.trim().toLowerCase();
            let list = students;
            if (query) {
                list = students.filter((student) => {
                    const info = student?.student || {};
                    const fullName = `${info?.fname || ""} ${
                        info?.mname || ""
                    } ${info?.lname || ""}`.toLowerCase();
                    const studentId = info?.student_id?.toLowerCase() || "";
                    const section =
                        info?.section?.name?.toLowerCase() || "";
                    return (
                        fullName.includes(query) ||
                        studentId.includes(query) ||
                        section.includes(query)
                    );
                });
            }
            const nameOf = (s) =>
                `${s?.student?.lname || ""} ${s?.student?.fname || ""}`
                    .trim()
                    .toLowerCase();
            const deptOf = (s) =>
                (s?.student?.section?.name || "").toLowerCase();
            const sorted = [...list];
            if (sortBy === "name-asc")
                sorted.sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
            else if (sortBy === "name-desc")
                sorted.sort((a, b) => nameOf(b).localeCompare(nameOf(a)));
            else if (sortBy === "section")
                sorted.sort(
                    (a, b) =>
                        deptOf(a).localeCompare(deptOf(b)) ||
                        nameOf(a).localeCompare(nameOf(b)),
                );
            return sorted;
        }, [searchText, students, sortBy]);


        return (
            <>
                <div className="tab-header">
                    <div className="tab-header__content">
                        <Text className="tab-header__eyebrow">
                            Student Management
                        </Text>
                        <Paragraph className="tab-header__description">
                            Review enrolled learners and search by name, LRN or
                            section. The administrator assigns who is in this
                            class.
                        </Paragraph>
                    </div>
                    <div className="tab-header__actions">
                        {/* ✅ BAGO: Auto-Generate Roll Numbers Button */}
                        <Button
                            type="primary"
                            loading={generating}
                            onClick={handleGenerateRollNumbers}
                            disabled={!sectionId}
                        >
                            Auto-Generate Roll Numbers
                        </Button>

                        <Input
                            placeholder="Search name, LRN, section..."
                            allowClear
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            className="classroom-details-students__search"
                            prefix={<SearchOutlined />}
                            style={{ width: 230 }}
                        />
                        <Select
                            value={sortBy}
                            onChange={setSortBy}
                            style={{ width: 150 }}
                            suffixIcon={<SortAscendingOutlined />}
                            options={[
                                { value: "name-asc", label: "Name A–Z" },
                                { value: "name-desc", label: "Name Z–A" },
                                { value: "section", label: "Section" },
                            ]}
                        />
                    </div>
                </div>

                <div className="classroom-details-students__stats">
                    <div className="classroom-details-students__stat">
                        <TeamOutlined />
                        <div>
                            <strong>{stats.total}</strong>
                            <span>Enrolled</span>
                        </div>
                    </div>
                    <div className="classroom-details-students__stat">
                        <ApartmentOutlined />
                        <div>
                            <strong>{stats.sections}</strong>
                            <span>Departments</span>
                        </div>
                    </div>
                    {searchText.trim() && (
                        <div className="classroom-details-students__stat classroom-details-students__stat--filter">
                            <SearchOutlined />
                            <div>
                                <strong>{filteredStudents.length}</strong>
                                <span>Matches</span>
                            </div>
                        </div>
                    )}
                </div>

                <Card className="classroom-details-students-card">
                    {isFetching ? (
                        <div className="classroom-details-students__loading">
                            <Spin />
                        </div>
                    ) : students.length > 0 ? (
                        filteredStudents.length === 0 ? (
                            <div className="classroom-details-students__empty">
                                <Empty description="No students match your search" />
                            </div>
                        ) : (
                            <List
                                itemLayout="horizontal"
                                className="classroom-details-students__list"
                                dataSource={filteredStudents}
                                renderItem={(student) => {
                                    const studentInfo = student?.student || {};
                                    const fullName =
                                        `${studentInfo?.lname || ""}, ${studentInfo?.fname || ""} ${studentInfo?.mname || ""}`.trim();
                                    const section =
                                        studentInfo?.section?.name ||
                                        "Section not assigned";
                                    return (
                                        <List.Item
                                            key={student.id}
                                            className="classroom-details-students__item"
                                        >
                                            <List.Item.Meta
                                                avatar={
                                                    <UserAvatar
                                                        imageUrl={`${PROFILE}${studentInfo?.user?.image}`}
                                                        userId={
                                                            studentInfo?.user
                                                                ?.id
                                                        }
                                                    />
                                                }
                                                title={
                                                    <Tooltip title="View student profile">
                                                        <Link
                                                            onClick={() =>
                                                                onOpenProfile(
                                                                    student,
                                                                )
                                                            }
                                                            className="classroom-details-students__link"
                                                        >
                                                            {fullName}
                                                        </Link>
                                                    </Tooltip>
                                                }
                                                description={
                                                    <div className="classroom-details-students__meta">
                                                        {/* ✅ BAGO: Roll Number chip */}
                                                        <span className="classroom-details-chip classroom-details-chip--soft">
                                                            RN: {studentInfo?.roll_number || "—"}
                                                        </span>

                                                        <span className="classroom-details-chip classroom-details-chip--soft">
                                                            {studentInfo?.lrn ||
                                                                "No LRN"}
                                                        </span>
                                                        <span className="classroom-details-chip classroom-details-chip--soft classroom-details-chip--accent">
                                                            {section}
                                                        </span>
                                                    </div>
                                                }
                                            />
                                        </List.Item>
                                    );
                                }}
                            />
                        )
                    ) : (
                        <div className="classroom-details-students__empty">
                            <Empty description="No learners in this section yet — the administrator assigns learners to a section, and this roster follows it." />
                        </div>
                    )}
                </Card>
            </>
        );
    },
);

const ClassroomDetails = () => {
    const screens = useBreakpoint();
    const { id } = useParams();
    const location = useLocation();
    const { isLoading: loadingSettings, data: classroom } =
        useClassRoomSettings(id);
   const { data: students = [], isFetching, refetch: refetchStudents } = useClassroomStudents(id); 
    const { data: attendance } = useClassroomAttendance(id);
    const { setField: setFieldGlobal } = useGlobalStore();
    const role = getStorage("userRole");
    const faculty_id = getStorage("faculty_id");

    const tabFromUrl = new URLSearchParams(location.search).get("tab");
    const [activeTab, setActiveTab] = useState(tabFromUrl || "classwork");

    useEffect(() => {
        if (tabFromUrl) setActiveTab(tabFromUrl);
    }, [tabFromUrl]);

    useEffect(() => {
        if (getStorage("userRole") === "student") return undefined;

        document.body.style.overflow = "hidden";
        const appContent = document.querySelector(".app-content");
        if (appContent) {
            appContent.style.overflow = "hidden";
            appContent.style.height = "calc(100vh - var(--header-height))";
        }
        return () => {
            document.body.style.overflow = "";
            if (appContent) {
                appContent.style.overflow = "auto";
                appContent.style.height = "calc(100vh - var(--header-height))";
            }
        };
    }, []);

    const openStudentProfile = useCallback(
        (student) => {
            setFieldGlobal("selectedStudent", student);
            setFieldGlobal("studentClassContext", {
                classId: id,
                className:
                    classroom?.class_name ||
                    classroom?.subject?.subject_name ||
                    "This Class",
                section: classroom?.section,
                subjectName: classroom?.subject?.subject_name,
                subjectCode: classroom?.subject?.subject_code,
                room: classroom?.room,
                day: classroom?.day,
            });
            setFieldGlobal("studentProfile", true);
        },
        [id, classroom, setFieldGlobal],
    );

    const tabItems =
        role === "student"
            ? [
                  {
                      key: "classwork",
                      label: tabLabel(
                          <FileDoneOutlined />,
                          "Class Activities",
                          screens.lg,
                      ),
                      children: <ClassworkTab />,
                  },
                  {
                      key: "attendance",
                      label: tabLabel(
                          <ClockCircleOutlined />,
                          "My Attendance",
                          screens.lg,
                      ),
                      children: (
                          <StudentAttendanceTab attendance={attendance} />
                      ),
                  },
                  {
                      key: "grades",
                      label: tabLabel(<BookOutlined />, "My Grades", screens.lg),
                      children: <StudentGradesTab />,
                  },
                     {
                      key: "reviewer",
                      label: tabLabel(
                          <FileTextOutlined />, // Pwede mong gawing BookOutlined or ReadOutlined kung meron ka
                          "My Reviewers",
                          screens.lg,
                      ),
                      children: <StudyMaterialsTab />,
                  },
                  
              ]
            : [
                  {
                      key: "classwork",
                      label: tabLabel(
                          <FileDoneOutlined />,
                          "Class Activities",
                          screens.lg,
                      ),
                      children: <ClassworkTab />,
                  },
                  {
                      key: "attendance",
                      label: tabLabel(
                          <ClockCircleOutlined />,
                          "Attendance",
                          screens.lg,
                      ),
                      children: <AttendanceTab />,
                  },
                  {
                      key: "students",
                      label: tabLabel(<TeamOutlined />, "Students", screens.lg),
                      children: (
                          <StudentsTab
                              students={students}
                              isFetching={isFetching}
                              onOpenProfile={openStudentProfile}
                              onRefresh={refetchStudents}
                          />
                      ),
                  },
                  {
                      key: "grades",
                      label: tabLabel(
                          <BookOutlined />,
                          "Class Record",
                          screens.lg,
                      ),
                      children: <ClassRecordTab />,
                  },

                {
                      key: "reviewer",
                      label: tabLabel(
                          <CloudUploadOutlined />, 
                          "Study Materials", // 👈 Ito ang lalabas sa teacher
                          screens.lg,
                      ),
                      children: <StudyMaterialsTab />, 
                  },
                
                  
              ];

    if (role === "faculty") {
        tabItems.push({
            key: "settings",
            label: tabLabel(<SettingOutlined />, "Settings", screens.lg),
            children: <SettingsTab />,
        });
    }

    const userID = getStorage("userID");

    const isAssignedFaculty =
        role === "faculty" && faculty_id === classroom?.faculty_id;
    const isEnrolledStudent =
        role === "student" &&
        students.some(
            (s) =>
                Number(s?.student?.user_id ?? s?.student?.user?.id) ===
                Number(userID),
        );
    const accessCheckPending =
        role === "student" && isFetching && students.length === 0;

    let pageContent = <ClassroomDetailsLoader />;

    if (!loadingSettings && !accessCheckPending) {
        if (!isAssignedFaculty && !isEnrolledStudent) {
            pageContent = (
                <div className="classroom-details-guard global-page-background">
                    <Card className="classroom-details-guard__card">
                        <div className="classroom-details-guard__icon">
                            <LockOutlined />
                        </div>
                        <Title level={2}>Access Denied</Title>
                        <Paragraph type="secondary">
                            You do not have permission to open this classroom
                            workspace. This area is available only to the
                            assigned teacher and enrolled learners.
                        </Paragraph>
                        <Space direction="vertical" style={{ width: "100%" }}>
                            <Button type="primary" href="/" block>
                                Go to Homepage
                            </Button>
                        </Space>
                    </Card>
                </div>
            );
        } else {
            pageContent = (
                <div className="glass-panel classroom-details-tabs-wrap">
                    <div className="classroom-details-tabs-header">
                        <Tabs
                            activeKey={activeTab}
                            onChange={setActiveTab}
                            tabBarGutter={8}
                            tabPosition={screens.lg ? "left" : "top"}
                            type="line"
                            className="classroom-tab classroom-details-tabs classroom-details-tabs--grouped"
                            items={tabItems}
                            more={{ icon: <MoreOutlined /> }}
                        />
                    </div>
                </div>
            );
        }
    }

    return (
        <>
            <AttendanceDetails />
            <StudentProfileDrawer />
            <Layout
                
            >
                <HeaderTitle />
                {pageContent}
            </Layout>
        </>
    );
};

export default React.memo(ClassroomDetails);
