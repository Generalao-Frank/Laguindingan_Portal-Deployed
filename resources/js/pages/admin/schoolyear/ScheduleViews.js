import React from "react";
import { Avatar, Button, Drawer, Progress, Space, Tag, Typography } from "antd";
import {
    ApartmentOutlined,
    BankOutlined,
    BookOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    EditOutlined,
    IdcardOutlined,
    RiseOutlined,
    TeamOutlined,
    UserOutlined,
    WarningOutlined,
} from "@ant-design/icons";
import { PROFILE, QUARTERS } from "~/utils/constant";

const { Text, Title } = Typography;

const PALETTE = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6"];

const SummaryRow = ({ icon, label, children }) => (
    <div className="sy-class-summary__row">
        <span className="sy-class-summary__row-icon">{icon}</span>
        <span className="sy-class-summary__row-label">{label}</span>
        <span className="sy-class-summary__row-value">{children}</span>
    </div>
);

export const ClassSummaryDrawer = ({ open, onClose, row, onEdit }) => {
    const r = row || {};
    const total = r.student_count || 0;
    const graded = r.graded_count || 0;
    const pass = r.pass_count || 0;
    const fail = r.fail_count || 0;
    const pending = Math.max(0, total - graded);
    const passPct = total ? Math.round((pass / total) * 100) : 0;
    const facultyImg = r.faculty_image ? `${PROFILE}${r.faculty_image}` : undefined;

    return (
        <Drawer
            title={
                <Space>
                    <BookOutlined style={{ color: "var(--brand-400)" }} />
                    <span style={{ fontWeight: 700 }}>Class Summary</span>
                </Space>
            }
            width={420}
            rootClassName="form-drawer-root"
            open={open}
            onClose={onClose}
            footer={
                onEdit && (
                    <Button
                        type="primary"
                        icon={<EditOutlined />}
                        block
                        onClick={() => onEdit(r)}
                    >
                        Edit / Reassign Teacher
                    </Button>
                )
            }
        >
            {/* Hero */}
            <div className="sy-class-summary__hero">
                <Title level={4} style={{ margin: 0 }}>{r.subject_name || r.class_name || "Class"}</Title>
                <Space size={6} wrap style={{ marginTop: 6 }}>
                    {r.subject_code && <Tag color="blue">{r.subject_code}</Tag>}
                    {r.section && <Tag>§ {r.section}</Tag>}
                    <Tag color={r.status === "active" ? "green" : "default"}>
                        {r.status === "active" ? "Active" : "Locked"}
                    </Tag>
                </Space>
            </div>

            {/* Quick stats */}
            <div className="sy-class-summary__stats">
                <div className="sy-class-summary__stat">
                    <strong>{total}</strong>
                    <span>Enrolled</span>
                </div>
                <div className="sy-class-summary__stat">
                    <strong style={{ color: "#22c55e" }}>{pass}</strong>
                    <span>Passed</span>
                </div>
                <div className="sy-class-summary__stat">
                    <strong style={{ color: "#ef4444" }}>{fail}</strong>
                    <span>Failed</span>
                </div>
                <div className="sy-class-summary__stat">
                    <strong>{r.avg_rating ?? "—"}</strong>
                    <span>Avg Rating</span>
                </div>
            </div>

            {/* Pass rate */}
            {total > 0 && (
                <div className="sy-class-summary__progress">
                    <div className="sy-class-summary__progress-head">
                        <Text type="secondary" style={{ fontSize: 12 }}>Pass rate</Text>
                        <Text strong style={{ fontSize: 12 }}>{passPct}%</Text>
                    </div>
                    <Progress
                        percent={passPct}
                        showInfo={false}
                        size="small"
                        strokeColor={passPct >= 80 ? "#22c55e" : passPct >= 60 ? "#f59e0b" : "#ef4444"}
                    />
                    <Space size={6} wrap style={{ marginTop: 8 }}>
                        <Tag icon={<CheckCircleOutlined />} color="success">{pass} passed</Tag>
                        <Tag icon={<CloseCircleOutlined />} color="error">{fail} failed</Tag>
                        <Tag>{pending} pending</Tag>
                    </Space>
                </div>
            )}

            {/* Details */}
            <div className="sy-class-summary__details">
                <SummaryRow icon={<UserOutlined />} label="Teacher">
                    <Space>
                        <Avatar size={24} src={facultyImg} icon={<UserOutlined />} />
                        {r.faculty_name || "—"}
                    </Space>
                </SummaryRow>
                <SummaryRow icon={<IdcardOutlined />} label="Class">
                    {r.class_name || "—"}
                </SummaryRow>
                <SummaryRow icon={<TeamOutlined />} label="Enrollment">
                    {total} learner{total === 1 ? "" : "s"}
                </SummaryRow>
                <SummaryRow icon={<RiseOutlined />} label="Graded">
                    {graded}/{total}{pending ? ` · ${pending} pending` : ""}
                </SummaryRow>
            </div>
        </Drawer>
    );
};

