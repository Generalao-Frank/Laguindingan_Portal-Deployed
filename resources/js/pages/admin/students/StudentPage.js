import {
    EditOutlined,
    EyeOutlined,
    MessageOutlined,
    PlusOutlined,
    ReloadOutlined,
    RiseOutlined,
    TeamOutlined,
    UserOutlined,
} from "@ant-design/icons";
import {
    Badge,
    Button,
    Card,
    Modal,
    Pagination,
    Space,
    Table,
    Tooltip,
    Typography,
    message,
} from "antd";
import React, { useState } from "react";
import axiosConfig from "~/utils/axiosConfig";
import { useMutation, useQueryClient } from "react-query";
import {
    Breadcrumb,
    Layout,
    StudentFilter,
    UserAvatar,
} from "~/components";
import { useStudents } from "~/hooks";
import StudentProfileDrawer from "~/pages/faculty/classroom/StudentProfileDrawer";
import useGlobalStore from "~/states/globalState";
import useStudentStore from "~/states/studentState";
import { PROFILE } from "~/utils/constant";
import { FormStudent } from "./index";

const getFullName = (student) =>
    [
        student?.fname,
        student?.mname ? `${student.mname.charAt(0)}.` : "",
        student?.lname,
    ]
        .filter(Boolean)
        .join(" ");

const { Text, Title } = Typography;

