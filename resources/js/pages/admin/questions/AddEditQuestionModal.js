import React, { useState, useEffect } from "react";
import {
    Drawer,
    Form,
    Input,
    Select,
    Button,
    Row,
    Col,
    InputNumber,
    message,
    Card,
    Tag,
    Alert,
    Tooltip,
    Space,
} from "antd";
import useFacultySubjects from "~/hooks/useFacultySubjects";
import useClassroomStore from "~/states/classroomState";
import { useLoadingStore } from "~/states/loadingState";
import { useQueryClient } from "react-query";
import {
    DeleteOutlined,
    EditOutlined,
    PlusCircleOutlined,
    QuestionCircleOutlined,
    InfoCircleOutlined,
    FileTextOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    BulbOutlined,
    BookOutlined,
    PictureOutlined,
    ThunderboltOutlined,
    StarOutlined,
    PlusOutlined,
    RobotOutlined,
    ProfileOutlined,
} from "@ant-design/icons";
import "./AddEditQuestionModal.scss";

const { Option } = Select;
const { TextArea } = Input;

const cx = (...classes) => classes.filter(Boolean).join(" ");


const getOptionValue = (option, key) => {
    if (!option) return "";
    if (typeof option === "string") return option;
    if (typeof option === "object") {
        return option[key] || option.value || option.label || "";
    }

    return "";
};


