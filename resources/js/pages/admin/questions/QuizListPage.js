import React, { useMemo, useState } from "react";
import {
    Badge,
    Button,
    Col,
    Empty,
    Input,
    Modal,
    Row,
    Tooltip,
    Typography,
    message,
} from "antd";
import {
    ArrowRightOutlined,
    CalendarOutlined,
    CheckCircleFilled,
    ClockCircleOutlined,
    DeleteOutlined,
    EditOutlined,
    FileDoneOutlined,
    FileTextOutlined,
    PlusOutlined,
    QuestionCircleOutlined,
    ReloadOutlined,
    RocketOutlined,
    SearchOutlined,
    StarFilled,
    TrophyOutlined,
} from "@ant-design/icons";
import { useHistory } from "react-router-dom";
import { Breadcrumb, Layout } from "~/components";
import { useQuiz } from "~/hooks";
import useSubjects from "~/hooks/useSubjects";
import QuizPaperPreviewModal from "~/components/quiz/QuizPaperPreviewModal";
import "~/assets/scss/QuizListBoard.scss";

const { Title, Text, Paragraph } = Typography;

/* ─── cover image helpers ────────────────────────────────────────── */
const getDefaultQuizCover = (title = "Quiz") =>
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" role="img" aria-label="Quiz cover placeholder">
            <defs>
                <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#1e3a8a" />
                    <stop offset="100%" stop-color="#1d4ed8" />
                </linearGradient>
            </defs>
            <rect width="1280" height="720" fill="url(#bg)" />
            <circle cx="1080" cy="110" r="230" fill="rgba(255,255,255,0.08)" />
            <circle cx="140" cy="610" r="210" fill="rgba(255,255,255,0.06)" />
            <rect x="120" y="130" width="1040" height="460" rx="42" fill="rgba(255,255,255,0.10)" stroke="rgba(255,255,255,0.14)" />
            <text x="190" y="300" font-size="72" font-weight="800" fill="#ffffff" font-family="Arial, sans-serif">${String(title || "Quiz").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").slice(0, 28)}</text>
            <rect x="190" y="370" width="360" height="18" rx="9" fill="rgba(255,255,255,0.36)" />
            <rect x="190" y="430" width="250" height="18" rx="9" fill="rgba(255,255,255,0.24)" />
            <circle cx="900" cy="360" r="74" fill="rgba(255,255,255,0.16)" />
            <text x="900" y="389" text-anchor="middle" font-size="92" font-weight="800" fill="#ffffff" font-family="Arial, sans-serif">?</text>
        </svg>
    `);

const getQuizImage = (quiz) => {
    const image =
        quiz?.quiz_image ||
        quiz?.image ||
        quiz?.image_url ||
        quiz?.cover_image ||
        "";

    if (!image) return getDefaultQuizCover(quiz?.title);
    if (image.startsWith("http") || image.startsWith("data:")) return image;
    if (image.startsWith("/")) return image;
    if (image.startsWith("uploads/") || image.startsWith("storage/")) {
        return `/${image}`;
    }

    return `/uploads/quiz-list/covers/${image}`;
};

const getQuizStatus = (quiz) => {
    const published =
        quiz?.is_published === true ||
        quiz?.is_published === 1 ||
        quiz?.is_published === "1" ||
        Boolean(quiz?.published_at);

    return published
        ? { label: "Published", color: "success", tone: "published" }
        : { label: "Draft", color: "default", tone: "draft" };
};

const getDifficultyTone = (difficulty = "") => {
    const value = String(difficulty).toLowerCase();
    if (value.includes("easy") || value.includes("beginner")) return "easy";
    if (value.includes("hard") || value.includes("advanced")) return "hard";
    if (value.includes("medium") || value.includes("intermediate"))
        return "medium";
    return "neutral";
};

const formatDate = (value) => {
    if (!value) return null;
    try {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return null;
        return date.toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
        });
    } catch (e) {
        return null;
    }
};

const normalizePreviewQuestion = (item, index) => {
    const question = item?.question || item?.question_details || item;
    const pivot = item?.pivot || item;

    return {
        ...question,
        instanceId:
            item?.instanceId ||
            `quiz-preview-${question?.id || item?.question_id || index}`,
        id: question?.id || item?.question_id || index,
        question: question?.question || question?.text || "Untitled question",
        text: question?.text || question?.question || "Untitled question",
        type: question?.type || item?.type,
        options: question?.options || item?.options,
        question_image:
            question?.question_image ||
            question?.image ||
            question?.image_url ||
            "",
        points: Number(pivot?.points || question?.points || 1),
    };
};

const getQuizPreviewSections = (quiz) => {
    const rawQuiz = quiz?.raw || quiz || {};
    const questions =
        rawQuiz.sections ||
        rawQuiz.question_list ||
        rawQuiz.questionList ||
        rawQuiz.quiz_questions ||
        rawQuiz.questions ||
        [];

    if (Array.isArray(rawQuiz.sections) && rawQuiz.sections.length > 0) {
        return rawQuiz.sections.map((section, sectionIndex) => ({
            id: section.id || section.section_id || `section-${sectionIndex}`,
            title:
                section.title ||
                section.section_title ||
                `Section ${sectionIndex + 1}`,
            instructions:
                section.instructions || section.section_instructions || "",
            questions: Array.isArray(section.questions)
                ? section.questions.map(normalizePreviewQuestion)
                : [],
        }));
    }

    if (Array.isArray(questions) && questions.length > 0) {
        const sectionMap = new Map();

        questions.forEach((item, index) => {
            const sectionId =
                item?.section_id ||
                item?.pivot?.section_id ||
                `section-${item?.section_order ?? 0}`;
            const sectionOrder = Number(
                item?.section_order || item?.pivot?.section_order || 0,
            );
            const sectionTitle =
                item?.section_title ||
                item?.pivot?.section_title ||
                "Questions";
            const sectionInstructions =
                item?.section_instructions ||
                item?.pivot?.section_instructions ||
                "";
            const mapKey = `${sectionOrder}-${sectionId}-${sectionTitle}`;

            if (!sectionMap.has(mapKey)) {
                sectionMap.set(mapKey, {
                    id: sectionId,
                    order: sectionOrder,
                    title: sectionTitle,
                    instructions: sectionInstructions,
                    questions: [],
                });
            }

            sectionMap
                .get(mapKey)
                .questions.push(normalizePreviewQuestion(item, index));
        });

        return Array.from(sectionMap.values()).sort(
            (a, b) => a.order - b.order,
        );
    }

    return [
        {
            id: `${quiz?.id || rawQuiz.id || "quiz"}-preview-section`,
            title: "Questions",
            instructions: rawQuiz.description || quiz?.description || "",
            questions: [],
        },
    ];
};

/* ─────────────────────────────────────────────────────────────────── */

const QuizListPage = () => {
    const history = useHistory();
    const CURRENT_YEAR = new Date().getFullYear();

    const [query, setQuery]               = useState("");
    const [subjectId, setSubjectId]       = useState(null);
    const [year, setYear]                 = useState(CURRENT_YEAR);
    const [previewQuiz, setPreviewQuiz]   = useState(null);

    // ── remote data ─────────────────────────────────────────────────
    const { data: subjectsData }          = useSubjects();

    const subjects = useMemo(
        () => (Array.isArray(subjectsData) ? subjectsData : []),
        [subjectsData],
    );

    const {
        data: quizzes = [],
        isLoading,
        isFetching,
        refetch,
    } = useQuiz(subjectId, year);

    // ── quiz list ────────────────────────────────────────────────────
    const quizList = useMemo(() => {
        if (!Array.isArray(quizzes)) return [];

        return quizzes.map((quiz, index) => {
            const questionCount =
                Array.isArray(quiz?.questions) && quiz.questions.length > 0
                    ? quiz.questions.length
                    : Number(quiz?.question_count) || 0;

            return {
                key: quiz?.id ?? index,
                id: quiz?.id ?? index,
                title: quiz?.title || "Untitled Quiz",
                time_limit: Number(quiz?.time_limit) || 0,
                total_points: Number(quiz?.total_points) || 0,
                question_count: questionCount,
                image: getQuizImage(quiz),
                status: getQuizStatus(quiz),
                category: quiz?.category || "General",
                difficulty: quiz?.difficulty || "Not set",
                published_at: quiz?.published_at || null,
                updated_at: quiz?.updated_at || quiz?.created_at || null,
                description:
                    quiz?.description ||
                    quiz?.instructions ||
                    "Assessment quiz ready for configuration.",
                raw: quiz,
            };
        });
    }, [quizzes]);

    const filteredQuizzes = useMemo(() => {
        const loweredQuery = query.trim().toLowerCase();

        return quizList.filter((quiz) => {
            const matchesQuery =
                !loweredQuery ||
                quiz.title.toLowerCase().includes(loweredQuery) ||
                quiz.description.toLowerCase().includes(loweredQuery) ||
                String(quiz.category).toLowerCase().includes(loweredQuery);

            return matchesQuery;
        });
    }, [query, quizList]);

    const stats = useMemo(() => {
        const totalQuizzes = quizList.length;
        const publishedQuizzes = quizList.filter(
            (quiz) => quiz.status.label === "Published",
        ).length;
        const totalQuestions = quizList.reduce(
            (sum, quiz) => sum + quiz.question_count,
            0,
        );
        const totalPoints = quizList.reduce(
            (sum, quiz) => sum + quiz.total_points,
            0,
        );
        const averageDuration =
            totalQuizzes > 0
                ? Math.round(
                      quizList.reduce(
                          (sum, quiz) => sum + quiz.time_limit,
                          0,
                      ) / totalQuizzes,
                  )
                : 0;

        return {
            totalQuizzes,
            publishedQuizzes,
            totalQuestions,
            totalPoints,
            averageDuration,
        };
    }, [quizList]);

    const handleEditQuiz = (quiz) => {
        message.info(
            `Edit flow for "${quiz.title}" is not connected from this page yet.`,
        );
    };

    const handlePreviewQuiz = (quiz) => setPreviewQuiz(quiz);

    const handleDeleteQuiz = (quiz) => {
        Modal.confirm({
            title: "Delete Quiz",
            content: `Are you sure you want to delete "${quiz.title}"?`,
            okText: "Yes, Delete",
            okType: "danger",
            cancelText: "Cancel",
            icon: <DeleteOutlined />,
            onOk: async () => {
                message.success("Quiz deleted successfully");
            },
        });
    };

    return (
        <Layout breadcrumb={Breadcrumb.Quiz()}>
            <div className="quiz-board global-page-background app-page-board">

                {/* ── Header ── */}
                <div className="app-page-header quiz-board__header">
                    <div className="app-page-intro">
                        <Badge
                            count={`${stats.totalQuizzes} quizzes`}
                            className="app-page-badge"
                        />
                        <Title level={2}>Quiz Library</Title>
                        <Text>
                            Create, review, and manage assessment quizzes from
                            a clean, organized workspace.
                        </Text>
                    </div>

                    <div className="quiz-board__tools">
                        <Input
                            allowClear
                            size="large"
                            value={query}
                            prefix={<SearchOutlined />}
                            placeholder="Search by title, description or category…"
                            onChange={(e) => setQuery(e.target.value)}
                            className="quiz-board__search"
                        />
                        <div className="quiz-board__actions">
                            <Button
                                icon={<ReloadOutlined />}
                                onClick={() => refetch()}
                                loading={isFetching}
                            >
                                Refresh
                            </Button>
                            <Button
                                type="primary"
                                icon={<RocketOutlined />}
                                onClick={() => history.push("/create-quiz")}
                            >
                                Create Quiz
                            </Button>
                        </div>
                    </div>
                </div>

                {/* ── Stats ── */}
                <div className="app-page-stats quiz-board__stats">
                    <div className="app-page-stat app-page-stat--blue">
                        <FileDoneOutlined />
                        <div>
                            <strong>{stats.totalQuizzes}</strong>
                            <span>Total Quizzes</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--violet">
                        <QuestionCircleOutlined />
                        <div>
                            <strong>{stats.totalQuestions}</strong>
                            <span>Questions</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--cyan">
                        <ClockCircleOutlined />
                        <div>
                            <strong>{stats.averageDuration} min</strong>
                            <span>Avg Duration</span>
                        </div>
                    </div>
                    <div className="app-page-stat app-page-stat--amber">
                        <TrophyOutlined />
                        <div>
                            <strong>{stats.totalPoints}</strong>
                            <span>Total Points</span>
                        </div>
                    </div>
                </div>

                <div className="quiz-board__filter-bar">
                    <Text className="quiz-board__filter-count">
                        {isFetching ? (
                            <span className="quiz-board__refresh-note">
                                Refreshing quizzes…
                            </span>
                        ) : (
                            <>
                                Showing <strong>{filteredQuizzes.length}</strong>{" "}
                                of {quizList.length}
                            </>
                        )}
                    </Text>
                </div>

                {/* ── Quiz Grid ── */}
                <div className="quiz-list-section">
                    {isLoading || isFetching ? (
                        <Row gutter={[20, 20]}>
                            {[1, 2, 3, 4, 5, 6].map((item) => (
                                <Col key={item} xs={24} md={12} lg={8}>
                                    <div className="quiz-card quiz-card--skeleton">
                                        <div className="quiz-card__cover">
                                            <div className="quiz-skeleton quiz-skeleton--image" />
                                            <div className="quiz-skeleton quiz-skeleton--status" />
                                        </div>
                                        <div className="quiz-card__body">
                                            <div className="quiz-skeleton quiz-skeleton--title" />
                                            <div className="quiz-skeleton quiz-skeleton--line" />
                                            <div className="quiz-skeleton quiz-skeleton--line quiz-skeleton--line-short" />
                                            <div className="quiz-card__metrics">
                                                <div className="quiz-skeleton quiz-skeleton--metric" />
                                                <div className="quiz-skeleton quiz-skeleton--metric" />
                                                <div className="quiz-skeleton quiz-skeleton--metric" />
                                            </div>
                                        </div>
                                    </div>
                                </Col>
                            ))}
                        </Row>
                    ) : filteredQuizzes.length === 0 ? (
                        <div className="quiz-board__empty">
                            <Empty
                                description={
                                    <span>
                                        No quizzes match your current filters.
                                        {year && (
                                            <> Try clearing the <strong>Year</strong> filter to see all quizzes.</>
                                        )}
                                    </span>
                                }
                            >
                                <Button
                                    type="primary"
                                    icon={<PlusOutlined />}
                                    onClick={() =>
                                        history.push("/create-quiz")
                                    }
                                >
                                    Create your first quiz
                                </Button>
                            </Empty>
                        </div>
                    ) : (
                        <div className="quiz-rows">
                            {filteredQuizzes.map((quiz) => {
                                const difficultyTone = getDifficultyTone(
                                    quiz.difficulty,
                                );
                                const updatedDate = formatDate(
                                    quiz.updated_at || quiz.published_at,
                                );

                                return (
                                    <div className="quiz-row" key={quiz.id}>
                                        <span className="quiz-row__icon">
                                            <FileTextOutlined />
                                        </span>

                                        <div className="quiz-row__main">
                                            <div className="quiz-row__titles">
                                                <Title
                                                    level={5}
                                                    className="quiz-row__title"
                                                >
                                                    {quiz.title}
                                                </Title>
                                                <span
                                                    className={`quiz-card__status quiz-card__status--${quiz.status.tone}`}
                                                >
                                                    {quiz.status.label}
                                                </span>
                                                <span
                                                    className={`quiz-card__difficulty quiz-card__difficulty--${difficultyTone}`}
                                                >
                                                    {quiz.difficulty}
                                                </span>
                                            </div>

                                            <Paragraph
                                                ellipsis={{ rows: 1 }}
                                                className="quiz-row__description"
                                            >
                                                {quiz.description}
                                            </Paragraph>

                                            <div className="quiz-row__meta">
                                                <span>
                                                    <QuestionCircleOutlined />
                                                    {quiz.question_count}{" "}
                                                    questions
                                                </span>
                                                <span>
                                                    <TrophyOutlined />
                                                    {quiz.total_points} points
                                                </span>
                                                <span>
                                                    <ClockCircleOutlined />
                                                    {quiz.time_limit > 0
                                                        ? `${quiz.time_limit}m`
                                                        : "No limit"}
                                                </span>
                                                {updatedDate && (
                                                    <span>
                                                        <CalendarOutlined />
                                                        {updatedDate}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="quiz-row__actions">
                                            <Tooltip title="Edit Quiz">
                                                <Button
                                                    icon={<EditOutlined />}
                                                    onClick={() =>
                                                        handleEditQuiz(quiz)
                                                    }
                                                />
                                            </Tooltip>
                                            <Tooltip title="Delete Quiz">
                                                <Button
                                                    danger
                                                    icon={<DeleteOutlined />}
                                                    onClick={() =>
                                                        handleDeleteQuiz(quiz)
                                                    }
                                                />
                                            </Tooltip>
                                            <Button
                                                type="primary"
                                                icon={<ArrowRightOutlined />}
                                                onClick={() =>
                                                    handlePreviewQuiz(quiz)
                                                }
                                            >
                                                Preview
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            <QuizPaperPreviewModal
                open={Boolean(previewQuiz)}
                onClose={() => setPreviewQuiz(null)}
                quizId={previewQuiz?.id}
                title={previewQuiz?.title || "Quiz Paper"}
                sections={getQuizPreviewSections(previewQuiz)}
            />
        </Layout>
    );
};

export default QuizListPage;