const StudentPage = () => {
    const queryClient = useQueryClient();
    const {
        createStudent,
        setCreateStudent,
        createNewStudent,
        setEdit,
        editStudent,
        setSubmit,
        perPage,
        image,
        setImage,
        setProfile,
        imageProfile,
        filterBy,
        setFilterBy,
        page,
        setPage,
        setField,
    } = useStudentStore();

    const { setField: setFieldGlobal } = useGlobalStore();

    const { isLoading, data, isFetching, refetch } = useStudents(
        page,
        perPage,
        filterBy,
    );

    const openProfile = (student) => {
        if (!student) return;
        setFieldGlobal("studentClassContext", null);
        setFieldGlobal("selectedStudent", {
            studentName: getFullName(student),
            studentId: student?.lrn,
            student: {
                ...student,
                course: {
                    section: student?.section,
                    course_name: student?.course_name,
                },
                user: { id: student?.user_id, image: student?.image },
            },
        });
        setFieldGlobal("studentProfile", true);
    };


    const mutation = useMutation(createNewStudent, {
        onMutate: () => {
            setSubmit(true);
        },
        onSuccess: (data) => {
            if (data) {
                queryClient.invalidateQueries("students");
                const action = data?.data === "saved" ? "created" : "saved";
                message.success(`Student successfully ${action}!`);
                setTimeout(() => {
                    setField("createStudent", false);
                    setField("isClear", false);
                    setField("isSubmit", false);
                }, 500);
            } else {
                setField("isSubmit", false);
            }
        },
        onError: () => {
            setField("isSubmit", false);
            message.error("Failed to save student. Please try again.");
        },
    });

    const clearFilter = () => setFilterBy(null);

    const [selectedIds, setSelectedIds] = useState([]);
    const [promoting, setPromoting] = useState(false);

    const promoteSelected = () => {
        Modal.confirm({
            title: `Promote ${selectedIds.length} learner${selectedIds.length > 1 ? "s" : ""} to the next grade level?`,
            content:
                "Use this when moving learners up for the new school year. " +
                "Each learner moves one grade level up (e.g. Grade 1 → Grade 2) " +
                "and follows the next grade's section when it has only one. " +
                "Grade 6 learners are skipped — they are graduating.",
            okText: "Promote",
            centered: true,
            onOk: async () => {
                setPromoting(true);
                try {
                    const { data: res } = await axiosConfig.post(
                        "students/promote",
                        { student_ids: selectedIds },
                    );
                    if (res?.success === false) {
                        throw new Error(res?.message || "Promotion failed.");
                    }
                    const parts = [`${res.promoted} promoted`];
                    if (res.graduating)
                        parts.push(`${res.graduating} graduating (skipped)`);
                    if (res.no_level)
                        parts.push(`${res.no_level} without a grade level`);
                    message.success(parts.join(" · "));
                    setSelectedIds([]);
                    queryClient.invalidateQueries("students");
                } catch (error) {
                    if (!error?.response) {
                        message.error(
                            error.message || "Promotion failed. Try again.",
                        );
                    }
                } finally {
                    setPromoting(false);
                }
            },
        });
    };

    const columns = [
        {
            title: "Student ID",
            width: 150,
            dataIndex: "id",
            key: "id",
        },
        {
            title: "Name",
            dataIndex: "name",
            key: "name",
            render: (value) => (
                <Tooltip title="View student details">
                    <Space
                        className="student-name-cell"
                        style={{ cursor: "pointer" }}
                        onClick={() => openProfile(value)}
                    >
                        <UserAvatar imageUrl={`${PROFILE}${value.image}`} />
                        <a>{getFullName(value)}</a>
                    </Space>
                </Tooltip>
            ),
        },
        {
            title: "Grade Level",
            dataIndex: "grade_level",
            key: "grade_level",
        },
        {
            title: "Section",
            dataIndex: "section",
            key: "section",
        },
        {
            title: "Email",
            dataIndex: "email",
            key: "email",
        },
        {
            title: "Phone",
            dataIndex: "phone",
            key: "phone",
        },
        {
            title: "Action",
            key: "action",
            width: 160,
            render: (value) => {
                const canMessage = Boolean(
                    value?.data?.user_id || value?.data?.user?.id,
                );
                return (
                    <Space>
                        <Tooltip title="View details">
                            <Button
                                shape="circle"
                                icon={<EyeOutlined />}
                                onClick={() => openProfile(value?.data)}
                            />
                        </Tooltip>
                        <Tooltip title="Edit">
                            <Button
                                shape="circle"
                                icon={<EditOutlined />}
                                onClick={() => {
                                    setCreateStudent(true);
                                    setEdit(value?.data);
                                }}
                            />
                        </Tooltip>
                    </Space>
                );
            },
        },
    ];

    const student_list =
        !isLoading && Array.isArray(data?.students)
            ? data.students.map((student) => ({
                  key: student?.id,
                  id: student?.lrn || "",
                  name: student,
                  email: student?.email,
                  phone: student?.phone !== "undefined" ? student?.phone : "",
                  grade_level: student?.grade_level,
                  section: student?.section,
                  data: student,
              }))
            : [];

    return (
        <Layout breadcrumb={Breadcrumb.Student()}>
            <div className="global-page-background app-page-board">
                <div className="app-page-header">
                    <div className="app-page-intro">
                        <Badge
                            count={`${data?.total || 0} records`}
                            className="app-page-badge"
                        />
                        <Title level={2}>Students</Title>
                        <Text type="secondary">
                            Manage and view all enrolled students
                        </Text>
                    </div>
                    <div className="app-page-tools">
                        <Button
                            icon={<ReloadOutlined />}
                            onClick={() => refetch()}
                            loading={isFetching}
                        >
                            Refresh
                        </Button>
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => {
                                setCreateStudent(true);
                                setImage(null);
                            }}
                        >
                            Add Student
                        </Button>
                    </div>
                </div>

                <div className="app-page-stats">
                    <div className="app-page-stat app-page-stat--blue">
                        <TeamOutlined />
                        <div>
                            <strong>{data?.total || 0}</strong>
                            <span>Total Students</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--green">
                        <UserOutlined />
                        <div>
                            <strong>{student_list.length}</strong>
                            <span>This Page</span>
                        </div>
                    </div>
                </div>

                <Card className="data-list-card" bordered={false}>
                    <div className="data-toolbar">
                        <StudentFilter
                            submitForm={(params) => {
                                setFilterBy(params);
                                queryClient.invalidateQueries("students");
                            }}
                            clearFilter={clearFilter}
                            loading={isFetching}
                        />
                    </div>

                    <div className="data-meta">
                        <Text className="data-meta__text">
                            Showing {student_list.length} of{" "}
                            {data?.total || 0} students
                        </Text>
                        {selectedIds.length > 0 && (
                            <Space>
                                <Text type="secondary">
                                    {selectedIds.length} selected
                                </Text>
                                <Button onClick={() => setSelectedIds([])}>
                                    Clear
                                </Button>
                                <Button
                                    type="primary"
                                    icon={<RiseOutlined />}
                                    loading={promoting}
                                    onClick={promoteSelected}
                                >
                                    Promote to Next Grade
                                </Button>
                            </Space>
                        )}
                    </div>

                    <Table
                        loading={isFetching}
                        pagination={false}
                        columns={columns}
                        dataSource={student_list}
                        className="data-list"
                        rowSelection={{
                            selectedRowKeys: selectedIds,
                            onChange: (keys) => setSelectedIds(keys),
                            preserveSelectedRowKeys: true,
                        }}
                    />

                    <div className="data-pagination">
                        {!isLoading && (
                            <Pagination
                                current={page + 1}
                                total={data?.total || 0}
                                pageSize={perPage}
                                showSizeChanger={false}
                                onChange={(p) => setPage(p - 1)}
                                showTotal={(total, range) =>
                                    `${range[0]}–${range[1]} of ${total} students`
                                }
                            />
                        )}
                    </div>
                </Card>
            </div>

            <FormStudent
                submitForm={(params) => {
                    params.id = editStudent?.id || null;
                    params.user_id = editStudent?.user_id;
                    params.image = imageProfile;
                    params.attendance_profile = image;
                    mutation.mutate(params);
                }}
            />

            <StudentProfileDrawer />
        </Layout>
    );
};

export default React.memo(StudentPage);
