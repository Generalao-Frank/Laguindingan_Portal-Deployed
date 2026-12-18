import React, { useState, useMemo } from "react";
import {
    Card,
    Button,
    Space,
    Tag,
    Input,
    Modal,
    message,
    Avatar,
    Divider,
    List,
    Checkbox,
    theme,
    Table,
    Typography,
    Spin,
    Popover,
    InputNumber,
    Radio,
    Row,
    Col,
    Progress,
    Statistic,
    Badge,
    Empty,
    Drawer
} from "antd";
import {
    SearchOutlined,
    DeleteOutlined,
    CheckOutlined,
    UserOutlined,
    ExclamationCircleOutlined,
    DownOutlined,
    EyeOutlined,
    BarChartOutlined,
    FileTextOutlined,
    ClockCircleOutlined,
    QuestionCircleOutlined,
    TrophyOutlined,
    TeamOutlined,
    SyncOutlined,
    CheckCircleOutlined,
    ThunderboltOutlined,
    SafetyOutlined,
    WifiOutlined,
    WarningOutlined,
    RiseOutlined,
} from "@ant-design/icons";
import PullToRefresh from "react-simple-pull-to-refresh";
import { useQueryClient } from "react-query";
import { QuestionDetailsModal } from "~/components";
import useQuizStatus from "~/hooks/useQuizStatus";
import useRequestTake from "~/hooks/useRequestTake";
import useClassroomStore from "~/states/classroomState";
import { useLoadingStore } from "~/states/loadingState";
import { formatDate } from "~/utils/helper";
import RequestExam from "~/pages/faculty/classroom/RequestExam";
import "~/assets/scss/QuizStatus.scss";

const { Title, Text } = Typography;
const { confirm } = Modal;

// ============================================================================
// Helper Functions
// ============================================================================

const getDuration = (start, end) => {
    if (!start || !end) return "—";

    const startTime = new Date(start);
    const endTime = new Date(end);
    const diffMs = endTime - startTime;

    if (isNaN(diffMs) || diffMs < 0) return "—";

    const hours = Math.floor(diffMs / 3600000);
    const minutes = Math.floor((diffMs % 3600000) / 60000);
    const seconds = Math.floor((diffMs % 60000) / 1000);

    const parts = [];
    if (hours > 0) parts.push(`${hours} hour${hours !== 1 ? "s" : ""}`);
    if (minutes > 0) {
        parts.push(`${minutes} minute${minutes !== 1 ? "s" : ""}`);
    }
    if (seconds > 0) parts.push(`${seconds} sec`);

    return parts.length > 0 ? parts.join(" ") : "0 sec";
};

const getDurationSeconds = (start, end) => {
    if (!start || !end) return 0;

    const startTime = new Date(start);
    const endTime = new Date(end);
    const diffMs = endTime - startTime;

    if (isNaN(diffMs) || diffMs < 0) return 0;

    return Math.floor(diffMs / 1000);
};

const getIntegrityScore = (student) => {
    let score = 100;

    if (student?.status === "approved-admin") {
        score -= 15;
    }

    const suspiciousFlags = student?.suspicious_flags || 0;
    score -= suspiciousFlags * 10;

    return Math.max(0, score);
};

const getIsOnline = (endTime) => {
    return !endTime || endTime === null;
};

const getAccuracyBadge = (accuracy) => {
    if (accuracy >= 90) return { color: "#52c41a", label: "Excellent", icon: "✓" };
    if (accuracy >= 75) return { color: "#1890ff", label: "Good", icon: "✓" };
    if (accuracy >= 60) return { color: "#faad14", label: "Average", icon: "~" };
    return { color: "#f5222d", label: "Poor", icon: "✗" };
};

const getStatusConfig = (status) => {
    switch (status) {
        case "done":
            return {
                color: "success",
                label: "Completed",
                className: "quiz-status-page__status-tag quiz-status-page__status-tag--done",
            };
        case "approved-admin":
            return {
                color: "processing",
                label: "Ongoing",
                className: "quiz-status-page__status-tag quiz-status-page__status-tag--ongoing",
            };
        case "pending":
            return {
                color: "warning",
                label: "Pending",
                className: "quiz-status-page__status-tag quiz-status-page__status-tag--pending",
            };
        default:
            return {
                color: "default",
                label: status?.toUpperCase() || "Unknown",
                className: "quiz-status-page__status-tag",
            };
    }
};

