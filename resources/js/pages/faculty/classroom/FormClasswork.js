import React, { useState, useEffect } from "react";
import {
    Alert,
    Button,
    DatePicker,
    Divider,
    Drawer,
    Form,
    Input,
    InputNumber,
    Select,
    Space,
    Switch,
    Tag,
    Typography,
    message,
} from "antd";
import {
    CheckCircleOutlined,
    ClockCircleOutlined,
    CloseOutlined,
    EyeInvisibleOutlined,
    EyeOutlined,
    FileTextOutlined,
    FileUnknownOutlined,
    PlusOutlined,
    SaveOutlined,
    SettingOutlined,
    WarningOutlined,
} from "@ant-design/icons";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { useParams } from "react-router-dom";
import { useQueryClient } from "react-query";

// Custom Hooks and Stores
import useClassroomStore from "~/states/classroomState";
import { CLASS_WORK_TYPES, QUARTERS } from "~/utils/constant";
import { useLoadingStore } from "~/states/loadingState";
import { useQuizClasswork } from "~/hooks";
import useClassRoomSettings from "~/hooks/useClassRoomSettings";
import "~/assets/scss/FormClasswork.scss";

dayjs.extend(customParseFormat);
dayjs.extend(utc);
dayjs.extend(timezone);

const { Text, Paragraph } = Typography;
const QUARTER_LABEL = QUARTERS.reduce((acc, q) => {
    acc[q.key] = q.value;
    return acc;
}, {});

const { Option } = Select;

const DUE_DATE_PRESETS = [
    { label: "Today 5 PM", get: () => dayjs().hour(17).minute(0).second(0) },
    { label: "Tomorrow", get: () => dayjs().add(1, "day").hour(17).minute(0).second(0) },
    { label: "In 1 week", get: () => dayjs().add(7, "day").hour(17).minute(0).second(0) },
];

/**
 * Create / edit classwork — one plain form, no wizard.
 *
 * Deliberately narrow: a title, instructions, an optional quiz, and when it is
 * due. There is no cover picker and no file/link resources — a quiz is the only
 * thing that can be attached.
 */
