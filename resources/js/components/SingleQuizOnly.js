import React, { useState, useMemo, useEffect } from "react";
import {
    Layout,
    Row,
    Col,
    Card,
    Button,
    Space,
    message,
    Tag,
    Tooltip,
    List,
    Avatar,
    Badge,
    Statistic,
    Typography,
    Divider,
    Input,
    InputNumber,
    Select,
    Form,
    Modal,
    theme,
} from "antd";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";
import {
    PlusOutlined,
    DeleteOutlined,
    EditOutlined,
    EyeOutlined,
    SearchOutlined,
    FilterOutlined,
    SaveOutlined,
    RocketOutlined,
    QuestionCircleOutlined,
    ClockCircleOutlined,
    StarOutlined,
    DragOutlined,
    BankOutlined,
    AppstoreOutlined,
    ArrowLeftOutlined,
} from "@ant-design/icons";
import useFacultySubjects from "~/hooks/useFacultySubjects";
import { useQueryClient } from "react-query";
import { useQuestions, useQuiz } from "~/hooks";
import useQuestionStore from "~/states/questionState";
import { useParams } from "react-router-dom";
import useClassroomStore from "~/states/classroomState";

const { Title, Text } = Typography;
const { Header, Content, Sider } = Layout;
const { Option } = Select;
const { Search } = Input;

const getDifficultyColor = (difficulty) => {
    return difficulty === "easy"
        ? "#16a34a"
        : difficulty === "medium"
          ? "#d97706"
          : "#ed1c24";
};

// Question Block Component
const QuestionBlock = React.memo(
    ({ question, provided, snapshot, onRemove, index }) => {
        const { token } = theme.useToken();
        return (
            <div
                ref={provided.innerRef}
                {...provided.draggableProps}
                {...provided.dragHandleProps}
                style={{
                    ...provided.draggableProps.style,
                    marginBottom: "8px",
                }}
            >
                <Card
                    size="small"
                    style={{
                        border: `1px solid ${getDifficultyColor(
                            question.difficulty,
                        )}30`,
                        borderRadius: token.borderRadius,
                        background: snapshot.isDragging
                            ? token.colorPrimaryBg
                            : token.colorBgContainer,
                        boxShadow: snapshot.isDragging
                            ? token.boxShadow
                            : "none",
                        cursor: "grab",
                    }}
                    bodyStyle={{ padding: "12px" }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "12px",
                        }}
                    >
                        {/* Drag Handle */}
                        <div
                            style={{
                                padding: "6px",
                                background: token.colorFillTertiary,
                                borderRadius: token.borderRadiusSM,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: "grab",
                            }}
                        >
                            <DragOutlined
                                style={{
                                    color: token.colorTextTertiary,
                                    fontSize: "14px",
                                }}
                            />
                        </div>

                        {/* Question Content */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "flex-start",
                                    justifyContent: "space-between",
                                    marginBottom: "6px",
                                }}
                            >
                                <Text
                                    strong
                                    style={{
                                        fontSize: "13px",
                                        lineHeight: "1.4",
                                    }}
                                >
                                    {question.question}
                                </Text>
                                <Badge
                                    count={`Q${index + 1}`}
                                    style={{
                                        backgroundColor: token.colorPrimary,
                                        marginLeft: "8px",
                                        fontSize: "10px",
                                    }}
                                />
                            </div>

                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    flexWrap: "wrap",
                                }}
                            >
                                <Tag
                                    color={
                                        question.difficulty === "easy"
                                            ? "green"
                                            : question.difficulty === "medium"
                                              ? "orange"
                                              : "red"
                                    }
                                    style={{ margin: 0, fontSize: "10px" }}
                                >
                                    {question.difficulty}
                                </Tag>
                                <Tag
                                    color="gold"
                                    style={{ margin: 0, fontSize: "10px" }}
                                >
                                    {question.points || 1} pts
                                </Tag>
                            </div>
                        </div>

                        {/* Block Actions */}
                        <div style={{ display: "flex", gap: "4px" }}>
                            <Tooltip title="Remove Question">
                                <Button
                                    type="text"
                                    danger
                                    icon={<DeleteOutlined />}
                                    size="small"
                                    onClick={() => onRemove(question.id)}
                                />
                            </Tooltip>
                        </div>
                    </div>
                </Card>
            </div>
        );
    },
);