/* ── Student summary drawer (at-risk drill-in) ─────────────────────────── */
// DepEd passing mark.
const STUDENT_PASS = 75;
const gradeTag = (g) => {
    if (g == null) return <Tag>—</Tag>;
    const v = Number(g);
    const color = v >= 90 ? "purple" : v >= 85 ? "geekblue" : v >= STUDENT_PASS ? "green" : "red";
    return <Tag color={color}>{Math.round(v)}</Tag>;
};

export const StudentSummaryDrawer = ({ open, onClose, student, rows = [] }) => {
    const s = student || {};
    const graded = rows.filter((e) => e.final_grade != null);
    const failed = graded.filter((e) => e.remarks === "Failed");
    const avg = graded.length
        ? Math.round((graded.reduce((a, e) => a + Number(e.final_grade), 0) / graded.length) * 100) / 100
        : null;
    const passPct = graded.length ? Math.round(((graded.length - failed.length) / graded.length) * 100) : 0;
    const img = s.image ? `${PROFILE}${s.image}` : undefined;

    return (
        <Drawer
            title={
                <Space>
                    <TeamOutlined style={{ color: "var(--brand-400)" }} />
                    <span style={{ fontWeight: 700 }}>Learner Summary</span>
                </Space>
            }
            width={440}
            rootClassName="form-drawer-root"
            open={open}
            onClose={onClose}
        >
            {/* Hero */}
            <div className="sy-class-summary__hero" style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <Avatar size={56} src={img} icon={<UserOutlined />} />
                <div style={{ minWidth: 0 }}>
                    <Title level={4} style={{ margin: 0 }}>{s.name || "Learner"}</Title>
                    <Space size={6} wrap style={{ marginTop: 6 }}>
                        {s.lrn && <Tag icon={<IdcardOutlined />}>{s.lrn}</Tag>}
                        {s.section && <Tag icon={<ApartmentOutlined />}>{s.section}</Tag>}
                        {failed.length > 0 && (
                            <Tag color="red" icon={<WarningOutlined />}>
                                {failed.length} failing
                            </Tag>
                        )}
                    </Space>
                </div>
            </div>

            {/* Quick stats */}
            <div className="sy-class-summary__stats">
                <div className="sy-class-summary__stat">
                    <strong>{rows.length}</strong>
                    <span>Subjects</span>
                </div>
                <div className="sy-class-summary__stat">
                    <strong>{graded.length}</strong>
                    <span>Graded</span>
                </div>
                <div className="sy-class-summary__stat">
                    <strong style={{ color: "#ef4444" }}>{failed.length}</strong>
                    <span>Failed</span>
                </div>
                <div className="sy-class-summary__stat">
                    <strong>{avg ?? "—"}</strong>
                    <span>Avg Rating</span>
                </div>
            </div>

            {/* Pass rate */}
            {graded.length > 0 && (
                <div className="sy-class-summary__progress">
                    <div className="sy-class-summary__progress-head">
                        <Text type="secondary" style={{ fontSize: 12 }}>Pass rate</Text>
                        <Text strong style={{ fontSize: 12 }}>{passPct}%</Text>
                    </div>
                    <Progress
                        percent={passPct}
                        showInfo={false}
                        size="small"
                        strokeColor={passPct >= 80 ? "#22c55e" : passPct >= 60 ? "#f59e0b" : "#ef4444"}
                    />
                </div>
            )}

            {/* Enrolled subjects */}
            <div className="sy-class-summary__details">
                <Text strong style={{ display: "block", marginBottom: 8, color: "var(--text-body)" }}>
                    <BookOutlined style={{ marginRight: 6 }} />Enrolled Subjects
                </Text>
                {rows.length === 0 ? (
                    <Text type="secondary">No enrollments in this view.</Text>
                ) : (
                    rows.map((e, i) => {
                        const isFail = e.remarks === "Failed";
                        return (
                            <div
                                key={i}
                                className="sy-student-subject"
                                style={isFail ? { borderColor: "rgba(239,68,68,0.4)" } : undefined}
                            >
                                <div style={{ minWidth: 0, flex: 1 }}>
                                    <div className="sy-student-subject__name">
                                        {e.subject_name || "—"}
                                        {e.subject_code && <Tag color="blue" style={{ marginLeft: 6 }}>{e.subject_code}</Tag>}
                                    </div>
                                    <div className="sy-student-subject__meta">
                                        <BankOutlined style={{ marginRight: 4 }} />
                                        {e.class_name || "—"}{e.faculty_name ? ` · ${e.faculty_name}` : ""}
                                    </div>
                                </div>
                                <Space size={4}>
                                    {gradeTag(e.final_grade)}
                                    {isFail ? (
                                        <Tag color="error" icon={<CloseCircleOutlined />}>Failed</Tag>
                                    ) : e.final_grade != null ? (
                                        <Tag color="success" icon={<CheckCircleOutlined />}>Passed</Tag>
                                    ) : (
                                        <Tag>Pending</Tag>
                                    )}
                                </Space>
                            </div>
                        );
                    })
                )}
            </div>
        </Drawer>
    );
};
