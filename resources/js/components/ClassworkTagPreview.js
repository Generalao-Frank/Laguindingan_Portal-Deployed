import React from "react";
import { Modal, Button, Tag, Descriptions } from "antd";
import {
    BookOutlined,
    CalendarOutlined,
    TrophyOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useHistory } from "react-router-dom";

const TYPE_META = {
    "written-work": { label: "Written Work", color: "blue" },
    "performance-task": { label: "Performance Task", color: "purple" },
    "quarterly-assessment": { label: "Quarterly Assessment", color: "orange" },
};

/**
 * Quick "basic details" popup shown when a @classwork tag inside a message
 * is clicked. Reads everything from the tag payload persisted with the
 * message; "View all details" deep-links into the classroom's Classwork tab
 * (ClassworkTab auto-opens the item via its `?open=<slug>` support).
 */
const ClassworkTagPreview = ({ tag, onClose }) => {
    const history = useHistory();
    if (!tag) return null;

    const typeMeta = TYPE_META[tag.type] || { label: "Class Activity", color: "purple" };
    const canNavigate = !!(tag.class_id && tag.slug);

    const handleViewAll = () => {
        onClose?.();
        history.push(
            `/classroom-details/${tag.class_id}?tab=classwork&open=${tag.slug}`
        );
    };

    return (
        <Modal
            open={!!tag}
            onCancel={onClose}
            width={400}
            centered
            className="app-modal classwork-tag-preview-modal"
            title={
                <span>
                    <BookOutlined style={{ marginRight: 8 }} />
                    Classwork
                </span>
            }
            footer={[
                <Button key="close" onClick={onClose}>
                    Close
                </Button>,
                <Button
                    key="view"
                    type="primary"
                    disabled={!canNavigate}
                    onClick={handleViewAll}
                >
                    View all details
                </Button>,
            ]}
        >
            <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>
                    {tag.label}
                </div>
                <Tag color={typeMeta.color}>{typeMeta.label}</Tag>
                {tag.term && (
                    <Tag color="default" style={{ textTransform: "capitalize" }}>
                        {tag.term}
                    </Tag>
                )}
            </div>

            <Descriptions column={1} size="small" bordered>
                {tag.class_name && (
                    <Descriptions.Item label="Class">
                        {tag.class_name}
                    </Descriptions.Item>
                )}
                <Descriptions.Item
                    label={
                        <span>
                            <CalendarOutlined style={{ marginRight: 6 }} />
                            Due date
                        </span>
                    }
                >
                    {tag.due_date && dayjs(tag.due_date).isValid()
                        ? dayjs(tag.due_date).format("MMM D, YYYY · h:mm A")
                        : "No due date"}
                </Descriptions.Item>
                <Descriptions.Item
                    label={
                        <span>
                            <TrophyOutlined style={{ marginRight: 6 }} />
                            Points
                        </span>
                    }
                >
                    {tag.points != null ? `${tag.points} pts` : "—"}
                </Descriptions.Item>
            </Descriptions>
        </Modal>
    );
};

export default ClassworkTagPreview;