// Question Bank Panel
const QuestionBankPanel = ({
    questions,
    onAddToQuiz,
    subjectId,
    setSubjectId,
    onSearch,
}) => {
    const queryClient = useQueryClient();
    const { token } = theme.useToken();
    const {
        isLoading,
        data: subjects,
        refetch,
        isFetching,
    } = useFacultySubjects();

    const [searchText, setSearchText] = useState("");
    const [filterDifficulty, setFilterDifficulty] = useState("all");

    // The quiz builder only supports multiple-choice questions
    const multipleChoiceQuestions = useMemo(
        () =>
            Array.isArray(questions)
                ? questions.filter((q) => q.type === "multiple-choice")
                : [],
        [questions],
    );

    const filteredQuestions = useMemo(() => {
        let filtered = multipleChoiceQuestions.filter((question) =>
            question.question.toLowerCase().includes(searchText.toLowerCase()),
        );

        if (filterDifficulty !== "all") {
            filtered = filtered.filter(
                (question) => question.difficulty === filterDifficulty,
            );
        }

        return filtered;
    }, [multipleChoiceQuestions, searchText, filterDifficulty]);

    const questionStats = useMemo(
        () => ({
            total: multipleChoiceQuestions.length,
            easy: multipleChoiceQuestions.filter(
                (q) => q.difficulty === "easy",
            ).length,
            medium: multipleChoiceQuestions.filter(
                (q) => q.difficulty === "medium",
            ).length,
            hard: multipleChoiceQuestions.filter(
                (q) => q.difficulty === "hard",
            ).length,
        }),
        [multipleChoiceQuestions],
    );

    const handleSearch = () => {
        if (onSearch) {
            onSearch({
                searchText,
                filterDifficulty,
                subjectId,
            });
        }
    };

    return (
        <Card
            title={
                <Space>
                    <BankOutlined style={{ color: token.colorPrimary }} />
                    <span>Question Bank</span>
                    <Badge
                        count={multipleChoiceQuestions.length}
                        showZero
                        style={{ backgroundColor: token.colorPrimary }}
                    />
                    <Tag
                        color="blue"
                        style={{ margin: 0, fontSize: "10px" }}
                    >
                        Multiple Choice Only
                    </Tag>
                </Space>
            }
            style={{
                height: "100%",
                borderRadius: 0,
                border: "none",
                borderRight: `1px solid ${token.colorBorderSecondary}`,
            }}
            bodyStyle={{ padding: "0" }}
        >
            {/* Search and Filters */}
            <div
                style={{
                    padding: "16px",
                    borderBottom: `1px solid ${token.colorBorderSecondary}`,
                }}
            >
                <Search
                    placeholder="Search questions..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    style={{ marginBottom: "12px" }}
                    onSearch={handleSearch}
                />

                <Space
                    direction="vertical"
                    style={{ width: "100%" }}
                    size="small"
                >
                    <Select
                        value={subjectId}
                        onChange={setSubjectId}
                        style={{ width: "100%" }}
                        size="small"
                        placeholder="Select subject"
                        allowClear
                    >
                        {Array.isArray(subjects) &&
                            subjects.map((subject) => (
                                <Option key={subject.id} value={subject.id}>
                                    {subject.subject_name} (
                                    {subject.subject_code})
                                </Option>
                            ))}
                    </Select>

                    <Select
                        value={filterDifficulty}
                        onChange={setFilterDifficulty}
                        style={{ width: "100%" }}
                        size="small"
                        placeholder="Filter by difficulty"
                    >
                        <Option value="all">All Difficulties</Option>
                        <Option value="easy">Easy</Option>
                        <Option value="medium">Medium</Option>
                        <Option value="hard">Hard</Option>
                    </Select>

                    <Button
                        type="primary"
                        icon={<FilterOutlined />}
                        onClick={handleSearch}
                        block
                    >
                        Apply Filters
                    </Button>
                </Space>
            </div>

            {/* Quick Stats */}
            <div
                style={{
                    padding: "12px 16px",
                    background: token.colorBgLayout,
                    borderBottom: `1px solid ${token.colorBorderSecondary}`,
                }}
            >
                <Row gutter={[8, 8]} justify="space-between">
                    <Col>
                        <Text type="secondary" style={{ fontSize: "11px" }}>
                            Showing {filteredQuestions.length} of{" "}
                            {questionStats.total}
                        </Text>
                    </Col>
                    <Col>
                        <Space size={4}>
                            <Tag
                                color="green"
                                style={{ margin: 0, fontSize: "10px" }}
                            >
                                E: {questionStats.easy}
                            </Tag>
                            <Tag
                                color="orange"
                                style={{ margin: 0, fontSize: "10px" }}
                            >
                                M: {questionStats.medium}
                            </Tag>
                            <Tag
                                color="red"
                                style={{ margin: 0, fontSize: "10px" }}
                            >
                                H: {questionStats.hard}
                            </Tag>
                        </Space>
                    </Col>
                </Row>
            </div>

            {/* Questions List */}
            <div
                style={{
                    height: "calc(100vh - 370px)",
                    overflow: "auto",
                    background: token.colorBgContainer,
                }}
            >
                <List
                    dataSource={filteredQuestions}
                    renderItem={(question) => (
                        <List.Item
                            style={{
                                padding: "12px 16px",
                                borderBottom: `1px solid ${token.colorBorderSecondary}`,
                            }}
                            actions={[
                                <Button
                                    type="primary"
                                    size="small"
                                    icon={<PlusOutlined />}
                                    onClick={() => onAddToQuiz(question)}
                                >
                                    Add
                                </Button>,
                            ]}
                        >
                            <List.Item.Meta
                                avatar={
                                    <Avatar
                                        icon={<QuestionCircleOutlined />}
                                        size="small"
                                        style={{
                                            backgroundColor:
                                                token.colorPrimaryBg,
                                            color: token.colorPrimary,
                                        }}
                                    />
                                }
                                title={
                                    <Text strong style={{ fontSize: "13px" }}>
                                        {question.question}
                                    </Text>
                                }
                                description={
                                    <Space size={4}>
                                        <Tag
                                            color={
                                                question.difficulty === "easy"
                                                    ? "green"
                                                    : question.difficulty ===
                                                        "medium"
                                                      ? "orange"
                                                      : "red"
                                            }
                                            style={{
                                                margin: 0,
                                                fontSize: "10px",
                                            }}
                                        >
                                            {question.difficulty}
                                        </Tag>
                                        <Tag
                                            color="gold"
                                            style={{
                                                margin: 0,
                                                fontSize: "10px",
                                            }}
                                        >
                                            {question.points || 1} pts
                                        </Tag>
                                    </Space>
                                }
                            />
                        </List.Item>
                    )}
                    pagination={{
                        pageSize: 8,
                        size: "small",
                        style: { padding: "12px 16px" },
                    }}
                />
            </div>
        </Card>
    );
};