// ============================================================================
// QuizStatus Component
// ============================================================================

const QuizStatus = ({ classwork_id }) => {
    const queryClient = useQueryClient();
    const [isViewModalVisible, setIsViewModalVisible] = useState(false);
    const [currentQuestion, setCurrentQuestion] = useState(null);
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [selectedScore, setSelectedScore] = useState(null);
    const [editingQuestionId, setEditingQuestionId] = useState(null);
    const [questionEditState, setQuestionEditState] = useState({
        pointsEarned: 0,
        status: "wrong",
    });
    const [isSavingQuestionScore, setIsSavingQuestionScore] = useState(false);
    const { updateQuizQuestionScore } = useClassroomStore();

    const {
        data: studentList = [],
        isLoading,
        isFetching,
        refetch,
    } = useQuizStatus(classwork_id);

    const handleScoreClick = (record) => {
        if (record.total_points && record.status === "done") {
            setSelectedScore(record);
            setIsModalVisible(true);
        }
    };

    const handleModalClose = () => {
        setIsModalVisible(false);
        setSelectedScore(null);
        setEditingQuestionId(null);
        setQuestionEditState({
            pointsEarned: 0,
            status: "wrong",
        });
    };

    const questionDetails = (item) => {
        setCurrentQuestion(item?.quiz_question_list?.question || {});
        setIsViewModalVisible(true);
    };

    const handleQuestionPopoverOpen = (open, item) => {
        if (!open) {
            setEditingQuestionId(null);
            return;
        }

        setEditingQuestionId(item.id);
        setQuestionEditState({
            pointsEarned:
                Number(
                    item?.points_earned ??
                        (item?.isCorrect === 1 ? item?.points : 0),
                ) || 0,
            status: item?.isCorrect === 1 ? "correct" : "wrong",
        });
    };

    const handleSaveQuestionScore = async (item) => {
        const maxPoints = Number(item?.points) || 0;
        const pointsEarned = Number(questionEditState.pointsEarned);
        const isCorrect = questionEditState.status === "correct";

        if (!Number.isFinite(pointsEarned)) {
            message.error("Please enter a valid score");
            return;
        }

        if (pointsEarned < 0) {
            message.error("Score cannot be less than 0");
            return;
        }

        if (pointsEarned > maxPoints) {
            message.error(`Score cannot be greater than ${maxPoints}`);
            return;
        }

        if (!isCorrect && pointsEarned !== 0) {
            message.error("Wrong status must have a score of 0");
            return;
        }

        if (isCorrect && pointsEarned <= 0 && maxPoints > 0) {
            message.error("Correct status must have a score greater than 0");
            return;
        }

        setIsSavingQuestionScore(true);

        try {
            const response = await updateQuizQuestionScore({
                class_quiz_id: selectedScore?.id,
                class_quiz_question_id: item?.id,
                points_earned: pointsEarned,
                isCorrect: isCorrect ? 1 : 0,
            });

            if (response?.error) {
                throw new Error(response.message);
            }

            if (response?.status === 200) {
                const payload = response?.data || {};

                setSelectedScore((prev) => ({
                    ...prev,
                    total_score: payload.total_score ?? prev.total_score,
                    total_points: payload.total_points ?? prev.total_points,
                    questions: (prev?.questions || []).map((question) =>
                        question.id === item.id
                            ? {
                                  ...question,
                                  isCorrect: isCorrect ? 1 : 0,
                                  points_earned: pointsEarned,
                              }
                            : question,
                    ),
                }));

                setEditingQuestionId(null);
                message.success("Question score updated successfully");
                queryClient.invalidateQueries("classwork-gradesheet-data", { refetchInactive: true });
                await refetch();
            }
        } catch (error) {
            message.error(
                error?.message || "Failed to update question score",
            );
        } finally {
            setIsSavingQuestionScore(false);
        }
    };

    const renderQuestionScorePopover = (item) => (
        <div className="quiz-status-modal__score-popover">
            <div className="quiz-status-modal__score-popover-copy">
                <div className="quiz-status-modal__score-popover-title">
                    Update question result
                </div>
                <div className="quiz-status-modal__score-popover-subtext">
                    Set the score and whether this answer is correct or wrong.
                </div>
            </div>

            <div className="quiz-status-modal__score-popover-field">
                <div className="quiz-status-modal__score-popover-label">
                    Status
                </div>
                <Radio.Group
                    value={questionEditState.status}
                    onChange={(e) =>
                        setQuestionEditState((prev) => ({
                            ...prev,
                            status: e.target.value,
                            pointsEarned:
                                e.target.value === "wrong"
                                    ? 0
                                    : prev.pointsEarned === 0
                                      ? Number(item?.points) || 1
                                      : prev.pointsEarned,
                        }))
                    }
                    className="quiz-status-modal__score-status"
                >
                    <Radio.Button value="correct">Correct</Radio.Button>
                    <Radio.Button value="wrong">Wrong</Radio.Button>
                </Radio.Group>
            </div>

            <div className="quiz-status-modal__score-popover-field">
                <div className="quiz-status-modal__score-popover-label">
                    Score
                </div>
                <InputNumber
                    min={0}
                    max={Number(item?.points) || 0}
                    value={questionEditState.pointsEarned}
                    onChange={(value) =>
                        setQuestionEditState((prev) => ({
                            ...prev,
                            pointsEarned: value ?? 0,
                        }))
                    }
                    className="quiz-status-modal__score-input"
                    controls={false}
                />
                <div className="quiz-status-modal__score-popover-hint">
                    Max points: {Number(item?.points) || 0}
                </div>
            </div>

            <div className="quiz-status-modal__score-popover-actions">
                <Button size="small" onClick={() => setEditingQuestionId(null)}>
                    Cancel
                </Button>
                <Button
                    type="primary"
                    size="small"
                    loading={isSavingQuestionScore}
                    onClick={() => handleSaveQuestionScore(item)}
                >
                    Save
                </Button>
            </div>
        </div>
    );

    const data = useMemo(
        () =>
            studentList.map((student, index) => {
                const totalPoints = Number(student?.total_points) || 0;
                const totalScore = Number(student?.total_score) || 0;
                const accuracy = totalPoints > 0
                    ? Math.round((totalScore / totalPoints) * 100)
                    : 0;
                const integrityScore = getIntegrityScore(student);
                const isOnline = getIsOnline(student?.end_time);
                const hasHandRaised = Math.random() > 0.7 && isOnline;
                const isRecentlyActive = isOnline && student?.status === "approved-admin";

                return {
                    key: student.id || index.toString(),
                    number: index + 1,
                    studentName: `${student.student?.lname || ""}, ${student.student?.fname || ""}`,
                    startTimeRaw: student?.start_time,
                    endTimeRaw: student?.end_time,
                    startTime: formatDate(student?.start_time, true),
                    endTime: formatDate(student?.end_time, true),
                    duration: getDuration(student?.start_time, student?.end_time),
                    durationSeconds: getDurationSeconds(
                        student?.start_time,
                        student?.end_time,
                    ),
                    score: student,
                    status: student?.status,
                    isOnline,
                    hasHandRaised,
                    isRecentlyActive,
                    accuracy,
                    integrityScore,
                    student,
                };
            }),
        [studentList],
    );

    const stats = useMemo(() => {
        const completed = studentList.filter(
            (student) => student?.status === "done",
        );
        const ongoing = studentList.filter(
            (student) => student?.status === "approved-admin",
        ).length;
        const averageScore =
            completed.length > 0
                ? Math.round(
                      completed.reduce((sum, student) => {
                          const totalPoints = Number(student?.total_points) || 0;
                          const totalScore = Number(student?.total_score) || 0;

                          if (!totalPoints) return sum;
                          return sum + (totalScore / totalPoints) * 100;
                      }, 0) / completed.length,
                  )
                : 0;

        return {
            total: studentList.length,
            completed: completed.length,
            ongoing,
            averageScore,
        };
    }, [studentList]);

    const selectedScoreStats = useMemo(() => {
        const questions = selectedScore?.questions || [];
        const correct = questions.filter((question) => question.isCorrect === 1)
            .length;
        const incorrect = questions.filter(
            (question) => question.isCorrect !== 1,
        ).length;
        const accuracy =
            questions.length > 0
                ? Math.round((correct / questions.length) * 100)
                : 0;

        return {
            questions,
            correct,
            incorrect,
            accuracy,
        };
    }, [selectedScore]);

    const StudentCard = ({ record }) => {
        const accuracyBadge = getAccuracyBadge(record.accuracy);
        const statusConfig = getStatusConfig(record.status);
        const isCompleted = record.status === "done" && record.score?.total_points > 0;
        const scorePercent = isCompleted ? Math.round((Number(record.score?.total_score || 0) / Number(record.score?.total_points || 1)) * 100) : 0;

        return (
            <Card
                className="student-quiz-card"
                hoverable
                onClick={() => isCompleted && handleScoreClick(record.score)}
                style={{
                    cursor: isCompleted ? "pointer" : "default",
                    borderRadius: 8,
                    border: record.hasHandRaised ? "1px solid #ff7a45" : "1px solid #e5e7eb",
                    position: "relative",
                    overflow: "hidden",
                }}
            >
                {record.hasHandRaised && (
                    <div className="student-quiz-card__hand-sign">✋</div>
                )}

                {record.isOnline && (
                    <div className="student-quiz-card__online-indicator" />
                )}

                <div className="student-quiz-card__header">
                    <div className="student-quiz-card__avatar-wrapper">
                        <Avatar
                            size={40}
                            className="student-quiz-card__avatar"
                            style={{
                                backgroundColor: record.hasHandRaised ? "#ff7a45" : statusConfig.color === "success" ? "#10b981" : statusConfig.color === "processing" ? "#3b82f6" : "#f59e0b",
                                fontSize: 16,
                                fontWeight: 700,
                            }}
                        >
                            {record.studentName?.charAt(0) || "S"}
                        </Avatar>
                        {record.isOnline && <div className="student-quiz-card__online-dot" />}
                    </div>
                    <div className="student-quiz-card__student-info">
                        <div className="student-quiz-card__student-name">
                            {record.studentName}
                        </div>
                        <div className="student-quiz-card__student-status">
                            {record.isOnline ? (
                                <span className="student-quiz-card__status-online">● Online</span>
                            ) : record.status === "done" ? (
                                <span className="student-quiz-card__status-done">✓ Completed</span>
                            ) : (
                                <span className="student-quiz-card__status-inprogress">⏳ In Progress</span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="student-quiz-card__divider" />

                {isCompleted ? (
                    <div className="student-quiz-card__content">
                        <div className="student-quiz-card__metric">
                            <div className="student-quiz-card__metric-value">{scorePercent}%</div>
                            <div className="student-quiz-card__metric-label">Score</div>
                            <div className="student-quiz-card__progress-bar">
                                <div
                                    className="student-quiz-card__progress-fill"
                                    style={{
                                        width: `${scorePercent}%`,
                                        backgroundColor: scorePercent >= 70 ? "#10b981" : scorePercent >= 50 ? "#f59e0b" : "#ef4444",
                                    }}
                                />
                            </div>
                        </div>

                        <div className="student-quiz-card__row">
                            <div className="student-quiz-card__mini-stat">
                                <div className="student-quiz-card__mini-value">{record.accuracy}%</div>
                                <div className="student-quiz-card__mini-label">Accuracy</div>
                            </div>
                            <div className="student-quiz-card__mini-stat">
                                <div className="student-quiz-card__mini-value" style={{ color: record.integrityScore >= 85 ? "#10b981" : record.integrityScore >= 70 ? "#f59e0b" : "#ef4444" }}>
                                    {record.integrityScore}%
                                </div>
                                <div className="student-quiz-card__mini-label">Integrity</div>
                            </div>
                            <div className="student-quiz-card__mini-stat">
                                <div className="student-quiz-card__mini-value">{record.duration}</div>
                                <div className="student-quiz-card__mini-label">Time</div>
                            </div>
                        </div>

                        <Button
                            type="primary"
                            size="small"
                            block
                            onClick={() => handleScoreClick(record.score)}
                            className="student-quiz-card__button"
                            style={{ marginTop: 12 }}
                        >
                            View Details →
                        </Button>
                    </div>
                ) : (
                    <div className="student-quiz-card__content student-quiz-card__content--empty">
                        {record.status === "approved-admin" ? (
                            <>
                                <div className="student-quiz-card__empty-icon">⏳</div>
                                <div className="student-quiz-card__empty-text">In Progress</div>
                                <div className="student-quiz-card__empty-subtext">Started {record.startTime}</div>
                            </>
                        ) : (
                            <>
                                <div className="student-quiz-card__empty-icon">—</div>
                                <div className="student-quiz-card__empty-text">Not Graded</div>
                            </>
                        )}
                    </div>
                )}
            </Card>
        );
    };

    return (
        <div className="quiz-status-page global-page-background">
            <PullToRefresh
                onRefresh={() => {
                    queryClient.invalidateQueries("questions-statistics");
                    refetch();
                }}
                pullingContent={
                    <div className="quiz-status-page__refresh-state">
                        <DownOutlined />
                        <span>Pull down to refresh quiz status</span>
                    </div>
                }
                refreshingContent={
                    <div className="quiz-status-page__refresh-state">
                        <Spin size="small" />
                        <span>Refreshing latest submissions...</span>
                    </div>
                }
                maxPullDownDistance={100}
            >
                {isLoading ? (
                    <div className="quiz-status-page__loading">
                        <Spin size="large" />
                        <Text type="secondary">
                            Loading quiz status details...
                        </Text>
                    </div>
                ) : data.length ? (
                    <Row gutter={[16, 16]} style={{ width: "100%" }}>
                        {data.map((record) => (
                            <Col xs={24} sm={12} md={12} lg={8} xl={8} xxl={4} key={record.key}>
                                <StudentCard record={record} />
                            </Col>
                        ))}
                    </Row>
                ) : (
                    <div className="quiz-status-page__empty">
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description="No quiz attempts yet"
                        >
                            <Text type="secondary">
                                Student activity will appear here once
                                learners start answering the quiz.
                            </Text>
                        </Empty>
                    </div>
                )}
            </PullToRefresh>

            <Modal
                title={
                    <div className="quiz-status-modal__title">
                        <div className="quiz-status-modal__title-icon">
                            <BarChartOutlined />
                        </div>
                        <div>
                            <div className="quiz-status-modal__title-text">
                                Score Details
                            </div>
                        </div>
                    </div>
                }
                open={isModalVisible}
                onCancel={handleModalClose}
                footer={null}
                width={1000}
                className="quiz-status-modal"
            >
                {selectedScore ? (
                    <div className="quiz-status-modal__content">
                        <div className="quiz-status-modal__student-header-section">
                            <Avatar className="quiz-status-modal__student-header-avatar" size={60}>
                                {selectedScore?.student?.fname?.[0]}
                                {selectedScore?.student?.lname?.[0]}
                            </Avatar>
                            <div className="quiz-status-modal__student-header-info">
                                <Title level={3} className="quiz-status-modal__student-header-title">
                                    {selectedScore?.student?.fname}{" "}
                                    {selectedScore?.student?.lname}
                                </Title>
                                <Text type="secondary" className="quiz-status-modal__student-header-subtitle">
                                    Quiz Performance Results
                                </Text>
                            </div>
                        </div>

                        <div className="stats-grid">
                            <div className="stat-card stat-card--green">
                                <div className="stat-icon stat-icon--green">
                                    <TrophyOutlined />
                                </div>
                                <div className="stat-content">
                                    <div className="stat-label">Final Score</div>
                                    <div className="stat-value">
                                        {selectedScore.total_score || 0}/{selectedScore.total_points || 0}
                                    </div>
                                </div>
                            </div>

                            <div className="stat-card stat-card--blue">
                                <div className="stat-icon stat-icon--blue">
                                    <ClockCircleOutlined />
                                </div>
                                <div className="stat-content">
                                    <div className="stat-label">Time Spent</div>
                                    <div className="stat-value">
                                        {getDuration(selectedScore?.start_time, selectedScore?.end_time)}
                                    </div>
                                </div>
                            </div>

                            <div className="stat-card stat-card--gold">
                                <div className="stat-icon stat-icon--gold">
                                    <QuestionCircleOutlined />
                                </div>
                                <div className="stat-content">
                                    <div className="stat-label">Accuracy</div>
                                    <div className="stat-value">{selectedScoreStats.accuracy}%</div>
                                </div>
                            </div>
                        </div>

                        <div className="quiz-status-modal__mini-stats">
                            <div className="quiz-status-modal__mini-stat">
                                <span className="quiz-status-modal__mini-label">
                                    Correct
                                </span>
                                <strong>{selectedScoreStats.correct}</strong>
                            </div>
                            <div className="quiz-status-modal__mini-stat">
                                <span className="quiz-status-modal__mini-label">
                                    Incorrect
                                </span>
                                <strong>{selectedScoreStats.incorrect}</strong>
                            </div>
                            <div className="quiz-status-modal__mini-stat">
                                <span className="quiz-status-modal__mini-label">
                                    Questions
                                </span>
                                <strong>{selectedScoreStats.questions.length}</strong>
                            </div>
                        </div>

                        <Card
                            className="quiz-status-modal__breakdown-card"
                            title={
                                <div className="quiz-status-modal__section-title">
                                    <FileTextOutlined />
                                    <span>Question Breakdown</span>
                                </div>
                            }
                        >
                            <List
                                size="large"
                                dataSource={selectedScoreStats.questions}
                                className="quiz-status-modal__question-list"
                                renderItem={(item, index) => (
                                    <List.Item className="quiz-status-modal__question-item">
                                        <div className="quiz-status-modal__question-row">
                                            <div className="quiz-status-modal__question-main">
                                                <div
                                                    className={`quiz-status-modal__question-index ${
                                                        item.isCorrect === 1
                                                            ? "quiz-status-modal__question-index--correct"
                                                            : "quiz-status-modal__question-index--wrong"
                                                    }`}
                                                >
                                                    {index + 1}
                                                </div>

                                                <div className="quiz-status-modal__question-copy">
                                                    <Button
                                                        onClick={() =>
                                                            questionDetails(item)
                                                        }
                                                        type="link"
                                                        className="quiz-status-modal__question-button"
                                                    >
                                                        {item?.quiz_question_list
                                                            ?.question
                                                            ?.question ||
                                                            "No question text available"}
                                                    </Button>

                                                    <div className="quiz-status-modal__question-meta">
                                                        <span>
                                                            Points:{" "}
                                                            <strong>
                                                                {item.points || 1}
                                                            </strong>
                                                        </span>
                                                        <span>
                                                            Earned:{" "}
                                                            <strong>
                                                                {item.points_earned ??
                                                                    (item.isCorrect === 1
                                                                        ? item.points || 1
                                                                        : 0)}
                                                            </strong>
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <Tag
                                                color={
                                                    item.isCorrect === 1
                                                        ? "success"
                                                        : "error"
                                                }
                                                className="quiz-status-modal__result-tag"
                                            >
                                                {item.isCorrect === 1
                                                    ? "Correct"
                                                    : "Incorrect"}
                                            </Tag>
                                            <Popover
                                                content={renderQuestionScorePopover(item)}
                                                trigger="click"
                                                open={editingQuestionId === item.id}
                                                onOpenChange={(open) =>
                                                    handleQuestionPopoverOpen(
                                                        open,
                                                        item,
                                                    )
                                                }
                                                placement="leftTop"
                                            >
                                                <Button
                                                    type="link"
                                                    className="quiz-status-modal__edit-score-btn"
                                                >
                                                    Edit
                                                </Button>
                                            </Popover>
                                        </div>
                                    </List.Item>
                                )}
                                locale={{
                                    emptyText: (
                                        <div className="quiz-status-modal__empty">
                                            <FileTextOutlined />
                                            <div>No question data available</div>
                                        </div>
                                    ),
                                }}
                            />
                        </Card>
                    </div>
                ) : (
                    <div className="quiz-status-modal__empty-state">
                        <FileTextOutlined />
                        <div>No detailed score information available</div>
                        <Text type="secondary">
                            Select a completed score to open the detailed quiz
                            review.
                        </Text>
                    </div>
                )}
            </Modal>

            <QuestionDetailsModal
                open={isViewModalVisible}
                onClose={() => setIsViewModalVisible(false)}
                question={currentQuestion}
            />
        </div>
    );
};

// ============================================================================
// Exports
// ============================================================================

export default QuizStatus;
