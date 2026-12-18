import React, { useState } from "react";
import { Avatar, Modal, theme, message } from "antd";
import { CheckOutlined, UserOutlined } from "@ant-design/icons";
import useRequestTake from "~/hooks/useRequestTake";
import useClassroomStore from "~/states/classroomState";
import { useLoadingStore } from "~/states/loadingState";
import "~/assets/scss/ExamRequestPanel.scss";

const RequestExam = ({ classwork_id }) => {
    const { token } = theme.useToken();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const { showLoading, hideLoading } = useLoadingStore();
    const {
        data: studentRequests = [],
        isLoading: isLoadingRequest,
        refetch: refetchRequest,
    } = useRequestTake(classwork_id);

    const { approveRequest } = useClassroomStore();

    React.useEffect(() => {
        const root = document.documentElement;
        root.style.setProperty('--exam-request-primary', token.colorPrimary);
        root.style.setProperty('--exam-request-primary-dark', token.colorPrimaryBorder);
        root.style.setProperty('--exam-request-primary-light', token.colorPrimaryBgHover);
        root.style.setProperty('--exam-request-text', token.colorText);
        root.style.setProperty('--exam-request-text-secondary', token.colorTextSecondary);
        root.style.setProperty('--exam-request-bg', token.colorBgElevated);
        root.style.setProperty('--exam-request-bg-layout', token.colorBgLayout);
        root.style.setProperty('--exam-request-bg-primary', token.colorPrimaryBg);
        root.style.setProperty('--exam-request-border', token.colorBorder);
        root.style.setProperty('--exam-request-border-secondary', token.colorBorderSecondary);
        root.style.setProperty('--exam-request-scrollbar', token.colorBorder);
        root.style.setProperty('--exam-request-scrollbar-hover', token.colorBorderSecondary);
    }, [token]);

    const pendingRequests = studentRequests.filter(r => r.status === "pending");

    const handleApprove = async (id) => {
        showLoading("Approving...");
        const response = await approveRequest({
            students: [id],
            classwork_id,
        });
        if (response?.status === 200) {
            await refetchRequest();
            message.success("Approved");
        }
        hideLoading();
    };

    const handleApproveAll = async () => {
        if (pendingRequests.length === 0) return;
        showLoading("Approving all...");
        const response = await approveRequest({
            students: pendingRequests.map(r => r.student_id),
            classwork_id,
        });
        if (response?.status === 200) {
            await refetchRequest();
            message.success(`${pendingRequests.length} requests approved`);
            setIsModalOpen(false);
        }
        hideLoading();
    };

    const handleModalOpen = (open) => {
        setIsModalOpen(open);
        if (open) {
            document.body.classList.add("exam-modal-open");
        } else {
            document.body.classList.remove("exam-modal-open");
        }
    };

    if (isLoadingRequest || pendingRequests.length === 0) {
        return null;
    }

    const firstRequest = pendingRequests[0];

    return (
        <>
            <div
                className="exam-request-panel"
                style={{
                    width: 360,
                    backgroundColor: token.colorBgElevated,
                    borderRadius: 16,
                    boxShadow: "0 12px 32px rgba(0, 0, 0, 0.15), 0 4px 8px rgba(0, 0, 0, 0.1)",
                    border: `1px solid ${token.colorBorder}`,
                    overflow: "hidden",
                }}
            >
                <div className="exam-request-header">
                    <div className="exam-request-header-left">
                        <div className="exam-request-indicator" />
                        <span>Exam Requests</span>
                    </div>
                    <span className="exam-request-badge">{pendingRequests.length}</span>
                </div>

                <div className="exam-request-content">
                    <div className="exam-request-list">
                        {pendingRequests.map((request) => (
                            <div key={request.student_id} className="exam-request-student-item">
                                <Avatar
                                    size={40}
                                    icon={<UserOutlined />}
                                    className="exam-request-avatar"
                                    style={{
                                        backgroundColor: token.colorPrimary,
                                        fontSize: 16,
                                        fontWeight: 700,
                                    }}
                                />
                                <div className="exam-request-student-info">
                                    <div className="exam-request-student-name">
                                        {request.student.fname} {request.student.lname}
                                    </div>
                                    <div className="exam-request-student-message">
                                        Requesting exam access
                                    </div>
                                </div>
                                <div className="exam-request-item-action">
                                    <button
                                        className="exam-request-btn-small"
                                        onClick={() => handleApprove(request.student_id)}
                                    >
                                        <CheckOutlined style={{ fontSize: 11 }} />
                                        Approve
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="exam-request-footer">
                    <button
                        className="exam-request-btn exam-request-btn-primary"
                        onClick={() => handleModalOpen(true)}
                    >
                        View All
                    </button>
                    {pendingRequests.length > 1 && (
                        <button
                            className="exam-request-btn exam-request-btn-secondary"
                            onClick={handleApproveAll}
                        >
                            Approve All
                        </button>
                    )}
                </div>
            </div>

            <Modal
                title={`Exam Requests (${pendingRequests.length})`}
                open={isModalOpen}
                onCancel={() => handleModalOpen(false)}
                footer={null}
                width={500}
                className="exam-request-modal"
            >
                <div className="exam-request-modal-content">
                    <div className="exam-request-list" style={{ gap: 12 }}>
                        {pendingRequests.map((request) => (
                            <div key={request.student_id} className="exam-request-student-item" style={{ padding: 14 }}>
                                <Avatar
                                    size={44}
                                    icon={<UserOutlined />}
                                    className="exam-request-avatar"
                                    style={{
                                        backgroundColor: token.colorPrimary,
                                        fontSize: 18,
                                        fontWeight: 700,
                                    }}
                                />
                                <div className="exam-request-student-info">
                                    <div className="exam-request-student-name" style={{ fontSize: 14, marginBottom: 4 }}>
                                        {request.student.fname} {request.student.lname}
                                    </div>
                                    <div className="exam-request-student-message" style={{ fontSize: 12 }}>
                                        <span style={{ color: token.colorPrimary, fontWeight: 500 }}>Requesting exam access</span>
                                    </div>
                                </div>
                                <div className="exam-request-item-action">
                                    <button
                                        className="exam-request-btn-small"
                                        onClick={() => handleApprove(request.student_id)}
                                    >
                                        <CheckOutlined style={{ fontSize: 12 }} />
                                        Approve
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {pendingRequests.length > 1 && (
                        <div style={{ marginTop: 20, display: "flex", gap: 10 }}>
                            <button
                                className="exam-request-btn exam-request-btn-primary"
                                onClick={handleApproveAll}
                                style={{ flex: 1 }}
                            >
                                <CheckOutlined style={{ fontSize: 14 }} />
                                Approve All
                            </button>
                        </div>
                    )}
                </div>
            </Modal>
        </>
    );
};

export default RequestExam;
