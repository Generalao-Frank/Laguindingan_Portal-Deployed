import React, { useMemo, useState } from "react";
import {
    Drawer,
    Segmented,
    List,
    Button,
    Modal,
    Input,
    Typography,
    Empty,
    Spin,
    message,
} from "antd";
import {
    CheckOutlined,
    CloseOutlined,
    PaperClipOutlined,
    CalendarOutlined,
    FileDoneOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useQueryClient } from "react-query";
import { UserAvatar } from "~/components";
import useAttendanceExcuses from "~/hooks/useAttendanceExcuses";
import axiosConfig from "~/utils/axiosConfig";
import { BASE_URL, PROFILE } from "~/utils/constant";
import "~/assets/scss/AttendanceExcuses.scss";

const { Text, Paragraph } = Typography;

const STATUS_HEX = {
    pending: "#f97316",
    approved: "#22c55e",
    rejected: "#ef4444",
};

const StatusChip = ({ status }) => {
    const key = (status || "pending").toLowerCase();
    return (
        <span
            className="type-chip attendance-excuses__status"
            style={{ "--chip-color": STATUS_HEX[key] || "#94a3b8" }}
        >
            <span className="type-chip__dot" />
            {key.charAt(0).toUpperCase() + key.slice(1)}
        </span>
    );
};

