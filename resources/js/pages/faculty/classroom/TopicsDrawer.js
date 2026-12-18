import React, { useMemo, useState } from "react";
import {
    Spin,
    Button,
    Card,
    Dropdown,
    Drawer,
    Empty,
    Form,
    Input,
    Menu,
    Modal,
    Space,
    Switch,
    Tooltip,
    Typography,
    message,
} from "antd";
import {
    BookOutlined,
    CalendarOutlined,
    DeleteOutlined,
    EditOutlined,
    EyeInvisibleOutlined,
    EyeOutlined,
    FileDoneOutlined,
    InboxOutlined,
    MoreOutlined,
    PlusOutlined,
    ReloadOutlined,
    SearchOutlined,
    TagsOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { useParams } from "react-router-dom";
import { useQueryClient } from "react-query";

import useTopics from "~/hooks/useTopics";
import useClassroomStore from "~/states/classroomState";
import { useLoadingStore } from "~/states/loadingState";
import "~/assets/scss/TopicsBoard.scss";

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

const TOPIC_CHIP_HEX = {
    green: "#22c55e",
    gold: "#f59e0b",
    blue: "#3b82f6",
    red: "#ef4444",
    default: "#94a3b8",
};

// Custom global theme tag — `.type-chip` is defined in `_app_portal.scss`.
const TypeChip = ({ color = "default", icon, children }) => (
    <span
        className="type-chip"
        style={{ "--chip-color": TOPIC_CHIP_HEX[color] ?? color }}
    >
        {icon ? icon : <span className="type-chip__dot" />}
        {children}
    </span>
);

const TopicsDrawer = ({ open, onClose }) => {
    const { id } = useParams();
    const queryClient = useQueryClient();
    const { data: topics = [], isLoading, refetch } = useTopics(id);
    const { addTopicClasswork, updateTopic, deleteTopic } = useClassroomStore();
    const { showLoading, hideLoading } = useLoadingStore();

    const [editorOpen, setEditorOpen] = useState(false);
    const [editingTopic, setEditingTopic] = useState(null);
    const [search, setSearch] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [form] = Form.useForm();

    const filteredTopics = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return topics;
        return topics.filter(
            (topic) =>
                topic.name?.toLowerCase().includes(query) ||
                topic.description?.toLowerCase().includes(query),
        );
    }, [topics, search]);

    const totals = useMemo(() => {
        const published = topics.filter(
            (t) => Number(t.published) === 1,
        ).length;
        const linked = topics.reduce(
            (acc, t) => acc + (Number(t.classworks_count) || 0),
            0,
        );
        return {
            total: topics.length,
            published,
            drafts: topics.length - published,
            linked,
        };
    }, [topics]);

    const openCreate = () => {
        setEditingTopic(null);
        form.resetFields();
        form.setFieldsValue({ published: true });
        setEditorOpen(true);
    };

    const openEdit = (topic) => {
        setEditingTopic(topic);
        form.setFieldsValue({
            name: topic.name,
            description: topic.description,
            published: Number(topic.published) === 1,
        });
        setEditorOpen(true);
    };

    const closeEditor = () => {
        setEditorOpen(false);
        setEditingTopic(null);
        form.resetFields();
    };

    const invalidate = () => {
        queryClient.invalidateQueries(["classroom-topic-list", id]);
        queryClient.invalidateQueries("classroom-classwork-list", { refetchInactive: true });
    };

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            setSubmitting(true);
            showLoading(editingTopic ? "Updating topic..." : "Creating topic...");

            let response;
            if (editingTopic) {
                response = await updateTopic({
                    id: editingTopic.id,
                    name: values.name.trim(),
                    description: values.description?.trim() || "",
                    published: values.published ? 1 : 0,
                });
            } else {
                response = await addTopicClasswork({
                    class_id: id,
                    topic: values.name.trim(),
                });
                if (response?.status === 200 && values.description?.trim()) {
                    await updateTopic({
                        id: response.data.message.id,
                        name: values.name.trim(),
                        description: values.description.trim(),
                        published: values.published ? 1 : 0,
                    });
                }
            }

            if (response?.error) throw new Error(response.message);
            if (response?.status === 200 || response?.status === 201) {
                message.success(
                    editingTopic ? "Topic updated" : "Topic created",
                );
                invalidate();
                refetch();
                closeEditor();
            } else if (response?.data?.success === false) {
                throw new Error(response.data.message);
            }
        } catch (error) {
            if (error?.errorFields) return;
            message.error(error.message || "Could not save the topic");
        } finally {
            setSubmitting(false);
            hideLoading();
        }
    };

    const handleTogglePublish = async (topic) => {
        const next = Number(topic.published) === 1 ? 0 : 1;
        const response = await updateTopic({
            id: topic.id,
            name: topic.name,
            description: topic.description || "",
            published: next,
        });
        if (response?.error || response?.data?.success === false) {
            message.error(
                response?.message ||
                    response?.data?.message ||
                    "Could not change status",
            );
            return;
        }
        message.success(next ? "Topic published" : "Topic moved to drafts");
        invalidate();
        refetch();
    };

    const handleDelete = async (topic) => {
        showLoading("Removing topic...");
        const response = await deleteTopic(topic.id);
        hideLoading();
        if (response?.error || response?.data?.success === false) {
            message.error(
                response?.message ||
                    response?.data?.message ||
                    "Could not delete the topic",
            );
            return;
        }
        message.success("Topic removed");
        invalidate();
        refetch();
    };

    const confirmDelete = (topic) => {
        const count = Number(topic.classworks_count) || 0;
        Modal.confirm({
            title: "Delete this topic?",
            content:
                count > 0
                    ? `${count} classwork item(s) will be unlinked.`
                    : "This topic will be removed.",
            okText: "Delete",
            okButtonProps: { danger: true },
            cancelText: "Cancel",
            onOk: () => handleDelete(topic),
        });
    };

    const topicMenu = (topic) => (
        <Menu
            items={[
                {
                    key: "edit",
                    icon: <EditOutlined />,
                    label: "Edit topic",
                    onClick: () => openEdit(topic),
                },
                { type: "divider" },
                {
                    key: "delete",
                    danger: true,
                    icon: <DeleteOutlined />,
                    label: "Delete topic",
                    onClick: () => confirmDelete(topic),
                },
            ]}
        />
    );

    return (
        <Drawer
            className="topics-drawer"
            placement="right"
            width={520}
            open={open}
            onClose={onClose}
            title={
                <Space>
                    <TagsOutlined />
                    <span>Manage topics</span>
                </Space>
            }
            extra={
                <Space>
                    <Tooltip title="Refresh">
                        <Button
                            size="small"
                            icon={<ReloadOutlined />}
                            onClick={() => refetch()}
                        />
                    </Tooltip>
                    <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={openCreate}
                    >
                        New
                    </Button>
                </Space>
            }
        >
            <div className="topics-drawer__body topics-tab">
                <Paragraph type="secondary" className="topics-drawer__intro">
                    Organize your classwork into modules, units, or weekly
                    themes. Topics structure the class stream, make activities
                    easier to find, and — once published — guide students
                    through the course at a glance.
                </Paragraph>

                <div className="topics-drawer__stats">
                    <div className="topics-drawer__stat">
                        <span className="topics-drawer__stat-value">
                            {totals.total}
                        </span>
                        <span className="topics-drawer__stat-label">Total</span>
                    </div>
                    <div className="topics-drawer__stat">
                        <span className="topics-drawer__stat-value is-green">
                            {totals.published}
                        </span>
                        <span className="topics-drawer__stat-label">
                            Published
                        </span>
                    </div>
                    <div className="topics-drawer__stat">
                        <span className="topics-drawer__stat-value is-amber">
                            {totals.drafts}
                        </span>
                        <span className="topics-drawer__stat-label">Drafts</span>
                    </div>
                    <div className="topics-drawer__stat">
                        <span className="topics-drawer__stat-value is-blue">
                            {totals.linked}
                        </span>
                        <span className="topics-drawer__stat-label">
                            Linked
                        </span>
                    </div>
                </div>

                <Input
                    allowClear
                    size="large"
                    prefix={<SearchOutlined />}
                    placeholder="Search topics"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="topics-drawer__search"
                />

                {isLoading ? (
                    <div className="topics-drawer__loading">
                        <div className="page-spinner">
                            <Spin tip="Loading topics…" />
                        </div>
                    </div>
                ) : filteredTopics.length === 0 ? (
                    <div className="topics-drawer__empty">
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description={
                                search ? (
                                    <Text type="secondary">
                                        No topics match{" "}
                                        <strong>"{search}"</strong>
                                    </Text>
                                ) : (
                                    <Text type="secondary">
                                        No topics yet. Create your first one to
                                        group classwork into modules, units, or
                                        weekly themes — and keep your class
                                        stream organized from day one.
                                    </Text>
                                )
                            }
                        >
                            {!search && (
                                <Button
                                    type="primary"
                                    icon={<PlusOutlined />}
                                    onClick={openCreate}
                                >
                                    Create your first topic
                                </Button>
                            )}
                        </Empty>
                    </div>
                ) : (
                    <div className="topics-drawer__list">
                        {filteredTopics.map((topic) => {
                            const published = Number(topic.published) === 1;
                            const count = Number(topic.classworks_count) || 0;
                            const created = topic.created_at
                                ? dayjs(topic.created_at)
                                : null;
                            const isEmpty = count === 0;

                            return (
                                <article
                                    key={topic.id}
                                    className={`topics-drawer__card ${
                                        published
                                            ? "is-published"
                                            : "is-draft"
                                    } ${isEmpty ? "is-empty" : ""}`}
                                >
                                    <div
                                        className={`topics-drawer__card-accent ${
                                            published
                                                ? "is-published"
                                                : "is-draft"
                                        }`}
                                    />

                                    <div className="topics-drawer__card-head">
                                        <div
                                            className={`topics-drawer__avatar ${
                                                published
                                                    ? "is-published"
                                                    : "is-draft"
                                            }`}
                                        >
                                            <BookOutlined />
                                        </div>

                                        <div className="topics-drawer__card-titlewrap">
                                            <h4 className="topics-drawer__card-title">
                                                {topic.name}
                                            </h4>
                                            <div className="topics-drawer__card-status">
                                                {published ? (
                                                    <TypeChip
                                                        color="green"
                                                        icon={<EyeOutlined />}
                                                    >
                                                        Published
                                                    </TypeChip>
                                                ) : (
                                                    <TypeChip
                                                        color="gold"
                                                        icon={
                                                            <EyeInvisibleOutlined />
                                                        }
                                                    >
                                                        Draft
                                                    </TypeChip>
                                                )}
                                                <Tooltip
                                                    title={
                                                        published
                                                            ? "Move to drafts"
                                                            : "Publish topic"
                                                    }
                                                >
                                                    <Switch
                                                        size="small"
                                                        checked={published}
                                                        onChange={() =>
                                                            handleTogglePublish(
                                                                topic,
                                                            )
                                                        }
                                                    />
                                                </Tooltip>
                                            </div>
                                        </div>
                                    </div>

                                    {topic.description ? (
                                        <Paragraph
                                            ellipsis={{
                                                rows: 2,
                                                tooltip: topic.description,
                                            }}
                                            className="topics-drawer__card-desc"
                                        >
                                            {topic.description}
                                        </Paragraph>
                                    ) : (
                                        <Text
                                            type="secondary"
                                            italic
                                            className="topics-drawer__card-desc is-empty"
                                        >
                                            No description yet — add one so
                                            students know what this topic covers.
                                        </Text>
                                    )}

                                    <div className="topics-drawer__card-meta">
                                        <span
                                            className={`topics-drawer__meta-chip ${
                                                isEmpty ? "is-muted" : "is-blue"
                                            }`}
                                        >
                                            {isEmpty ? (
                                                <InboxOutlined />
                                            ) : (
                                                <FileDoneOutlined />
                                            )}
                                            {count}{" "}
                                            {count === 1 ? "item" : "items"}
                                        </span>
                                        {created && (
                                            <span className="topics-drawer__meta-chip">
                                                <CalendarOutlined />
                                                {created.format("MMM D, YYYY")}
                                            </span>
                                        )}
                                    </div>

                                    <div className="topics-drawer__card-actions">
                                        <Dropdown
                                            overlay={topicMenu(topic)}
                                            trigger={["click"]}
                                            placement="bottomRight"
                                        >
                                            <Button
                                                size="small"
                                                icon={<MoreOutlined />}
                                                className="topics-drawer__card-menu"
                                            />
                                        </Dropdown>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>

            <Drawer
                title={
                    <Space>
                        <BookOutlined />
                        <span>
                            {editingTopic ? "Edit topic" : "Create new topic"}
                        </span>
                    </Space>
                }
                placement="right"
                width={420}
                onClose={closeEditor}
                open={editorOpen}
                destroyOnClose
                footer={
                    <div style={{ textAlign: "right" }}>
                        <Space>
                            <Button onClick={closeEditor}>Cancel</Button>
                            <Button
                                type="primary"
                                loading={submitting}
                                icon={
                                    editingTopic ? (
                                        <EditOutlined />
                                    ) : (
                                        <PlusOutlined />
                                    )
                                }
                                onClick={handleSubmit}
                            >
                                {editingTopic
                                    ? "Save changes"
                                    : "Create topic"}
                            </Button>
                        </Space>
                    </div>
                }
            >
                <Form layout="vertical" form={form}>
                    <Form.Item
                        name="name"
                        label="Topic name"
                        rules={[
                            {
                                required: true,
                                message: "Please enter a topic name",
                            },
                            { max: 255 },
                        ]}
                    >
                        <Input
                            placeholder="e.g. Unit 1 — Algebra Basics"
                            size="large"
                            showCount
                            maxLength={120}
                        />
                    </Form.Item>

                    <Form.Item
                        name="description"
                        label="Description"
                        extra="Optional — what students will cover in this topic."
                    >
                        <TextArea
                            rows={5}
                            placeholder="Briefly describe the focus of this topic..."
                            maxLength={500}
                            showCount
                        />
                    </Form.Item>

                    <Form.Item
                        name="published"
                        label="Visibility"
                        valuePropName="checked"
                        extra="Drafts stay hidden from students until published."
                    >
                        <Switch
                            checkedChildren={
                                <Space size={4}>
                                    <EyeOutlined /> Published
                                </Space>
                            }
                            unCheckedChildren={
                                <Space size={4}>
                                    <EyeInvisibleOutlined /> Draft
                                </Space>
                            }
                        />
                    </Form.Item>
                </Form>
            </Drawer>
        </Drawer>
    );
};

export default TopicsDrawer;
