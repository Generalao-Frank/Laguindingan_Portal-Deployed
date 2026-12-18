import {
    Badge,
    Card,
    Empty,
    Input,
    Select,
    Spin,
    Typography,
    message,
} from "antd";
import {
    BookOutlined,
    CalendarOutlined,
    EnvironmentOutlined,
    SearchOutlined,
    TeamOutlined,
} from "@ant-design/icons";
import React, { useState, useMemo } from "react";
import {
    Layout,
    FloatingButton,
    Breadcrumb,
    ImageUploadModal,
} from "~/components";
import FormAddClassroom from "./FormAddClassroom";
import useClassroomStore from "~/states/classroomState";
import { useMutation, useQueryClient } from "react-query";
import useArchiveClassroom from "~/hooks/useArchiveClassroom";
import { useHistory } from "react-router-dom";
import {
    ClassroomCard,
    normalizeClassroom,
} from "~/pages/Classroom/ClassroomCard";
import "./ArchiveClassroomPage.scss";

const { Title, Text } = Typography;

const ArchiveClassroomPage = () => {
    const history = useHistory();
    const { data, isFetching } = useArchiveClassroom();
    const { storeClassroom, setField, classroom } = useClassroomStore();
    const [modalVisible, setModalVisible] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedYear, setSelectedYear] = useState(null);
    const [selectedQuarter, setSelectedQuarter] = useState(null);
    const queryClient = useQueryClient();

    const mutation = useMutation(storeClassroom, {
        onMutate: () => {
            setField("isSubmit", true);
        },
        onSuccess: (result) => {
            if (result) {
                queryClient.invalidateQueries("classroom-list");
                const action = result?.data === "saved" ? "created" : "saved";
                message.success(`Classroom successfully ${action}!`);
                setField("formClassroom", false);
                setField("isClear", true);
                setField("isSubmit", false);
                setField("classroom", null);
            } else {
                setField("isSubmit", false);
            }
        },
        onError: () => {
            message.error("Failed to create classroom. Please try again.");
        },
    });

    const handleNavigate = (slug) => {
        history.push(`/classroom-details/${slug}`);
    };

    // Calculate statistics
    const stats = useMemo(() => {
        if (!data) return { total: 0, totalStudents: 0, years: 0, quarters: 0 };
        let total = 0, totalStudents = 0, quarters = 0;
        data.forEach((year) => {
            if (year.quarters) {
                quarters += year.quarters.length;
                year.quarters.forEach((q) => {
                    if (q.classrooms) {
                        total += q.classrooms.length;
                        q.classrooms.forEach((c) => {
                            totalStudents += c.students_count || 0;
                        });
                    }
                });
            }
        });
        return { total, totalStudents, years: data.length, quarters };
    }, [data]);

    // Flatten all archived classrooms for filtering and display
    const allClassrooms = useMemo(() => {
        if (!data) return [];
        const flattened = [];
        data.forEach((year) => {
            year.quarters?.forEach((q) => {
                q.classrooms?.forEach((c) => {
                    flattened.push({ ...c, year: year.year, quarter: q.name });
                });
            });
        });
        return flattened;
    }, [data]);

    // Filter, then normalize into the shared ClassroomCard shape.
    const filteredClassrooms = useMemo(() => {
        const term = searchTerm.toLowerCase();
        return allClassrooms
            .filter((item) => {
                const matchesYear = !selectedYear || item.year === selectedYear;
                const matchesQuarter =
                    !selectedQuarter || item.quarter === selectedQuarter;
                const subjectName =
                    typeof item.subject === "string"
                        ? item.subject
                        : item.subject?.subject_name || "";
                const matchesSearch =
                    term === "" ||
                    subjectName.toLowerCase().includes(term) ||
                    item.course_code?.toLowerCase().includes(term) ||
                    item.class_name?.toLowerCase().includes(term);
                return matchesYear && matchesQuarter && matchesSearch;
            })
            .map((item, i) => normalizeClassroom(item, i, { archive: true }));
    }, [allClassrooms, searchTerm, selectedYear, selectedQuarter]);

    const yearOptions = useMemo(
        () => data?.map((y) => ({ label: y.year, value: y.year })) || [],
        [data],
    );

    const quarterOptions = useMemo(() => {
        const quarters = new Set();
        data?.forEach((year) => {
            year.quarters?.forEach((q) => quarters.add(q.name));
        });
        return Array.from(quarters).map((s) => ({ label: s, value: s }));
    }, [data]);

    return (
        <Layout breadcrumb={Breadcrumb.Faculty("Archive Classrooms")}>
            <div className="classroom-board archive-board global-page-background app-page-board">
                {/* Header Section */}
                <div className="app-page-header">
                    <div className="app-page-intro">
                        <Badge
                            count={`${stats.total} archived`}
                            className="app-page-badge"
                        />
                        <Title level={2}>Archive Classrooms</Title>
                        <Text>
                            Review and manage classrooms from past years and
                            quarters — view student records and archived materials.
                        </Text>
                    </div>

                    <div className="classroom-board__tools">
                        <Input
                            allowClear
                            size="large"
                            prefix={<SearchOutlined />}
                            placeholder="Search archived classrooms"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                        />
                    </div>
                </div>

                {/* Stats Section */}
                <div className="app-page-stats">
                    <div className="app-page-stat app-page-stat--blue">
                        <BookOutlined />
                        <div>
                            <strong>{stats.total}</strong>
                            <span>Total Classrooms</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--cyan">
                        <CalendarOutlined />
                        <div>
                            <strong>{stats.years}</strong>
                            <span>Academic Years</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--green">
                        <EnvironmentOutlined />
                        <div>
                            <strong>{stats.quarters}</strong>
                            <span>Quarters</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--violet">
                        <TeamOutlined />
                        <div>
                            <strong>{stats.totalStudents}</strong>
                            <span>Total Students</span>
                        </div>
                    </div>
                </div>

                {/* Filter Section */}
                <div className="archive-board__filters">
                    <div className="archive-board__filter-item">
                        <Text type="secondary" style={{ fontSize: 12 }}>Year:</Text>
                        <Select
                            placeholder="All years"
                            options={yearOptions}
                            value={selectedYear}
                            onChange={setSelectedYear}
                            allowClear
                            style={{ width: 140 }}
                        />
                    </div>
                    <div className="archive-board__filter-item">
                        <Text type="secondary" style={{ fontSize: 12 }}>Quarter:</Text>
                        <Select
                            placeholder="All quarters"
                            options={quarterOptions}
                            value={selectedQuarter}
                            onChange={setSelectedQuarter}
                            allowClear
                            style={{ width: 160 }}
                        />
                    </div>
                </div>

                {/* Classrooms Grid — shared ClassroomCard */}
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
                                showStats={false}
                                openLabel="View Archive"
                            />
                        ))}
                    </div>
                ) : (
                    <Card className="classroom-empty-card classroom-empty-card--glass">
                        <Empty
                            description={
                                <div>
                                    <Title level={4}>No Archived Classrooms</Title>
                                    <Text type="secondary">
                                        Classrooms from previous years and quarters
                                        will appear here.
                                    </Text>
                                </div>
                            }
                            imageStyle={{ height: 120 }}
                        />
                    </Card>
                )}
            </div>

            {/* <FloatingButton
                label="Create New Classroom"
                onClick={() => setField("formClassroom", true)}
            /> */}
            <FormAddClassroom
                submitForm={(params) => {
                    params.id = classroom?.id || null;
                    mutation.mutate(params);
                }}
            />
            <ImageUploadModal
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
            />
        </Layout>
    );
};

export default React.memo(ArchiveClassroomPage);