// Single Page Quiz Builder
const SingleQuizOnly = () => {
    const { token } = theme.useToken();
    const { storeQuizes } = useClassroomStore();
    const [selectedQuestions, setSelectedQuestions] = useState([]);
    const [availableQuestions, setAvailableQuestions] = useState([]);
    const { id: classId } = useParams();
    const { page, perPage } = useQuestionStore();
    const [subjectId, setSubjectId] = useState(null);
    const [form] = Form.useForm();
    const [previewVisible, setPreviewVisible] = useState(false);
    const [searchFilters, setSearchFilters] = useState({
        searchText: "",
        filterDifficulty: "all",
    });

    const { data: questionsData, refetch: refetchQuestions } = useQuestions(
        page,
        perPage,
        classId,
        "multiple-choice",
        subjectId,
    );

    const { data: subjects } = useFacultySubjects();
    const { mutate: createQuiz, isLoading: isCreatingQuiz } = useQuiz();

    useEffect(() => {
        if (Array.isArray(questionsData?.questions)) {
            setAvailableQuestions(questionsData.questions);
        }
    }, [questionsData]);

    // Internal handler functions
    const handleSearch = (filters = {}) => {
        const newFilters = { ...searchFilters, ...filters };
        setSearchFilters(newFilters);

        // Refetch questions with new filters
        refetchQuestions();

        message.info("Applying search filters...");
    };

    const handleAddToQuiz = (question) => {
        // Check if question already exists in selected questions
        if (selectedQuestions.find((q) => q.id === question.id)) {
            message.warning("This question is already in the quiz");
            return;
        }

        setSelectedQuestions((prev) => [...prev, question]);
        message.success("Question added to quiz");
    };

    const handleRemoveQuestion = (questionId) => {
        setSelectedQuestions((prev) => prev.filter((q) => q.id !== questionId));
        message.info("Question removed from quiz");
    };

    const handleReorderQuestions = (newQuestions) => {
        setSelectedQuestions(newQuestions);
    };

    // const handleSubmit = (values) => {
    //     if (selectedQuestions.length === 0) {
    //         message.warning("Please add at least one question to the quiz");
    //         return;
    //     }

    //     const quizData = {
    //         ...values,
    //         questions: selectedQuestions.map(q => q.id),
    //         total_points: selectedQuestions.reduce((sum, q) => sum + (q.points || 1), 0),
    //         total_questions: selectedQuestions.length,
    //     };

    //     createQuiz(quizData, {
    //         onSuccess: () => {
    //             message.success("Quiz created successfully!");
    //             form.resetFields();
    //             setSelectedQuestions([]);
    //         },
    //         onError: (error) => {
    //             message.error("Failed to create quiz: " + error.message);
    //         }
    //     });
    // };

    const handleSubmit = async (values) => {
        let currentQuiz = null;
        try {
            const quizData = {
                ...values,
                class_id: classId,
                time_limit: values.duration,
                questions: selectedQuestions,
                total_points: selectedQuestions.reduce(
                    (sum, q) => sum + q.points,
                    0,
                ),
            };

            await storeQuizes(quizData);
            message.success(
                currentQuiz
                    ? "Quiz updated successfully!"
                    : "Quiz created successfully!",
            );
            setTimeout(() => {
                window.location.reload();
            }, 2000);
        } catch (error) {
            message.error("Failed to save quiz");
        }
    };

    const onDragEnd = (result) => {
        const { source, destination } = result;

        // Dropped outside the list
        if (!destination) {
            return;
        }

        // No movement
        if (
            source.droppableId === destination.droppableId &&
            source.index === destination.index
        ) {
            return;
        }

        // Reorder questions within the quiz
        const newQuestions = Array.from(selectedQuestions);
        const [reorderedQuestion] = newQuestions.splice(source.index, 1);
        newQuestions.splice(destination.index, 0, reorderedQuestion);

        handleReorderQuestions(newQuestions);
    };

    const onFinish = (values) => {
        handleSubmit(values);
    };

    // Quiz stats
    const quizStats = useMemo(() => {
        const totalQuestions = selectedQuestions.length;
        const totalPoints = selectedQuestions.reduce(
            (sum, q) => sum + (q.points || 1),
            0,
        );
        const totalTime = form.getFieldValue("duration") || 0;

        return { totalQuestions, totalPoints, totalTime };
    }, [selectedQuestions, form]);

    return (
        <Layout
            style={{
                minHeight: "100vh",
                background: token.colorBgLayout,
                overflow: "hidden",
            }}
        >
            {/* Fixed Header */}
            <Header
                style={{
                    background: `linear-gradient(135deg, ${token.colorPrimary} 0%, #1f2266 100%)`,
                    boxShadow: token.boxShadow,
                    padding: "0 24px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    position: "fixed",
                    top: 0,
                    left: 0,
                    right: 0,
                    zIndex: 1000,
                    height: "64px",
                }}
            >
                <Space>
                    <Tooltip title="Back to Quizzes">
                        <Button
                            type="text"
                            icon={<ArrowLeftOutlined />}
                            style={{
                                color: "white",
                                border: "none",
                                background: "rgba(255, 255, 255, 0.1)",
                                borderRadius: "6px",
                                width: "32px",
                                height: "32px",
                            }}
                            onClick={() => window.history.back()} // Or use navigate("/quizzes")
                        />
                    </Tooltip>
                    <AppstoreOutlined
                        style={{ color: "white", fontSize: "20px" }}
                    />
                    <Title level={3} style={{ color: "white", margin: 0 }}>
                        Quiz Builder
                    </Title>
                </Space>

                <Space size={20}>
                    <Statistic
                        title={
                            <span
                                style={{
                                    color: "rgba(255, 255, 255, 0.75)",
                                    fontSize: "12px",
                                }}
                            >
                                Questions
                            </span>
                        }
                        value={quizStats.totalQuestions}
                        valueStyle={{ color: "white", fontSize: "14px" }}
                    />
                    <Statistic
                        title={
                            <span
                                style={{
                                    color: "rgba(255, 255, 255, 0.75)",
                                    fontSize: "12px",
                                }}
                            >
                                Points
                            </span>
                        }
                        value={quizStats.totalPoints}
                        valueStyle={{ color: "white", fontSize: "14px" }}
                    />
                    <Statistic
                        title={
                            <span
                                style={{
                                    color: "rgba(255, 255, 255, 0.75)",
                                    fontSize: "12px",
                                }}
                            >
                                Time
                            </span>
                        }
                        value={quizStats.totalTime}
                        suffix="min"
                        valueStyle={{ color: "white", fontSize: "14px" }}
                    />
                    <Button
                        icon={<RocketOutlined />}
                        onClick={() => form.submit()}
                        loading={isCreatingQuiz}
                        style={{
                            background: "white",
                            color: token.colorPrimary,
                            border: "none",
                            fontWeight: 600,
                        }}
                    >
                        Publish Quiz
                    </Button>
                </Space>
            </Header>

            {/* Main Content - Fullscreen */}
            <Layout
                style={{
                    marginTop: "64px",
                    height: "calc(100vh - 64px)",
                    overflow: "hidden",
                }}
            >
                {/* Left Side - Question Bank */}
                <Sider
                    width={500}
                    style={{
                        background: token.colorBgContainer,
                        borderRight: `1px solid ${token.colorBorderSecondary}`,
                        height: "100%",
                        overflow: "hidden",
                    }}
                >
                    <QuestionBankPanel
                        questions={availableQuestions}
                        onAddToQuiz={handleAddToQuiz}
                        subjectId={subjectId}
                        setSubjectId={setSubjectId}
                        onSearch={handleSearch}
                    />
                </Sider>

                {/* Right Side - Quiz Builder */}
                <Content
                    style={{
                        padding: "0",
                        background: token.colorBgLayout,
                        height: "100%",
                        // overflow: "hidden",
                    }}
                >
                    <Form
                        form={form}
                        layout="vertical"
                        onFinish={onFinish}
                        style={{
                            height: "100%",
                            display: "flex",
                            flexDirection: "column",
                        }}
                    >
                        <Card
                            style={{
                                flex: 1,
                                background: "white",
                                margin: 0,
                                borderRadius: 0,
                                display: "flex",
                                flexDirection: "column",
                            }}
                            bodyStyle={{
                                padding: "24px",
                                flex: 1,
                                display: "flex",
                                flexDirection: "column",
                                overflow: "hidden",
                            }}
                        >
                            {/* Quiz Configuration */}
                            <Row gutter={16} style={{ marginBottom: "24px" }}>
                                <Col span={8}>
                                    <Form.Item
                                        name="title"
                                        label="Exam Title"
                                        rules={[
                                            {
                                                required: true,
                                                message:
                                                    "Please enter exam title",
                                            },
                                        ]}
                                    >
                                        <Input
                                            placeholder="Enter exam title"
                                            size="large"
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={8}>
                                    <Form.Item
                                        name="duration"
                                        label="Duration (minutes)"
                                        rules={[
                                            {
                                                required: true,
                                                message:
                                                    "Please enter duration",
                                            },
                                        ]}
                                    >
                                        <InputNumber
                                            min={1}
                                            max={180}
                                            style={{ width: "100%" }}
                                            size="large"
                                            placeholder="60"
                                        />
                                    </Form.Item>
                                </Col>
                                <Col span={8}>
                                    <Form.Item
                                        name="subject_id"
                                        label="Subject"
                                        rules={[
                                            {
                                                required: true,
                                                message:
                                                    "Please select a subject",
                                            },
                                        ]}
                                    >
                                        <Select
                                            onChange={setSubjectId}
                                            showSearch
                                            placeholder="Select a subject"
                                            allowClear
                                            size="large"
                                        >
                                            {Array.isArray(subjects) &&
                                                subjects.map((subject) => (
                                                    <Option
                                                        key={subject.id}
                                                        value={subject.id}
                                                    >
                                                        {subject.subject_name} (
                                                        {subject.subject_code})
                                                    </Option>
                                                ))}
                                        </Select>
                                    </Form.Item>
                                </Col>
                            </Row>

                            <Divider orientation="left">Quiz Questions</Divider>

                            {/* Selected Questions with Drag & Drop */}
                            <Card
                                style={{
                                    flex: 1,
                                    display: "flex",
                                    flexDirection: "column",
                                    overflow: "hidden",
                                }}
                                title={
                                    <Space>
                                        <span>Selected Questions</span>
                                        <Badge
                                            count={selectedQuestions.length}
                                            showZero
                                            style={{
                                                backgroundColor:
                                                    token.colorSuccess,
                                            }}
                                        />
                                    </Space>
                                }
                                extra={
                                    <Space>
                                        <Button
                                            icon={<EyeOutlined />}
                                            onClick={() =>
                                                setPreviewVisible(true)
                                            }
                                        >
                                            Preview
                                        </Button>
                                    </Space>
                                }
                                bodyStyle={{
                                    padding: "16px",
                                    flex: 1,
                                    display: "flex",
                                    flexDirection: "column",
                                    overflow: "hidden",
                                }}
                            >
                                <DragDropContext onDragEnd={onDragEnd}>
                                    <Droppable droppableId="quiz-questions">
                                        {(provided, snapshot) => (
                                            <div
                                                ref={provided.innerRef}
                                                {...provided.droppableProps}
                                                style={{
                                                    flex: 1,
                                                    minHeight: "200px",
                                                    maxHeight:
                                                        "calc(100vh - 380px)", // Added maxHeight
                                                    background:
                                                        snapshot.isDraggingOver
                                                            ? token.colorPrimaryBg
                                                            : token.colorBgLayout,
                                                    border: `2px dashed ${
                                                        snapshot.isDraggingOver
                                                            ? token.colorPrimary
                                                            : token.colorBorder
                                                    }`,
                                                    borderRadius:
                                                        token.borderRadius,
                                                    transition:
                                                        "background 0.2s, border-color 0.2s",
                                                    padding: "16px",
                                                    overflow: "auto", // Changed to "auto"
                                                    display: "flex",
                                                    flexDirection: "column",
                                                }}
                                            >
                                                {selectedQuestions.length ===
                                                0 ? (
                                                    <div
                                                        style={{
                                                            textAlign: "center",
                                                            padding:
                                                                "40px 20px",
                                                            color: token.colorTextTertiary,
                                                            flex: 1,
                                                            display: "flex",
                                                            flexDirection:
                                                                "column",
                                                            justifyContent:
                                                                "center",
                                                            alignItems:
                                                                "center",
                                                        }}
                                                    >
                                                        <QuestionCircleOutlined
                                                            style={{
                                                                fontSize:
                                                                    "32px",
                                                                marginBottom:
                                                                    "12px",
                                                            }}
                                                        />
                                                        <div>
                                                            No questions added
                                                            yet
                                                        </div>
                                                        <Text type="secondary">
                                                            Add questions from
                                                            the question bank on
                                                            the left
                                                        </Text>
                                                    </div>
                                                ) : (
                                                    <>
                                                        {selectedQuestions.map(
                                                            (
                                                                question,
                                                                index,
                                                            ) => (
                                                                <Draggable
                                                                    key={
                                                                        question.id
                                                                    }
                                                                    draggableId={question.id.toString()}
                                                                    index={
                                                                        index
                                                                    }
                                                                >
                                                                    {(
                                                                        provided,
                                                                        snapshot,
                                                                    ) => (
                                                                        <QuestionBlock
                                                                            question={
                                                                                question
                                                                            }
                                                                            provided={
                                                                                provided
                                                                            }
                                                                            snapshot={
                                                                                snapshot
                                                                            }
                                                                            index={
                                                                                index
                                                                            }
                                                                            onRemove={
                                                                                handleRemoveQuestion
                                                                            }
                                                                        />
                                                                    )}
                                                                </Draggable>
                                                            ),
                                                        )}
                                                        {provided.placeholder}
                                                    </>
                                                )}
                                            </div>
                                        )}
                                    </Droppable>
                                </DragDropContext>

                                {/* Quiz Summary */}
                                {selectedQuestions.length > 0 && (
                                    <div
                                        style={{
                                            marginTop: "16px",
                                            padding: "16px",
                                            background: token.colorPrimaryBg,
                                            borderRadius: token.borderRadius,
                                            border: `1px solid ${token.colorPrimaryBorder}`,
                                            flexShrink: 0, // Added to prevent summary from shrinking
                                        }}
                                    >
                                        <Row gutter={16}>
                                            <Col span={8}>
                                                <Statistic
                                                    title="Total Questions"
                                                    value={
                                                        selectedQuestions.length
                                                    }
                                                    valueStyle={{
                                                        color: token.colorPrimary,
                                                    }}
                                                    prefix={
                                                        <QuestionCircleOutlined />
                                                    }
                                                />
                                            </Col>
                                            <Col span={8}>
                                                <Statistic
                                                    title="Total Points"
                                                    value={selectedQuestions.reduce(
                                                        (sum, q) =>
                                                            sum +
                                                            (q.points || 1),
                                                        0,
                                                    )}
                                                    valueStyle={{
                                                        color: token.colorPrimary,
                                                    }}
                                                    prefix={<StarOutlined />}
                                                />
                                            </Col>
                                            <Col span={8}>
                                                <Statistic
                                                    title="Estimated Time"
                                                    value={
                                                        form.getFieldValue(
                                                            "duration",
                                                        ) || 0
                                                    }
                                                    suffix="min"
                                                    valueStyle={{
                                                        color: token.colorPrimary,
                                                    }}
                                                    prefix={
                                                        <ClockCircleOutlined />
                                                    }
                                                />
                                            </Col>
                                        </Row>
                                    </div>
                                )}
                            </Card>
                        </Card>
                    </Form>
                </Content>
            </Layout>

            {/* Preview Modal */}
            <Modal
                title="Quiz Preview"
                open={previewVisible}
                onCancel={() => setPreviewVisible(false)}
                footer={[
                    <Button
                        key="close"
                        onClick={() => setPreviewVisible(false)}
                    >
                        Close
                    </Button>,
                ]}
                width={800}
                styles={{
                    body: {
                        maxHeight: "60vh",
                        overflow: "auto",
                    },
                }}
            >
                <div style={{ padding: "20px" }}>
                    <Title level={3}>
                        {form.getFieldValue("title") || "Untitled Quiz"}
                    </Title>
                    <Text type="secondary">
                        Duration: {form.getFieldValue("duration") || 0} minutes
                        | Questions: {selectedQuestions.length} | Points:{" "}
                        {selectedQuestions.reduce(
                            (sum, q) => sum + (q.points || 1),
                            0,
                        )}
                    </Text>

                    <Divider />

                    {selectedQuestions.map((question, index) => (
                        <Card
                            key={question.id}
                            size="small"
                            style={{ marginBottom: "16px" }}
                            title={`Question ${index + 1} (${
                                question.points || 1
                            } points)`}
                        >
                            <Text strong>{question.question}</Text>
                            <div style={{ marginTop: "8px" }}>
                                <Space>
                                    <Tag color="blue">Multiple Choice</Tag>
                                    <Tag
                                        color={
                                            question.difficulty === "easy"
                                                ? "green"
                                                : question.difficulty ===
                                                    "medium"
                                                  ? "orange"
                                                  : "red"
                                        }
                                    >
                                        {question.difficulty}
                                    </Tag>
                                </Space>
                            </div>
                        </Card>
                    ))}
                </div>
            </Modal>
        </Layout>
    );
};

export default SingleQuizOnly;
