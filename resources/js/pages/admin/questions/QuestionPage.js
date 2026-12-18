import React, { useEffect, useMemo, useState } from "react";
import {
    Avatar,
    Badge,
    Button,
    Card,
    Empty,
    Image,
    Input,
    Modal,
    Select,
    Space,
    Table,
    Tooltip,
    Typography,
    message,
} from "antd";
import {
    AppstoreOutlined,
    BookOutlined,
    CheckCircleOutlined,
    CloseOutlined,
    DeleteOutlined,
    EditOutlined,
    EyeOutlined,
    PlusOutlined,
    ReloadOutlined,
    SearchOutlined,
} from "@ant-design/icons";
import AddEditQuestionModal from "./AddEditQuestionModal";
import {
    Breadcrumb,
    Layout,
    QuestionDetailsModal,
} from "~/components";
import { useQuestions, useSettings } from "~/hooks";
import useSubjects from "~/hooks/useSubjects";
import useQuestionStore from "~/states/questionState";
import "~/assets/scss/QuestionBoard.scss";

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

const CHIP_HEX = {
    blue: "#3b82f6",
    geekblue: "#6366f1",
    green: "#22c55e",
    gold: "#f59e0b",
    orange: "#f97316",
    red: "#ef4444",
    purple: "#8b5cf6",
    cyan: "#06b6d4",
    processing: "#3b82f6",
    default: "#94a3b8",
};

const chipColor = (name) => CHIP_HEX[name] || CHIP_HEX.default;

const TypeChip = ({ color, onClose, children }) => (
    <span className="type-chip" style={{ "--chip-color": chipColor(color) }}>
        <span className="type-chip__dot" />
        <span>{children}</span>
        {onClose && (
            <button
                type="button"
                className="type-chip__close"
                onClick={onClose}
            >
                <CloseOutlined />
            </button>
        )}
    </span>
);

const QUESTION_TYPE_META = {
    "multiple-choice": {
        color: "blue",
        label: "Multiple Choice",
        shortLabel: "MCQ",
        icon: <AppstoreOutlined />,
    },
    "true-false": {
        color: "green",
        label: "True / False",
        shortLabel: "T/F",
        icon: <CheckCircleOutlined />,
    },
    "fill-blanks": {
        color: "gold",
        label: "Fill in the Blanks",
        shortLabel: "Fill",
        icon: <EditOutlined />,
    },
    "short-answer": {
        color: "purple",
        label: "Short Answer",
        shortLabel: "Short",
        icon: <BookOutlined />,
    },
};

const DIFFICULTY_META = {
    easy: { color: "green", label: "Easy" },
    medium: { color: "orange", label: "Medium" },
    hard: { color: "red", label: "Hard" },
};


