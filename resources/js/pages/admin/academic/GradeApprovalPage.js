import React, { useState } from "react";
import {
    Card,
    Table,
    Typography,
    Tag,
    Button,
    Space,
    Drawer,
    Statistic,
    Row,
    Col,
    Empty,
    Segmented,
    Modal,
    Input,
    message,
    Descriptions,
    Alert,
    theme as antdTheme,
} from "antd";
import {
    CheckCircleOutlined,
    CloseCircleOutlined,
    FileDoneOutlined,
    EyeOutlined,
    ClockCircleOutlined,
    ReloadOutlined,
} from "@ant-design/icons";
import { useQueryClient } from "react-query";
import { Layout, Breadcrumb } from "~/components";
import axiosConfig from "~/utils/axiosConfig";
import {
    useAcademicApprovals,
    useAcademicSubmission,
} from "~/hooks/useAcademicApprovals";
import { formatDate } from "../../../utils/helper";
import "~/assets/scss/AdminDashboardPage.scss";

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

/**
 * Admin decision point for submitted grades.
 *
 * Faculty submission already locked the class and notified admin, and the
 * student portal already refuses to show a grade unless the record is
 * approved — but nothing could set that approval. This is that step: review
 * the actual grades, then release them to students or hand them back.
 */
const GradeApprovalPage = () => {
    const { token } = antdTheme.useToken();
    const queryClient = useQueryClient();

    const [status, setStatus] = useState("pending");
    const [openId, setOpenId] = useState(null);
    const [acting, setActing] = useState(false);

    const { data, isLoading } = useAcademicApprovals(status);
    const { data: submission, isLoading: loadingOne } =
        useAcademicSubmission(openId);

    const records = data?.records ?? [];
    const counts = data?.counts ?? {};

    const refresh = () => {
        queryClient.invalidateQueries(["academic-approvals"]);
        queryClient.invalidateQueries(["academic-submission"]);
    };

    const approve = (record) => {
        Modal.confirm({
            title: "Release these grades to students?",
            icon: <CheckCircleOutlined style={{ color: token.colorSuccess }} />,
            content: (
                <span>
                    <strong>{record.student_count}</strong> student(s) in{" "}
                    <strong>{record.class_name}</strong> will be able to see
                    their final grades immediately. The class stays locked so
                    the grades cannot change afterwards.
                </span>
            ),
            okText: "Approve & release",
            onOk: async () => {
                setActing(true);
                try {
                    await axiosConfig.post(
                        `admin/academic-records/${record.id}/approve`,
                    );
                    message.success("Grades approved and released to students");
                    setOpenId(null);
                    refresh();
                } catch (e) {
                    message.error(
                        e?.response?.data?.message ?? "Could not approve",
                    );
                } finally {
                    setActing(false);
                }
            },
        });
    };

    const decline = (record) => {
        let reason = "";
        Modal.confirm({
            title: "Return these grades to the instructor?",
            icon: <CloseCircleOutlined style={{ color: token.colorError }} />,
            content: (
                <div>
                    <Paragraph style={{ marginBottom: 8 }}>
                        The class will be unlocked so{" "}
                        <strong>{record.faculty ?? "the instructor"}</strong>{" "}
                        can correct and resubmit. They'll see your reason.
                    </Paragraph>
                    <TextArea
                        rows={3}
                        maxLength={500}
                        placeholder="What needs fixing? e.g. Midterm column looks transposed for 3 students."
                        onChange={(e) => {
                            reason = e.target.value;
                        }}
                    />
                </div>
            ),
            okText: "Return for correction",
            okButtonProps: { danger: true },
            onOk: async () => {
                if (!reason.trim()) {
                    message.error("Please give a reason — the instructor needs it to act.");
                    throw new Error("no reason");
                }
                setActing(true);
                try {
                    await axiosConfig.post(
                        `admin/academic-records/${record.id}/decline`,
                        { reason: reason.trim() },
                    );
                    message.success("Returned to the instructor");
                    setOpenId(null);
                    refresh();
                } catch (e) {
                    message.error(
                        e?.response?.data?.message ?? "Could not return",
                    );
                } finally {
                    setActing(false);
                }
            },
        });
    };

    const statusTag = (s) =>
        s === "approved" ? (
            <Tag color="green" icon={<CheckCircleOutlined />}>Released</Tag>
        ) : s === "declined" ? (
            <Tag color="red" icon={<CloseCircleOutlined />}>Returned</Tag>
        ) : (
            <Tag color="orange" icon={<ClockCircleOutlined />}>Awaiting review</Tag>
        );

    const columns = [
        {
            title: "Class",
            key: "class",
            render: (_, r) => (
                <div>
                    <Text strong>{r.class_name}</Text>
                    <div style={{ fontSize: 12, color: token.colorTextTertiary }}>
                        {[r.subject_code, r.subject].filter(Boolean).join(" · ")}
                    </div>
                </div>
            ),
        },
        { title: "Instructor", dataIndex: "faculty", render: (v) => v || "—" },
        {
            title: "Term",
            key: "term",
            render: (_, r) =>
                [r.school_year, r.quarter].filter(Boolean).join(" · ") || "—",
        },
        {
            title: "Students",
            key: "students",
            width: 150,
            render: (_, r) => (
                <Space size={4}>
                    <Tag>{r.student_count}</Tag>
                    <Tag color="green">{r.passed} passed</Tag>
                    {r.failed > 0 && <Tag color="red">{r.failed} failed</Tag>}
                </Space>
            ),
        },
        {
            title: "Avg rating",
            dataIndex: "avg_rating",
            width: 110,
            render: (v) => (v == null ? "—" : v),
        },
        {
            title: "Submitted",
            dataIndex: "submitted_at",
            width: 160,
            render: (d) => (d ? formatDate(d, true) : "—"),
        },
        {
            title: "Status",
            dataIndex: "status",
            width: 160,
            render: statusTag,
        },
        {
            title: "",
            key: "actions",
            width: 210,
            render: (_, r) => (
                <Space>
                    <Button
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => setOpenId(r.id)}
                    >
                        Review
                    </Button>
                    {r.status === "pending" && (
                        <Button
                            size="small"
                            type="primary"
                            onClick={() => approve(r)}
                            loading={acting}
                        >
                            Approve
                        </Button>
                    )}
                </Space>
            ),
        },
    ];

    const openRecord = records.find((r) => r.id === openId);

    return (
        <Layout breadcrumb={Breadcrumb.Faculty(["Grade Approval"])}>
            <div className="global-page-background app-page-board adm-board">
                <div className="app-page-header">
                    <div className="app-page-intro">
                        <Title level={2}>
                            <FileDoneOutlined style={{ marginRight: 10 }} />
                            Grade Approval
                        </Title>
                        <Text>
                            Grades submitted by instructors. Students cannot see
                            a grade until it is approved here.
                        </Text>
                    </div>
                </div>

            <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
                <Col xs={8}>
                    <Card size="small">
                        <Statistic
                            title="Awaiting review"
                            value={counts.pending ?? 0}
                            valueStyle={{
                                color: counts.pending
                                    ? token.colorWarning
                                    : token.colorTextTertiary,
                            }}
                        />
                    </Card>
                </Col>
                <Col xs={8}>
                    <Card size="small">
                        <Statistic title="Released" value={counts.approved ?? 0} />
                    </Card>
                </Col>
                <Col xs={8}>
                    <Card size="small">
                        <Statistic title="Returned" value={counts.declined ?? 0} />
                    </Card>
                </Col>
            </Row>

            {counts.pending > 0 && status !== "pending" && (
                <Alert
                    type="warning"
                    showIcon
                    style={{ marginBottom: 16 }}
                    message={`${counts.pending} submission(s) still waiting — students in those classes cannot see their grades yet.`}
                />
            )}

            <Card
                title={
                    <Segmented
                        value={status}
                        onChange={setStatus}
                        options={[
                            { label: "Pending", value: "pending" },
                            { label: "Released", value: "approved" },
                            { label: "Returned", value: "declined" },
                            { label: "All", value: "all" },
                        ]}
                    />
                }
                extra={
                    <Button size="small" icon={<ReloadOutlined />} onClick={refresh}>
                        Refresh
                    </Button>
                }
            >
                <Table
                    rowKey="id"
                    loading={isLoading}
                    dataSource={records}
                    columns={columns}
                    size="small"
                     scroll={{ x: "max-content" }} //horizontal scroll
                    pagination={{ pageSize: 10, size: "small" }}
                    locale={{
                        emptyText: (
                            <Empty
                                image={Empty.PRESENTED_IMAGE_SIMPLE}
                                description="Nothing here"
                            />
                        ),
                    }}
                />
            </Card>

            {/* Review drawer — never approve a class sight-unseen */}
            <Drawer
                title="Review submitted grades"
                width={760}
                open={!!openId}
                onClose={() => setOpenId(null)}
                className="app-drawer-surface"
                footer={
                    openRecord?.status === "pending" ? (
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                            <Button
                                danger
                                onClick={() => decline(openRecord)}
                                loading={acting}
                            >
                                Return for correction
                            </Button>
                            <Button
                                type="primary"
                                onClick={() => approve(openRecord)}
                                loading={acting}
                            >
                                Approve & release
                            </Button>
                        </div>
                    ) : null
                }
            >
                {loadingOne ? null : submission ? (
                    <>
                        <Descriptions size="small" column={2} bordered style={{ marginBottom: 16 }}>
                            <Descriptions.Item label="Class">
                                {submission.record.class_name}
                            </Descriptions.Item>
                            <Descriptions.Item label="Subject">
                                {submission.record.subject ?? "—"}
                            </Descriptions.Item>
                            <Descriptions.Item label="Instructor">
                                {submission.record.faculty ?? "—"}
                            </Descriptions.Item>
                            <Descriptions.Item label="Term">
                                {[submission.record.school_year, submission.record.quarter]
                                    .filter(Boolean)
                                    .join(" · ") || "—"}
                            </Descriptions.Item>
                            <Descriptions.Item label="Submitted">
                                {submission.record.submitted_at
                                    ? formatDate(submission.record.submitted_at, true)
                                    : "—"}
                            </Descriptions.Item>
                            <Descriptions.Item label="Status">
                                {statusTag(submission.record.status)}
                            </Descriptions.Item>
                        </Descriptions>

                        <Table
                            rowKey="student_id"
                            size="small"
                            scroll={{ x: "max-content" }}
                            dataSource={submission.grades}
                            pagination={{ pageSize: 15, size: "small" }}
                            columns={[
                                { title: "LRN", dataIndex: "lrn", width: 140 },
                                { title: "Name", dataIndex: "name" },
                                { title: "1st Quarter", dataIndex: "q1_grade", width: 100, align: "center" },
                                { title: "2nd Quarter", dataIndex: "q2_grade", width: 100, align: "center" },
                                { title: "3rd Quarter", dataIndex: "q3_grade", width: 100, align: "center" },
                                {
                                    title: "Final Grade",
                                    dataIndex: "final_grade",
                                    width: 110,
                                    align: "center",
                                    render: (v) => <strong>{v ?? "—"}</strong>,
                                },
                                {
                                    title: "Descriptor",
                                    dataIndex: "descriptor",
                                    width: 170,
                                },
                                {
                                    title: "Remarks",
                                    dataIndex: "remarks",
                                    width: 100,
                                    render: (v) =>
                                        v ? (
                                            <Tag color={v === "Passed" ? "green" : "red"}>{v}</Tag>
                                        ) : (
                                            "—"
                                        ),
                                },
                            ]}
                        />
                    </>
                ) : null}
            </Drawer>
            </div>
        </Layout>
    );
};

export default GradeApprovalPage;