const FormClasswork = () => {
    const queryClient = useQueryClient();
    const { id } = useParams();
    const { data: classroom } = useClassRoomSettings(id);
    const { data: quizzes = [] } = useQuizClasswork(classroom?.subject_id);

    const {
        setField,
        formClassroom,
        quarter,
        formType,
        storeClasswork,
        editClasswork,
    } = useClassroomStore();

    const { showLoading, hideLoading } = useLoadingStore();

    const [form] = Form.useForm();
    const pointsValue = Form.useWatch("points", form);

    const [editorContent, setEditorContent] = useState("");
    const [selectedQuiz, setSelectedQuiz] = useState(null);
    const [selectValue, setSelectValue] = useState(null);
    const [publishImmediately, setPublishImmediately] = useState(true);
    const [dueDateTime, setDueDateTime] = useState(null);
    const [closeAfterDueDate, setCloseAfterDueDate] = useState(false);
    const [submit, setSubmit] = useState(false);

    const selectedType =
        CLASS_WORK_TYPES.find((item) => item.key === formType) ||
        CLASS_WORK_TYPES[0];

    const formatDueDateTime = (date) =>
        date
            ? date.tz("America/New_York").format("MMM D, YYYY [at] h:mm A") + " ET"
            : null;

    useEffect(() => {
        if (!dueDateTime && closeAfterDueDate) {
            setCloseAfterDueDate(false);
        }
    }, [dueDateTime, closeAfterDueDate]);

    useEffect(() => {
        if (!editClasswork) return;

        form.setFieldsValue({
            title: editClasswork.title,
            points: editClasswork.points_possible,
            due_date: editClasswork.due_date
                ? dayjs(editClasswork.due_date, "YYYY-MM-DD HH:mm")
                : "",
        });
        setDueDateTime(
            editClasswork.due_date
                ? dayjs(editClasswork.due_date, "YYYY-MM-DD HH:mm")
                : null,
        );
        setEditorContent(editClasswork.instructions);
        setCloseAfterDueDate(editClasswork?.close_after_due_date === 1);
        setPublishImmediately(editClasswork?.published === 1);

        if (editClasswork?.quiz_id) {
            setSelectValue(editClasswork.quiz_id);
            setSelectedQuiz(quizzes.find((q) => q.id === editClasswork.quiz_id));
        }
    }, [editClasswork, quizzes, form]);

    const resetForm = () => {
        form.resetFields();
        setEditorContent("");
        setDueDateTime(null);
        setPublishImmediately(true);
        setCloseAfterDueDate(false);
        setSelectedQuiz(null);
        setSelectValue(null);
    };

    const closeDrawer = () => {
        if (editClasswork) {
            resetForm();
        }
        setField("editClasswork", null);
        setTimeout(() => {
            setField("formClassroom", false);
        }, 200);
    };

    const handleQuizSelect = (quizId) => {
        setSelectedQuiz(quizzes.find((q) => q.id === quizId));
        setSelectValue(quizId);
    };

    const submitForm = async () => {
        showLoading("Processing data...");
        setSubmit(true);

        try {
            const values = await form.validateFields();

            const response = await storeClasswork({
                ...values,
                classworkId: editClasswork?.id || null,
                class_id: id,
                instructions: editorContent,
                selectValue,
                // No resources on this form — a quiz is the only attachment.
                attachments: [],
                nonFiles: [],
                links: [],
                due_date: dueDateTime
                    ? dueDateTime.format("YYYY-MM-DD HH:mm:ss")
                    : null,
                is_published: publishImmediately,
                close_after_due_date: closeAfterDueDate,
                type: formType,
                quarter: quarter || classroom?.quarter || "first",
            });

            if (response.error) {
                throw new Error(response.message);
            }

            if (response.status === 200) {
                queryClient.invalidateQueries("classroom-classwork-list", { refetchInactive: true });
                queryClient.invalidateQueries("classwork-gradesheet-data", { refetchInactive: true });
                message.success({
                    content: `${selectedType?.value || "Class Activity"} ${
                        editClasswork ? "updated" : "created"
                    } successfully!`,
                    icon: (
                        <CheckCircleOutlined className="classwork-status-icon classwork-status-icon--success" />
                    ),
                });
                setField("formClassroom", false);
                resetForm();
            }
        } catch (error) {
            message.error({
                content: error.message || "An error occurred",
                icon: (
                    <WarningOutlined className="classwork-status-icon classwork-status-icon--danger" />
                ),
            });
        } finally {
            setSubmit(false);
            hideLoading();
        }
    };

    const editorModules = {
        toolbar: [
            [{ header: [1, 2, 3, false] }],
            ["bold", "italic", "underline", "strike"],
            ["blockquote", "code-block"],
            [{ list: "ordered" }, { list: "bullet" }],
            [{ align: [] }],
            ["link", "image"],
            ["clean"],
        ],
    };

    const editorFormats = [
        "header",
        "bold",
        "italic",
        "underline",
        "strike",
        "blockquote",
        "code-block",
        "list",
        "bullet",
        "align",
        "link",
        "image",
    ];

    return (
        <Drawer
            className="drawer-classwork drawer-classwork--simple"
            title={
                <div className="classwork-drawer-head">
                    <div className="classwork-drawer-title">
                        <Space size={10} align="center">
                            <span className="classwork-drawer-title__badge">
                                <FileTextOutlined />
                            </span>
                            <span className="classwork-drawer-title__text">
                                {editClasswork ? "Edit" : "Create"}{" "}
                                {selectedType?.value || "Class Activity"}
                            </span>
                            <Tag className="classwork-drawer-title__tag">
                                {QUARTER_LABEL[quarter || classroom?.quarter] ||
                                    "1st Quarter"}
                            </Tag>
                        </Space>
                    </div>
                </div>
            }
            placement="right"
            width={560}
            onClose={closeDrawer}
            open={formClassroom}
            footer={
                <div className="classwork-footer classwork-footer--simple">
                    <Button onClick={closeDrawer} icon={<CloseOutlined />}>
                        Cancel
                    </Button>
                    <Button
                        type="primary"
                        loading={submit}
                        disabled={submit}
                        onClick={() => form.submit()}
                        icon={editClasswork ? <SaveOutlined /> : <PlusOutlined />}
                    >
                        {editClasswork
                            ? "Save changes"
                            : publishImmediately
                              ? "Assign to class"
                              : "Save draft"}
                    </Button>
                </div>
            }
        >
            <Form
                onFinish={submitForm}
                form={form}
                layout="vertical"
                className="classwork-form classwork-form--simple"
                onFinishFailed={() => {
                    message.error("Please check the form and fix errors.");
                }}
            >
                <Form.Item
                    name="title"
                    label="Title"
                    rules={[{ required: true, message: "Please add a title" }]}
                    className="classwork-form-item"
                >
                    <Input
                        placeholder={`e.g. ${selectedType?.value || "Activity"} 1 — Fractions`}
                        maxLength={150}
                        size="large"
                        allowClear
                    />
                </Form.Item>

                <Form.Item
                    label={
                        <Space>
                            <span>Instructions</span>
                            <Tag className="classwork-form-label__optional">
                                Optional
                            </Tag>
                        </Space>
                    }
                    className="classwork-form-item"
                >
                    <ReactQuill
                        theme="snow"
                        value={editorContent}
                        onChange={setEditorContent}
                        modules={editorModules}
                        formats={editorFormats}
                        placeholder="What should the learners do?"
                    />
                </Form.Item>

                <Divider className="classwork-divider" />

                <Form.Item
                    label={
                        <Space>
                            <FileUnknownOutlined />
                            <span>Attach a quiz</span>
                            <Tag className="classwork-form-label__optional">
                                Optional
                            </Tag>
                        </Space>
                    }
                    extra="Only a quiz can be attached to classwork."
                    className="classwork-form-item"
                >
                    <Select
                        showSearch
                        placeholder="Search or select a quiz…"
                        optionFilterProp="label"
                        onChange={handleQuizSelect}
                        value={selectValue}
                        filterOption={(input, option) =>
                            option?.label
                                ? option.label
                                      .toLowerCase()
                                      .includes(input.toLowerCase())
                                : false
                        }
                        size="large"
                        allowClear
                        onClear={() => {
                            setSelectedQuiz(null);
                            setSelectValue(null);
                        }}
                        notFoundContent="No quiz for this subject yet"
                    >
                        {quizzes.map((quiz) => (
                            <Option
                                key={quiz.id}
                                value={quiz.id}
                                label={quiz.title || `Quiz ${quiz.id}`}
                            >
                                <div className="quiz-option">
                                    <FileUnknownOutlined className="option-icon" />
                                    <span className="option-title">
                                        {quiz.title || `Quiz ${quiz.id}`}
                                    </span>
                                    <Tag className="option-tag">
                                        {quiz.questions?.length || 0} Q
                                    </Tag>
                                </div>
                            </Option>
                        ))}
                    </Select>
                </Form.Item>

                {selectedQuiz && (
                    <div className="quiz-select-card selected">
                        <div className="quiz-image-container">
                            <FileUnknownOutlined />
                        </div>
                        <div className="quiz-info">
                            <h4>{selectedQuiz.title}</h4>
                            <div className="quiz-meta">
                                <span className="meta-item">
                                    <FileTextOutlined />{" "}
                                    {selectedQuiz.questions?.length || 0} Questions
                                </span>
                                <span className="meta-item">
                                    <CheckCircleOutlined />{" "}
                                    {selectedQuiz.points || 0} Points
                                </span>
                                {selectedQuiz.duration && (
                                    <span className="meta-item">
                                        <ClockCircleOutlined />{" "}
                                        {selectedQuiz.duration}
                                    </span>
                                )}
                            </div>
                            {selectedQuiz.description && (
                                <Paragraph
                                    ellipsis={{ rows: 2 }}
                                    className="quiz-description"
                                >
                                    {selectedQuiz.description}
                                </Paragraph>
                            )}
                        </div>
                    </div>
                )}

                <Divider className="classwork-divider" />

                <Form.Item
                    name="points"
                    label={
                        <Space>
                            <CheckCircleOutlined />
                            <span>Points</span>
                        </Space>
                    }
                    className="classwork-form-item"
                >
                    <InputNumber
                        min={0}
                        max={1000}
                        style={{ width: "100%" }}
                        placeholder="Ungraded"
                        size="large"
                    />
                </Form.Item>

                <div className="classwork-preset-row">
                    {[10, 20, 50, 100].map((p) => (
                        <button
                            type="button"
                            key={p}
                            className={`classwork-preset-chip${
                                pointsValue === p ? " classwork-preset-chip--on" : ""
                            }`}
                            onClick={() => form.setFieldsValue({ points: p })}
                        >
                            {p} pts
                        </button>
                    ))}
                    <button
                        type="button"
                        className={`classwork-preset-chip${
                            !pointsValue ? " classwork-preset-chip--on" : ""
                        }`}
                        onClick={() => form.setFieldsValue({ points: null })}
                    >
                        Ungraded
                    </button>
                </div>

                <Form.Item
                    name="due_date"
                    label={
                        <Space>
                            <ClockCircleOutlined />
                            <span>Due Date &amp; Time</span>
                        </Space>
                    }
                    className="classwork-form-item"
                >
                    <DatePicker
                        showTime={{
                            format: "h:mm A",
                            minuteStep: 10,
                            defaultValue: dayjs("06:00", "HH:mm"),
                            use12Hours: true,
                        }}
                        format="MMM D, YYYY h:mm A"
                        style={{ width: "100%" }}
                        onChange={setDueDateTime}
                        disabledDate={(current) =>
                            current && current < dayjs().startOf("day")
                        }
                        placeholder="No due date"
                        allowClear
                        value={dueDateTime}
                        size="large"
                        suffixIcon={<ClockCircleOutlined />}
                    />
                    <div className="classwork-preset-row classwork-preset-row--due">
                        {DUE_DATE_PRESETS.map((preset) => (
                            <button
                                type="button"
                                key={preset.label}
                                className="classwork-preset-chip"
                                onClick={() => {
                                    const v = preset.get();
                                    setDueDateTime(v);
                                    form.setFieldsValue({ due_date: v });
                                }}
                            >
                                {preset.label}
                            </button>
                        ))}
                        {dueDateTime && (
                            <button
                                type="button"
                                className="classwork-preset-chip classwork-preset-chip--clear"
                                onClick={() => {
                                    setDueDateTime(null);
                                    form.setFieldsValue({ due_date: null });
                                }}
                            >
                                No due date
                            </button>
                        )}
                    </div>
                    {dueDateTime && (
                        <div className="due-date-tag">
                            <ClockCircleOutlined /> {formatDueDateTime(dueDateTime)}
                        </div>
                    )}
                </Form.Item>

                <Form.Item label="Close after due date" className="classwork-form-item">
                    <Space direction="vertical" style={{ width: "100%" }}>
                        <Switch
                            checked={closeAfterDueDate}
                            onChange={setCloseAfterDueDate}
                            checkedChildren="Yes"
                            unCheckedChildren="No"
                            disabled={!dueDateTime}
                        />
                        <Text type="secondary">
                            {closeAfterDueDate
                                ? "Submissions will be closed automatically"
                                : dueDateTime
                                  ? "Allow late submissions"
                                  : "Set due date to enable"}
                        </Text>
                    </Space>
                </Form.Item>

                <Form.Item
                    label={
                        <Space>
                            <SettingOutlined />
                            <span>Publish Settings</span>
                        </Space>
                    }
                    className="classwork-form-item"
                >
                    <Space direction="vertical" style={{ width: "100%" }}>
                        <Switch
                            checked={publishImmediately}
                            onChange={setPublishImmediately}
                            checkedChildren={
                                <Space>
                                    <EyeOutlined />
                                    Published
                                </Space>
                            }
                            unCheckedChildren={
                                <Space>
                                    <EyeInvisibleOutlined />
                                    Draft
                                </Space>
                            }
                        />
                        <Alert
                            message={
                                publishImmediately
                                    ? "Visible to students immediately after creation"
                                    : "Save as draft — students won't see this yet"
                            }
                            type={publishImmediately ? "success" : "info"}
                            showIcon
                        />
                    </Space>
                </Form.Item>
            </Form>
        </Drawer>
    );
};

export default FormClasswork;