const QuestionPage = () => {
    const { page, perPage, setPage } = useQuestionStore();
    const [searchTerm, setSearchTerm] = useState("");
    const [filteredQuestions, setFilteredQuestions] = useState([]);
    const [isAddModalVisible, setIsAddModalVisible] = useState(false);
    const [isViewModalVisible, setIsViewModalVisible] = useState(false);
    const [isEditModalVisible, setIsEditModalVisible] = useState(false);
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [id, setId] = useState(null);

    // SY / Quarter / Subject filters — default to current settings
    const { data: settings } = useSettings();
    const { data: subjectsData } = useSubjects();
    const subjects = useMemo(
        () => (Array.isArray(subjectsData) ? subjectsData : []),
        [subjectsData],
    );
    const [syId, setSyId] = useState(null);
    const [quarter, setQuarter] = useState(null);
    const [subjectId, setSubjectId] = useState(null);

    // Apply defaults once settings load
    useEffect(() => {
        if (settings && syId === null) setSyId(settings.sy_id ?? null);
        if (settings && quarter === null) setQuarter(settings.quarter ?? null);
    }, [settings]);

    const { isLoading, data, isFetching, refetch } = useQuestions(
        page, perPage, null, null, subjectId, syId, quarter,
    );

    const questionList = useMemo(() => {
        if (!isLoading && Array.isArray(data?.questions)) {
            return data.questions.map((item, index) => {
                let parsedOptions = [];

                try {
                    if (typeof item?.options === "string") {
                        const firstParse = JSON.parse(item.options);
                        if (typeof firstParse === "string") {
                            parsedOptions = firstParse
                                .split(",")
                                .map((opt) => opt.trim());
                        } else if (Array.isArray(firstParse)) {
                            parsedOptions = firstParse;
                        }
                    } else {
                        parsedOptions = item?.options || [];
                    }
                } catch (error) {
                    if (
                        typeof item?.options === "string" &&
                        item.options.includes(",")
                    ) {
                        parsedOptions = item.options
                            .split(",")
                            .map((opt) => opt.trim());
                    } else {
                        parsedOptions = item?.options ? [item.options] : [];
                    }
                }

                return {
                    key: item?.id ?? index,
                    id: item?.id || "",
                    question: item?.question || "",
                    difficulty: item?.difficulty || "",
                    options: parsedOptions,
                    correctAnswer: item?.correct_answer || "",
                    explanation: item?.explanation || "",
                    type: item?.type || "",
                    topic: item?.topic_id || "",
                    subject: item?.subject || "",
                    subject_id: item?.subject_id || "",
                    question_image: item?.question_image || "",
                    created_at: item?.created_at || "",
                    updated_at: item?.updated_at || "",
                    points: item?.points || "",
                };
            });
        }

        return [];
    }, [data?.questions, isLoading]);

    /* Search is the only filter now — newest first, nothing else to tune. */
    useEffect(() => {
        const loweredSearch = searchTerm.trim().toLowerCase();

        const filtered = (loweredSearch
            ? questionList.filter(
                  (question) =>
                      question.question?.toLowerCase().includes(loweredSearch) ||
                      question.subject?.toLowerCase().includes(loweredSearch) ||
                      String(question.topic)?.toLowerCase().includes(loweredSearch) ||
                      question.explanation?.toLowerCase().includes(loweredSearch),
              )
            : [...questionList]
        ).sort((a, b) => (b.id || 0) - (a.id || 0));

        setFilteredQuestions(filtered);
    }, [questionList, searchTerm]);

    const filterStats = useMemo(
        () => ({
            totalQuestions: questionList.length,
            filteredCount: filteredQuestions.length,
        }),
        [questionList, filteredQuestions.length],
    );

    const handleAdd = () => {
        setCurrentQuestion(null);
        setId(null);
        setIsAddModalVisible(true);
    };

    const handleView = (question) => {

        setCurrentQuestion(question);
        setIsViewModalVisible(true);
    };

    const handleEdit = (question) => {
        setCurrentQuestion(question);
        setId(question.id);
        setIsEditModalVisible(true);
    };

    const handleDelete = (questionId) => {
        Modal.confirm({
            title: "Delete Question",
            content: "Are you sure you want to delete this question?",
            okText: "Yes, Delete",
            okType: "danger",
            cancelText: "Cancel",
            icon: <DeleteOutlined />,
            onOk: () => {
                message.success("Question deleted successfully");
            },
        });
    };

    const handleSave = () => {
        if (currentQuestion) {
            message.success("Question updated successfully");
        } else {
            message.success("Question added successfully");
        }

        setIsAddModalVisible(false);
        setIsEditModalVisible(false);
    };

    const columns = [
        {
            title: "Question",
            dataIndex: "question",
            key: "question",
            ellipsis: true,
            render: (text, record) => (
                <div className="question-table__prompt">
                    <Avatar
                        shape="square"
                        size={46}
                        className="question-table__prompt-icon"
                        icon={
                            QUESTION_TYPE_META[record.type]?.icon || (
                                <BookOutlined />
                            )
                        }
                    />

                    <div className="question-table__prompt-copy">
                        <div className="question-table__prompt-title">
                            {text && text.length > 110
                                ? `${text.substring(0, 110)}…`
                                : text || "No question text"}
                        </div>

                        <div className="question-table__prompt-meta">
                            <TypeChip color="geekblue">
                                {record.subject || "Unassigned Subject"}
                            </TypeChip>

                            {record.question_image && (
                                <Image
                                    src={record.question_image}
                                    alt="Question"
                                    width={56}
                                    height={40}
                                    className="question-table__image"
                                    preview={{ mask: <EyeOutlined /> }}
                                />
                            )}
                        </div>

                        <Paragraph
                            ellipsis={{ rows: 2 }}
                            className="question-table__prompt-description"
                        >
                            {record.explanation ||
                                "No explanation provided yet."}
                        </Paragraph>
                    </div>
                </div>
            ),
        },
        {
            title: "Type",
            dataIndex: "type",
            key: "type",
            width: 160,
            render: (type) => {
                const meta = QUESTION_TYPE_META[type] || {
                    color: "default",
                    label: type || "Unknown",
                    shortLabel: "N/A",
                };

                return <TypeChip color={meta.color}>{meta.shortLabel}</TypeChip>;
            },
        },
        {
            title: "Difficulty",
            dataIndex: "difficulty",
            key: "difficulty",
            width: 130,
            render: (difficulty) => {
                const meta = DIFFICULTY_META[difficulty] || {
                    color: "default",
                    label: difficulty || "Unknown",
                };

                return <TypeChip color={meta.color}>{meta.label}</TypeChip>;
            },
        },
        {
            title: "Answer",
            dataIndex: "correctAnswer",
            key: "correctAnswer",
            width: 180,
            ellipsis: true,
            render: (answer) => (
                <Text className="question-table__answer">
                    {answer || "No answer set"}
                </Text>
            ),
        },
        {
            title: "Actions",
            key: "actions",
            width: 160,
            align: "center",
            render: (_, record) => (
                <Space size="small">
                    <Tooltip title="View Details">
                        <Button
                            size="small"
                            icon={<EyeOutlined />}
                            onClick={() => handleView(record)}
                        />
                    </Tooltip>
                    <Tooltip title="Edit Question">
                        <Button
                            size="small"
                            icon={<EditOutlined />}
                            onClick={() => handleEdit(record)}
                        />
                    </Tooltip>
                    <Tooltip title="Delete Question">
                        <Button
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => handleDelete(record.id)}
                        />
                    </Tooltip>
                </Space>
            ),
        },
    ];

    return (
        <Layout breadcrumb={Breadcrumb.Question()}>
            <div className="question-board global-page-background app-page-board">

                {/* ── Header ── */}
                <div className="app-page-header">
                    <div className="app-page-intro">
                        <Badge
                            count={`${filterStats.totalQuestions} items`}
                            className="app-page-badge"
                        />
                        <Title level={2}>Question Bank</Title>
                        <Text>
                            Organize, filter, and manage your assessment
                            library — all in one place.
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
                            onClick={handleAdd}
                        >
                            Add Question
                        </Button>
                    </div>
                </div>

                {/* ── Search ── */}
                <Card className="question-toolbar-card">
                    <Input
                        allowClear
                        size="large"
                        value={searchTerm}
                        prefix={<SearchOutlined />}
                        placeholder="Search questions, subject, topic…"
                        onChange={(e) => {
                            setSearchTerm(e.target.value);
                            setPage(0);
                        }}
                        className="question-toolbar__search"
                    />
                </Card>

                {/* ── Table ── */}
                <Card
                    className="question-list-card"
                    title="Question Library"
                    extra={
                        <Text className="question-list-card__count">
                            {filterStats.filteredCount} question
                            {filterStats.filteredCount === 1 ? "" : "s"}
                        </Text>
                    }
                >
                    <Table
                        loading={isLoading || isFetching}
                        columns={columns}
                        dataSource={filterStats.filteredCount > 0 ? filteredQuestions : []}
                        className="question-table"
                        rowKey="id"
                        scroll={{ x: 980 }}
                        pagination={{
                            pageSize: 10,
                            showSizeChanger: true,
                            pageSizeOptions: ["10", "20", "50"],
                            showTotal: (total, range) =>
                                `${range[0]}–${range[1]} of ${total} items`,
                        }}
                        locale={{
                            emptyText: (
                                <Empty description="No questions match the current filters" />
                            ),
                        }}
                    />
                </Card>

                <AddEditQuestionModal
                    visible={isAddModalVisible || isEditModalVisible}
                    onCancel={() => {
                        setIsAddModalVisible(false);
                        setIsEditModalVisible(false);
                    }}
                    onSave={handleSave}
                    question={currentQuestion}
                    isEdit={isEditModalVisible}
                    id={id}
                />

                <QuestionDetailsModal
                    open={isViewModalVisible}
                    onClose={() => setIsViewModalVisible(false)}
                    question={currentQuestion}
                />
            </div>
        </Layout>
    );
};

export default QuestionPage;