const AddEditQuestionModal = ({
    visible,
    onCancel,
    onSaved,
    question,
    isEdit,
    id,
}) => {
    const [form] = Form.useForm();
    const { data: subjects } = useFacultySubjects();
    const { showLoading, hideLoading } = useLoadingStore();
    const [submit, setSubmit] = useState(false);
    const queryClient = useQueryClient();
    const { storeQuestion } = useClassroomStore();

    const [correctOption, setCorrectOption] = useState();
    const [questionType, setQuestionType] = useState("multiple-choice");

    // Rubric state (short-answer only)
    const [rubric, setRubric] = useState([]);

    useEffect(() => {
        if (question) {
            let formattedQuestion = { ...question };

            if (question.type === "multiple-choice") {
                formattedQuestion = {
                    ...formattedQuestion,
                    optionA: getOptionValue(question.options?.[0], "a"),
                    optionB: getOptionValue(question.options?.[1], "b"),
                    optionC: getOptionValue(question.options?.[2], "c"),
                    optionD: getOptionValue(question.options?.[3], "d"),
                    correctOption:
                        typeof question.correctAnswer === "string"
                            ? question.correctAnswer.toUpperCase()
                            : undefined,
                };

            }
            form.setFieldsValue(formattedQuestion);
            setCorrectOption(formattedQuestion.correctOption);
            setQuestionType(question.type || "multiple-choice");
            setRubric(Array.isArray(question.rubric) ? question.rubric : []);
        } else {
            form.resetFields();
            resetFileLists();
            setCorrectOption(undefined);
            setQuestionType("multiple-choice");
            setRubric([]);
        }
    }, [question, form]);

    const resetFileLists = () => {
        setRubric([]);
    };

    const handleCancel = () => {
        form.resetFields();
        resetFileLists();
        setQuestionType("multiple-choice");
        onCancel();
    };

    const onFinish = (values) => {
        showLoading("Processing data...");
        setSubmit(true);

        let processedValues = { ...values };

        // Ensure question type is included
        processedValues.type = questionType;

        if (values.type === "multiple-choice") {
            processedValues = {
                ...processedValues,
                options: [
                    values.optionA,
                    values.optionB,
                    values.optionC,
                    values.optionD,
                ].filter((opt) => opt && opt.trim() !== ""),
            };
        }

        handleSave(processedValues);
    };

    const handleSave = async (values) => {
        const formData = new FormData();

        // Append text fields including question type
        Object.keys(values).forEach((key) => {
            if (values[key] !== undefined && values[key] !== null) {
                // Convert to string if it's not a File object
                if (
                    typeof values[key] !== "object" ||
                    !(values[key] instanceof File)
                ) {
                    formData.append(key, String(values[key]));
                }
            }
        });

        // Append rubric for short-answer questions
        if (questionType === "short-answer") {
            formData.set("rubric", JSON.stringify(rubric));
        }

        if (isEdit && id) {
            formData.append("id", id);
        }

        try {
            const response = await storeQuestion(formData);

            if (response.error) throw new Error(response.message);

            if (response.status === 200) {
                queryClient.invalidateQueries("questions");
                message.success(
                    `Question ${isEdit ? "updated" : "created"} successfully!`,
                );
                if (onSaved) {
                    onSaved(response.data?.data);
                }
                handleCancel();
            }
        } catch (error) {
            message.error(error.message || "Failed to save question");
        } finally {
            hideLoading();
            setSubmit(false);
        }
    };

    const handleQuestionTypeChange = (type) => {
        setQuestionType(type);
        // Reset correct option when type changes
        setCorrectOption(undefined);
        form.setFieldValue("correctOption", undefined);
    };


    const addRubricRow = () => {
        setRubric((prev) => [
            ...prev,
            { id: `rb-${Date.now()}`, criterion: "New criterion", description: "", points: 0 },
        ]);
    };

    const updateRubricRow = (idx, patch) => {
        setRubric((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
    };

    const removeRubricRow = (idx) => {
        setRubric((prev) => prev.filter((_, i) => i !== idx));
    };

    // Validate file before accepting — used by both compact and full dropzone.
    const renderOptionCard = (letter, name) => {
        const isCorrect = correctOption === letter;

        return (
            <Card
                size="small"
                className={cx(
                    "question-option-card",
                    isCorrect && "question-option-card--correct",
                )}
            >
                <div className="question-option-card__header">
                    <Tag
                        color={isCorrect ? "success" : "default"}
                        className="question-option-card__tag"
                        icon={isCorrect ? <CheckCircleOutlined /> : null}
                    >
                        Option {letter}
                    </Tag>
                </div>

                <Form.Item
                    name={name}
                    className="question-option-card__field"
                    rules={[
                        {
                            required: questionType === "multiple-choice",
                            message: `Please enter option ${letter}`,
                        },
                    ]}
                >
                    <TextArea
                        placeholder={`Option ${letter}...`}
                        size="small"
                        rows={2}
                        showCount
                        maxLength={200}
                    />
                </Form.Item>
            </Card>
        );
    };

    const renderQuestionTypeSpecificFields = () => {
        switch (questionType) {
            case "multiple-choice":
                return (
                    <>
                        <Card
                            className="question-editor-card"
                            title={
                                <>
                                    <QuestionCircleOutlined /> Multiple Choice
                                    Options
                                </>
                            }
                        >
                            <Alert
                                message="Select the correct option"
                                description="The selected correct option will be highlighted in green"
                                type="warning"
                                showIcon
                                icon={<InfoCircleOutlined />}
                                className="question-editor-alert question-editor-alert--inside"
                            />

                            <Row gutter={[12, 12]}>
                                <Col xs={24} md={12}>
                                    {renderOptionCard("A", "optionA")}
                                </Col>
                                <Col xs={24} md={12}>
                                    {renderOptionCard("B", "optionB")}
                                </Col>
                            </Row>

                            <Row gutter={[12, 12]} className="question-option-row">
                                <Col xs={24} md={12}>
                                    {renderOptionCard("C", "optionC")}
                                </Col>
                                <Col xs={24} md={12}>
                                    {renderOptionCard("D", "optionD")}
                                </Col>
                            </Row>

                            <div className="question-correct-answer">
                                <Form.Item
                                    name="correctOption"
                                    label="Correct Answer"
                                    rules={[
                                        {
                                            required: true,
                                            message:
                                                "Please select the correct option",
                                        },
                                    ]}
                                >
                                    <Select
                                        placeholder="Select the correct option"
                                        className="question-editor-full-control"
                                        onChange={(value) => {
                                            setCorrectOption(value);
                                        }}
                                    >
                                        <Option value="A">
                                            <CheckCircleOutlined /> Option A
                                        </Option>
                                        <Option value="B">
                                            <CheckCircleOutlined /> Option B
                                        </Option>
                                        <Option value="C">
                                            <CheckCircleOutlined /> Option C
                                        </Option>
                                        <Option value="D">
                                            <CheckCircleOutlined /> Option D
                                        </Option>
                                    </Select>
                                </Form.Item>
                            </div>
                        </Card>
                    </>
                );

            case "true-false":
                return (
                    <Card
                        className="question-editor-card"
                        title={
                            <>
                                <CheckCircleOutlined /> True/False Options
                            </>
                        }
                    >
                        <Form.Item
                            name="correctOption"
                            label="Correct Answer"
                            rules={[
                                {
                                    required: true,
                                    message: "Please select the correct answer",
                                },
                            ]}
                        >
                            <Select
                                placeholder="Select the correct answer"
                                className="question-editor-full-control"
                            >
                                <Option value="true">
                                    <CheckCircleOutlined /> True
                                </Option>
                                <Option value="false">
                                    <CloseCircleOutlined /> False
                                </Option>
                            </Select>
                        </Form.Item>
                    </Card>
                );

            case "fill-blanks":
                return (
                    <Card
                        className="question-editor-card"
                        title={
                            <>
                                <EditOutlined /> Fill in the Blanks
                            </>
                        }
                    >
                        <Form.Item
                            name="correctAnswer"
                            label="Correct Answer"
                            rules={[
                                {
                                    required: true,
                                    message: "Please enter the correct answer",
                                },
                            ]}
                        >
                            <Input
                                placeholder="Enter the correct answer for the blank..."
                            />
                        </Form.Item>
                    </Card>
                );

            case "short-answer": {
                const rubricTotal = rubric.reduce((s, r) => s + Number(r.points || 0), 0);
                return (
                    <Card
                        className="question-editor-card"
                        title={<><FileTextOutlined /> Short Answer</>}
                    >
                        <Form.Item
                            name="correctAnswer"
                            label="Expected Answer"
                            rules={[
                                {
                                    required: true,
                                    message: "Please enter the expected answer",
                                },
                            ]}
                        >
                            <TextArea
                                rows={3}
                                placeholder="Enter the expected answer or key points..."
                                showCount
                                maxLength={500}
                            />
                        </Form.Item>

                        {/* Rubric */}
                        <div className="modal-rubric">
                            <div className="modal-rubric__header">
                                <span className="modal-rubric__title">
                                    <ProfileOutlined /> Scoring Rubric
                                    {rubric.length > 0 && (
                                        <Tag
                                            color={rubricTotal > 0 ? "blue" : "default"}
                                            className="modal-rubric__badge"
                                        >
                                            {rubric.length} criteria · {rubricTotal} pts
                                        </Tag>
                                    )}
                                </span>
                                <Space size={6}>
                                    <Button
                                        size="small"
                                        icon={<PlusOutlined />}
                                        onClick={addRubricRow}
                                    >
                                        Add
                                    </Button>
                                </Space>
                            </div>

                            {rubric.length === 0 ? (
                                <div className="modal-rubric__empty">
                                    <ProfileOutlined className="modal-rubric__empty-icon" />
                                    <div className="modal-rubric__empty-text">
                                        <strong>No rubric yet</strong>
                                        <span>Add the criteria you will score this answer against</span>
                                    </div>
                                </div>
                            ) : (
                                <div className="modal-rubric__rows">
                                    {rubric.map((row, idx) => (
                                        <div key={row.id || idx} className="modal-rubric__row">
                                            <Input
                                                size="small"
                                                value={row.criterion}
                                                placeholder="Criterion"
                                                onChange={(e) => updateRubricRow(idx, { criterion: e.target.value })}
                                                className="modal-rubric__crit"
                                            />
                                            <Input
                                                size="small"
                                                value={row.description}
                                                placeholder="What earns full credit?"
                                                onChange={(e) => updateRubricRow(idx, { description: e.target.value })}
                                                className="modal-rubric__desc"
                                            />
                                            <InputNumber
                                                size="small"
                                                value={row.points}
                                                min={0}
                                                max={100}
                                                onChange={(v) => updateRubricRow(idx, { points: v ?? 0 })}
                                                addonAfter="pts"
                                                className="modal-rubric__pts"
                                            />
                                            <Button
                                                size="small"
                                                type="text"
                                                danger
                                                icon={<DeleteOutlined />}
                                                onClick={() => removeRubricRow(idx)}
                                            />
                                        </div>
                                    ))}
                                    <div className="modal-rubric__foot">
                                        <Button
                                            size="small"
                                            icon={<PlusOutlined />}
                                            onClick={addRubricRow}
                                        >
                                            Add criterion
                                        </Button>
                                        <span className="modal-rubric__foot-spacer" />
                                        <Tag
                                            color={rubricTotal > 0 ? "blue" : "default"}
                                            className="modal-rubric__foot-total"
                                        >
                                            Total: {rubricTotal} pts
                                        </Tag>
                                    </div>
                                </div>
                            )}
                        </div>
                    </Card>
                );
            }

            default:
                return null;
        }
    };

    const getAlertMessage = () => {
        switch (questionType) {
            case "multiple-choice":
                return {
                    message: "Multiple Choice Question",
                    description:
                        "Create a question with four options (A, B, C, D) and select the correct answer.",
                    type: "info",
                    icon: <QuestionCircleOutlined />,
                };
            case "true-false":
                return {
                    message: "True/False Question",
                    description:
                        "Create a true/false question and select the correct answer.",
                    type: "info",
                    icon: <CheckCircleOutlined />,
                };
            case "fill-blanks":
                return {
                    message: "Fill in the Blanks Question",
                    description:
                        "Create a fill-in-the-blanks question and provide the correct answer.",
                    type: "info",
                    icon: <EditOutlined />,
                };
            case "short-answer":
                return {
                    message: "Short Answer Question",
                    description:
                        "Create a short answer question and provide the expected answer.",
                    type: "info",
                    icon: <FileTextOutlined />,
                };
            default:
                return {
                    message: "Question Information",
                    description:
                        "Create your question based on the selected type.",
                    type: "info",
                    icon: <InfoCircleOutlined />,
                };
        }
    };

    const alertInfo = getAlertMessage();

    return (
        <Drawer
            title={
                <div className="question-editor-drawer__title">
                    {isEdit ? <EditOutlined /> : <PlusCircleOutlined />}
                    <span>{isEdit ? "Edit Question" : "Add New Question"}</span>
                    {isEdit && <Tag color="blue">Editing</Tag>}
                </div>
            }
            open={visible}
            onClose={handleCancel}
            width={780}
            className="question-editor-drawer"
            destroyOnClose
            placement="right"
        >
            <Alert
                message={alertInfo.message}
                description={alertInfo.description}
                type={alertInfo.type}
                showIcon
                icon={alertInfo.icon}
                className="question-editor-alert"
            />

            <Form
                form={form}
                layout="vertical"
                onFinish={onFinish}
                initialValues={{
                    type: "multiple-choice",
                    difficulty: "medium",
                    points: 1,
                }}
                className="question-editor-form"
            >
                {/* Basic Information Section */}
                <Card
                    className="question-editor-card"
                    title={
                        <>
                            <BookOutlined /> Basic Information
                        </>
                    }
                >
                    <Row gutter={[16, 0]}>
                        <Col xs={24} md={12}>
                            <Form.Item
                                name="subject_id"
                                label="Subject"
                                rules={[
                                    {
                                        required: true,
                                        message: "Please select a subject",
                                    },
                                ]}
                            >
                                <Select
                                    showSearch
                                    placeholder="Select a subject"
                                    allowClear
                                    filterOption={(input, option) =>
                                        option?.label
                                            ?.toLowerCase()
                                            .indexOf(input.toLowerCase()) >= 0
                                    }
                                    options={
                                        Array.isArray(subjects)
                                            ? subjects.map((subject) => ({
                                                  value: subject.id,
                                                  label: `${subject.subject_name} (${subject.subject_code})`,
                                              }))
                                            : []
                                    }
                                    suffixIcon={<BookOutlined />}
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item
                                name="type"
                                label="Question Type"
                                rules={[
                                    {
                                        required: true,
                                        message: "Please select question type",
                                    },
                                ]}
                            >
                                <Select
                                    onChange={handleQuestionTypeChange}
                                    disabled
                                >
                                    <Option value="multiple-choice">
                                        <QuestionCircleOutlined /> Multiple
                                        Choice (ABCD)
                                    </Option>
                                </Select>
                            </Form.Item>
                        </Col>
                    </Row>

                    <Row gutter={[16, 0]}>
                        <Col xs={24} md={8}>
                            <Form.Item
                                name="points"
                                label="Points"
                                tooltip="Points awarded for correct answer"
                            >
                                <InputNumber
                                    min={1}
                                    max={10}
                                    className="question-editor-full-control"
                                    prefix={<BulbOutlined />}
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={8}>
                            <Form.Item
                                name="difficulty"
                                label="Difficulty Level"
                                rules={[
                                    {
                                        required: true,
                                        message:
                                            "Please select difficulty level",
                                    },
                                ]}
                            >
                                <Select>
                                    <Option value="easy">Easy</Option>
                                    <Option value="medium">Medium</Option>
                                    <Option value="hard">Hard</Option>
                                </Select>
                            </Form.Item>
                        </Col>
                    </Row>
                </Card>

                {/* Question Content Section */}
                <Card
                    className="question-editor-card"
                    title={<><QuestionCircleOutlined /> Question Content</>}
                >
                    <Form.Item
                        name="question"
                        label="Question Text"
                        rules={[
                            {
                                required: true,
                                message: "Please enter the question",
                            },
                        ]}
                    >
                        <TextArea
                            rows={3}
                            placeholder="Enter the question text..."
                            showCount
                        />
                    </Form.Item>
                </Card>

                {/* Question Type Specific Fields */}
                {renderQuestionTypeSpecificFields()}

                {/* Action Buttons */}
                <div className="question-editor-actions">
                    <Button
                        onClick={handleCancel}
                        disabled={submit}
                        icon={<CloseCircleOutlined />}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="primary"
                        htmlType="submit"
                        loading={submit}
                        disabled={submit}
                        className="question-editor-actions__primary"
                        icon={
                            isEdit ? <EditOutlined /> : <PlusCircleOutlined />
                        }
                    >
                        {isEdit ? "Update Question" : "Add Question"}
                    </Button>
                </div>
            </Form>

        </Drawer>
    );
};

export default AddEditQuestionModal;