const AttendanceExcuses = ({ visible, onClose, classSlug }) => {
    const queryClient = useQueryClient();
    const [statusFilter, setStatusFilter] = useState("pending");
    const [reviewModal, setReviewModal] = useState({
        visible: false,
        excuse: null,
        action: null,
        remarks: "",
    });
    const [isReviewing, setIsReviewing] = useState(false);

    const { data, isLoading, isFetching } = useAttendanceExcuses(
        classSlug,
        statusFilter,
        { enabled: !!classSlug && visible },
    );

    const excuses = useMemo(
        () => (Array.isArray(data?.excuses) ? data.excuses : []),
        [data],
    );
    const pendingCount = data?.pending_count ?? 0;

    const openReview = (excuse, action) => {
        setReviewModal({ visible: true, excuse, action, remarks: "" });
    };

    const closeReview = () => {
        setReviewModal({
            visible: false,
            excuse: null,
            action: null,
            remarks: "",
        });
    };

    const handleReview = async () => {
        const { excuse, action, remarks } = reviewModal;
        if (!excuse || !action) return;
        setIsReviewing(true);
        try {
            const payload = { action };
            if (remarks.trim()) payload.remarks = remarks.trim();
            await axiosConfig.post(
                `faculties/attendance-excuses/${excuse.id}/review`,
                payload,
            );
            message.success(
                action === "approve"
                    ? "Excuse approved"
                    : "Excuse rejected",
            );
            queryClient.invalidateQueries(["attendance-excuses", classSlug]);
            closeReview();
        } catch (err) {
            message.error("Failed to review excuse. Please try again.");
        } finally {
            setIsReviewing(false);
        }
    };

    const studentName = (excuse) => {
        const student = excuse?.student || {};
        return (
            student?.user?.name ||
            `${student?.lname || ""}, ${student?.fname || ""}`.trim() ||
            "Unknown Student"
        );
    };

    return (
        <>
            <Drawer
                className="attendance-excuses"
                title={
                    <div className="attendance-excuses__title">
                        <FileDoneOutlined className="attendance-excuses__title-icon" />
                        <div>
                            <div className="attendance-excuses__title-text">
                                Attendance Excuses
                            </div>
                            <div className="attendance-excuses__title-sub">
                                {pendingCount} pending review
                            </div>
                        </div>
                    </div>
                }
                visible={visible}
                onClose={onClose}
                placement="right"
                width={620}
            >
                <div className="attendance-excuses__filter">
                    <Segmented
                        value={statusFilter}
                        onChange={setStatusFilter}
                        options={[
                            { label: "Pending", value: "pending" },
                            { label: "Approved", value: "approved" },
                            { label: "Rejected", value: "rejected" },
                            { label: "All", value: "all" },
                        ]}
                    />
                </div>

                {isLoading || isFetching ? (
                    <div className="attendance-excuses__loading">
                        <Spin />
                    </div>
                ) : excuses.length === 0 ? (
                    <div className="attendance-excuses__empty">
                        <Empty
                            description={
                                statusFilter === "pending"
                                    ? "No pending excuses — you're all caught up."
                                    : "No excuses found for this filter."
                            }
                        />
                    </div>
                ) : (
                    <List
                        itemLayout="vertical"
                        dataSource={excuses}
                        rowKey="id"
                        renderItem={(excuse) => {
                            const isPending =
                                (excuse.status || "").toLowerCase() ===
                                "pending";
                            return (
                                <List.Item className="attendance-excuses__item">
                                    <div className="attendance-excuses__item-head">
                                        <div className="attendance-excuses__student">
                                            <UserAvatar
                                                imageUrl={`${PROFILE}${excuse?.student?.user?.image || ""}`}
                                            />
                                            <div>
                                                <div className="attendance-excuses__student-name">
                                                    {studentName(excuse)}
                                                </div>
                                                <div className="attendance-excuses__date">
                                                    <CalendarOutlined />{" "}
                                                    {dayjs(
                                                        excuse.attendance_date,
                                                    ).isValid()
                                                        ? dayjs(
                                                              excuse.attendance_date,
                                                          ).format(
                                                              "MMMM D, YYYY",
                                                          )
                                                        : excuse.attendance_date}
                                                </div>
                                            </div>
                                        </div>
                                        <StatusChip status={excuse.status} />
                                    </div>

                                    <Paragraph className="attendance-excuses__reason">
                                        {excuse.reason}
                                    </Paragraph>

                                    {excuse.attachment && (
                                        <a
                                            className="attendance-excuses__attachment"
                                            href={`${BASE_URL}storage/${excuse.attachment}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            <PaperClipOutlined /> View
                                            attachment
                                        </a>
                                    )}

                                    {!isPending && (
                                        <div className="attendance-excuses__review-meta">
                                            {excuse.remarks && (
                                                <Text type="secondary">
                                                    Remarks: {excuse.remarks}
                                                </Text>
                                            )}
                                            <Text type="secondary">
                                                Reviewed
                                                {excuse.reviewer?.name
                                                    ? ` by ${excuse.reviewer.name}`
                                                    : ""}
                                                {excuse.reviewed_at
                                                    ? ` on ${dayjs(excuse.reviewed_at).format("MMM D, YYYY h:mm A")}`
                                                    : ""}
                                            </Text>
                                        </div>
                                    )}

                                    {isPending && (
                                        <div className="attendance-excuses__actions">
                                            <Button
                                                type="primary"
                                                icon={<CheckOutlined />}
                                                onClick={() =>
                                                    openReview(
                                                        excuse,
                                                        "approve",
                                                    )
                                                }
                                            >
                                                Approve
                                            </Button>
                                            <Button
                                                danger
                                                icon={<CloseOutlined />}
                                                onClick={() =>
                                                    openReview(
                                                        excuse,
                                                        "reject",
                                                    )
                                                }
                                            >
                                                Reject
                                            </Button>
                                        </div>
                                    )}
                                </List.Item>
                            );
                        }}
                    />
                )}
            </Drawer>

            <Modal
                title={
                    reviewModal.action === "approve"
                        ? "Approve Excuse"
                        : "Reject Excuse"
                }
                visible={reviewModal.visible}
                onCancel={closeReview}
                onOk={handleReview}
                okText={
                    reviewModal.action === "approve" ? "Approve" : "Reject"
                }
                okButtonProps={{
                    danger: reviewModal.action === "reject",
                    loading: isReviewing,
                }}
                centered
            >
                <Paragraph>
                    {reviewModal.action === "approve"
                        ? "Approve this excuse and mark the absence as excused?"
                        : "Reject this excuse? The absence will remain unexcused."}
                </Paragraph>
                <Input.TextArea
                    value={reviewModal.remarks}
                    onChange={(e) =>
                        setReviewModal((prev) => ({
                            ...prev,
                            remarks: e.target.value,
                        }))
                    }
                    placeholder="Optional remarks for the student..."
                    rows={3}
                    maxLength={500}
                    showCount
                />
            </Modal>
        </>
    );
};

export default React.memo(AttendanceExcuses);
