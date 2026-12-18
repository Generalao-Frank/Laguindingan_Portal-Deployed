import React, { useState } from "react";
import {
    Modal,
    Descriptions,
    Image,
    Button,
    Typography,
    Timeline,
    Tabs,
} from "antd";
import {
    EditOutlined,
    PrinterOutlined,
    DownloadOutlined,
    EyeOutlined,
    CheckCircleOutlined,
    CheckCircleFilled,
    ClockCircleOutlined,
    TagOutlined,
    BarChartOutlined,
    InfoCircleOutlined,
    FileTextOutlined,
    CheckSquareOutlined,
    FormOutlined,
    MessageOutlined,
    TrophyOutlined,
    PictureOutlined,
    QuestionCircleOutlined,
    BookOutlined,
    HistoryOutlined,
} from "@ant-design/icons";
import { formatDate } from "~/utils/helper";
import "./QuestionDetailsModal.scss";

const { Text, Paragraph } = Typography;

const cx = (...classes) => classes.filter(Boolean).join(" ");

const normalizeOptions = (options) => {
    if (!options) return [];
    if (Array.isArray(options)) return options;
    try {
        return JSON.parse(options);
    } catch {
        return [];
    }
};

const QUESTION_TYPE_INFO = {
    "multiple-choice": {
        label: "Multiple Choice",
        tone: "blue",
        icon: <CheckSquareOutlined />,
        description: "Question with multiple options to choose from.",
    },
    "true-false": {
        label: "True / False",
        tone: "success",
        icon: <CheckCircleOutlined />,
        description: "Question with a true or false answer.",
    },
    "fill-blanks": {
        label: "Fill in the Blanks",
        tone: "warning",
        icon: <FormOutlined />,
        description: "Question requiring text input for blanks.",
    },
    "short-answer": {
        label: "Short Answer",
        tone: "violet",
        icon: <MessageOutlined />,
        description: "Question requiring a short written answer.",
    },
};

const getQuestionTypeInfo = (type) =>
    QUESTION_TYPE_INFO[type] || QUESTION_TYPE_INFO["multiple-choice"];

const getDifficultyTone = (difficulty = "") => {
    const value = String(difficulty).toLowerCase();
    if (value.includes("easy") || value.includes("beginner")) return "easy";
    if (value.includes("hard") || value.includes("advanced")) return "hard";
    if (value.includes("medium") || value.includes("intermediate"))
        return "medium";
    return "neutral";
};

const QuestionDetailsModal = ({ open, onClose, question, onEdit }) => {
    const [activeTab, setActiveTab] = useState("overview");
    const [imagePreview, setImagePreview] = useState({
        visible: false,
        src: "",
    });

    if (!question) return null;

    const options = normalizeOptions(question?.options);
    const correctAnswer = question?.correct_answer || question?.correctAnswer;
    const questionType = question?.type || "multiple-choice";
    const typeInfo = getQuestionTypeInfo(questionType);
    const difficultyTone = getDifficultyTone(question.difficulty);

    const stats = {
        totalOptions: options.length,
        hasExplanation: !!question.explanation,
        createdDate: question.created_at || question.createdDate || null,
        updatedDate: question.updated_at || null,
        imagesCount: [
            question.question_image,
            ...options.map((opt) => opt.img),
        ].filter(Boolean).length,
    };

    const handlePrint = () => {
        const printContent = document.getElementById(
            "question-details-content",
        );
        if (!printContent) return;
        const originalContents = document.body.innerHTML;
        document.body.innerHTML = printContent.innerHTML;
        window.print();
        document.body.innerHTML = originalContents;
        window.location.reload();
    };

    const renderMultipleChoiceOptions = () => (
        <div className="qdm-options">
            {options.map((opt, idx) => {
                const key = Object.keys(opt)[0];
                const value = opt[key];
                const img = opt.img;
                const isCorrect = correctAnswer
                    ?.toLowerCase()
                    .includes(key);

                return (
                    <div
                        key={idx}
                        className={cx(
                            "qdm-option",
                            isCorrect && "qdm-option--correct",
                        )}
                    >
                        <div className="qdm-option__letter">
                            {key.toUpperCase()}
                        </div>
                        <div className="qdm-option__body">
                            <div className="qdm-option__text">{value}</div>
                            {img && (
                                <div className="qdm-option__image">
                                    <Image
                                        src={`/${img}`}
                                        alt={`Option ${key}`}
                                        width={120}
                                        preview={{
                                            visible:
                                                imagePreview.visible &&
                                                imagePreview.src ===
                                                    `/${img}`,
                                            src: `/${img}`,
                                            onVisibleChange: (visible) =>
                                                setImagePreview({
                                                    visible,
                                                    src: `/${img}`,
                                                }),
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                        {isCorrect && (
                            <CheckCircleFilled className="qdm-option__check" />
                        )}
                    </div>
                );
            })}
        </div>
    );

    const renderTrueFalseOptions = () => (
        <div className="qdm-options">
            {["true", "false"].map((option) => {
                const isCorrect = correctAnswer === option;
                const label = option === "true" ? "True" : "False";

                return (
                    <div
                        key={option}
                        className={cx(
                            "qdm-option qdm-tf-row",
                            isCorrect && "qdm-option--correct",
                        )}
                    >
                        <div className="qdm-option__letter">
                            {option === "true" ? "T" : "F"}
                        </div>
                        <div className="qdm-option__body">{label}</div>
                        {isCorrect && (
                            <CheckCircleFilled className="qdm-option__check" />
                        )}
                    </div>
                );
            })}
        </div>
    );

    const renderAnswerContent = () => {
        switch (questionType) {
            case "multiple-choice":
                return renderMultipleChoiceOptions();
            case "true-false":
                return renderTrueFalseOptions();
            case "fill-blanks":
            case "short-answer":
                return (
                    <div className="qdm-expected-answer">
                        <div className="qdm-expected-answer__label">
                            <CheckCircleFilled />
                            Expected Answer
                        </div>
                        <div className="qdm-expected-answer__value">
                            {correctAnswer || "—"}
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    const renderOverviewTab = () => (
        <div id="question-details-content">
            <div className="qdm-grid">
                <div className="qdm-col">
                    {/* Question Type Banner */}
                    <div className="qdm-type-banner">
                        <div className="qdm-type-banner__icon">
                            {typeInfo.icon}
                        </div>
                        <div className="qdm-type-banner__body">
                            <span className="qdm-type-banner__label">
                                {typeInfo.label}
                            </span>
                            <span className="qdm-type-banner__desc">
                                {typeInfo.description}
                            </span>
                        </div>
                    </div>

                    {/* Question Content */}
                    <div className="qdm-card">
                        <div className="qdm-card__header">
                            <FileTextOutlined />
                            Question Content
                        </div>
                        <div className="qdm-card__body">
                            <Paragraph className="qdm-question-text">
                                {question.question}
                            </Paragraph>

                            {question.question_image && (
                                <div className="qdm-question-image">
                                    <span className="qdm-question-image__label">
                                        Question Image
                                    </span>
                                    <Image
                                        src={`/${question.question_image}`}
                                        alt="Question"
                                        width={220}
                                        preview={{
                                            visible:
                                                imagePreview.visible &&
                                                imagePreview.src ===
                                                    `/${question.question_image}`,
                                            src: `/${question.question_image}`,
                                            onVisibleChange: (visible) =>
                                                setImagePreview({
                                                    visible,
                                                    src: `/${question.question_image}`,
                                                }),
                                        }}
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Answer Section */}
                    <div className="qdm-card">
                        <div className="qdm-card__header">
                            <CheckCircleOutlined />
                            {questionType === "multiple-choice" ||
                            questionType === "true-false"
                                ? "Options & Correct Answer"
                                : "Expected Answer"}
                        </div>
                        <div className="qdm-card__body">
                            {renderAnswerContent()}
                        </div>
                    </div>

                    {/* Explanation */}
                    {question.explanation && (
                        <div className="qdm-card">
                            <div className="qdm-card__header">
                                <InfoCircleOutlined />
                                Explanation
                            </div>
                            <div className="qdm-card__body">
                                <div className="qdm-explanation">
                                    <div className="qdm-explanation__label">
                                        <InfoCircleOutlined />
                                        Why this is correct
                                    </div>
                                    {question.explanation}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Sidebar */}
                <div className="qdm-col">
                    {/* Question Type chip */}
                    <div className="qdm-card">
                        <div className="qdm-card__header">
                            <CheckSquareOutlined />
                            Question Type
                        </div>
                        <div className="qdm-card__body">
                            <span
                                className={cx(
                                    "qdm-side-chip",
                                    "qdm-side-chip--block",
                                    `qdm-side-chip--${typeInfo.tone}`,
                                )}
                            >
                                {typeInfo.icon}
                                {typeInfo.label}
                            </span>
                        </div>
                    </div>

                    {/* Quick Stats */}
                    <div className="qdm-card">
                        <div className="qdm-card__header">
                            <BarChartOutlined />
                            Quick Stats
                        </div>
                        <div className="qdm-card__body">
                            <div className="qdm-stats">
                                <div className="qdm-stat-row">
                                    <span className="qdm-stat-row__label">
                                        <BarChartOutlined />
                                        Difficulty
                                    </span>
                                    <span
                                        className={`qdm-pill qdm-pill--${difficultyTone}`}
                                    >
                                        {(
                                            question.difficulty || "Medium"
                                        ).toUpperCase()}
                                    </span>
                                </div>
                                <div className="qdm-stat-row">
                                    <span className="qdm-stat-row__label">
                                        <TrophyOutlined />
                                        Points
                                    </span>
                                    <span className="qdm-stat-row__value">
                                        {question.points || 1}
                                    </span>
                                </div>
                                <div className="qdm-stat-row">
                                    <span className="qdm-stat-row__label">
                                        <PictureOutlined />
                                        Images
                                    </span>
                                    <span className="qdm-stat-row__value">
                                        {stats.imagesCount}
                                    </span>
                                </div>
                                {questionType === "multiple-choice" && (
                                    <div className="qdm-stat-row">
                                        <span className="qdm-stat-row__label">
                                            <CheckSquareOutlined />
                                            Options
                                        </span>
                                        <span className="qdm-stat-row__value">
                                            {stats.totalOptions}
                                        </span>
                                    </div>
                                )}
                                <div className="qdm-stat-row">
                                    <span className="qdm-stat-row__label">
                                        <InfoCircleOutlined />
                                        Explanation
                                    </span>
                                    <span
                                        className={cx(
                                            "qdm-pill",
                                            stats.hasExplanation
                                                ? "qdm-pill--success"
                                                : "qdm-pill--neutral",
                                        )}
                                    >
                                        {stats.hasExplanation ? "Yes" : "No"}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Correct Answer */}
                    <div className="qdm-card">
                        <div className="qdm-card__header">
                            <CheckCircleOutlined />
                            Correct Answer
                        </div>
                        <div className="qdm-card__body">
                            <div className="qdm-correct-display">
                                <div className={`qdm-correct-display__value${
                                    questionType === "short-answer" || questionType === "fill-blanks"
                                        ? " qdm-correct-display__value--text"
                                        : ""
                                }`}>
                                    {questionType === "multiple-choice"
                                        ? correctAnswer?.toUpperCase() || "—"
                                        : correctAnswer || "—"}
                                </div>
                                {questionType !== "multiple-choice" && (
                                    <span className="qdm-correct-display__hint">
                                        {questionType === "true-false"
                                            ? "Boolean answer"
                                            : questionType === "fill-blanks"
                                              ? "Fill in the blank"
                                              : "Short answer expected"}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Subject Info */}
                    {question.subject_name && (
                        <div className="qdm-card">
                            <div className="qdm-card__header">
                                <BookOutlined />
                                Subject
                            </div>
                            <div className="qdm-card__body">
                                <span className="qdm-side-chip qdm-side-chip--block qdm-side-chip--blue">
                                    <TagOutlined />
                                    {question.subject_name}
                                    {question.subject_code &&
                                        ` (${question.subject_code})`}
                                </span>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );

    const renderDetailsTab = () => (
        <div className="qdm-details">
            <Descriptions bordered size="small" column={1}>
                <Descriptions.Item label="Question ID">
                    {question.id || "N/A"}
                </Descriptions.Item>
                <Descriptions.Item label="Subject ID">
                    {question.subject_id || "N/A"}
                </Descriptions.Item>
                <Descriptions.Item label="Question Type">
                    <span
                        className={`qdm-side-chip qdm-side-chip--${typeInfo.tone}`}
                    >
                        {typeInfo.icon}
                        {typeInfo.label}
                    </span>
                </Descriptions.Item>
                <Descriptions.Item label="Difficulty Level">
                    <span className={`qdm-pill qdm-pill--${difficultyTone}`}>
                        {(question.difficulty || "Medium").toUpperCase()}
                    </span>
                </Descriptions.Item>
                <Descriptions.Item label="Points">
                    <strong>{question.points || 1}</strong>
                </Descriptions.Item>
                <Descriptions.Item label="Correct Answer">
                    {questionType === "short-answer" || questionType === "fill-blanks" ? (
                        <span style={{ display: "block", wordBreak: "break-word", whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                            {correctAnswer || "—"}
                        </span>
                    ) : (
                        <span className="qdm-pill qdm-pill--success">
                            {correctAnswer || "—"}
                        </span>
                    )}
                </Descriptions.Item>
                <Descriptions.Item label="Has Explanation">
                    <span
                        className={cx(
                            "qdm-pill",
                            stats.hasExplanation
                                ? "qdm-pill--success"
                                : "qdm-pill--neutral",
                        )}
                    >
                        {stats.hasExplanation ? "Yes" : "No"}
                    </span>
                </Descriptions.Item>
                <Descriptions.Item label="Created At">
                    {stats.createdDate
                        ? formatDate(stats.createdDate, true)
                        : "N/A"}
                </Descriptions.Item>
                <Descriptions.Item label="Updated At">
                    {stats.updatedDate
                        ? formatDate(stats.updatedDate, true)
                        : "N/A"}
                </Descriptions.Item>
                <Descriptions.Item label="Status">
                    <span
                        className={cx(
                            "qdm-pill",
                            question.isActive !== false
                                ? "qdm-pill--success"
                                : "qdm-pill--danger",
                        )}
                    >
                        {question.isActive !== false ? "Active" : "Inactive"}
                    </span>
                </Descriptions.Item>
            </Descriptions>
        </div>
    );

    const renderAnalyticsTab = () => (
        <div>
            <div className="qdm-analytics-grid">
                <div className="qdm-analytics-card">
                    <span className="qdm-analytics-card__icon">
                        {typeInfo.icon}
                    </span>
                    <div className="qdm-analytics-card__body">
                        <span className="qdm-analytics-card__label">
                            Question Type
                        </span>
                        <span className="qdm-analytics-card__value">
                            {typeInfo.label}
                        </span>
                    </div>
                </div>
                <div className="qdm-analytics-card">
                    <span
                        className={`qdm-analytics-card__icon qdm-analytics-card__icon--${
                            difficultyTone === "easy"
                                ? "success"
                                : difficultyTone === "hard"
                                  ? "warning"
                                  : "violet"
                        }`}
                    >
                        <BarChartOutlined />
                    </span>
                    <div className="qdm-analytics-card__body">
                        <span className="qdm-analytics-card__label">
                            Difficulty
                        </span>
                        <span className="qdm-analytics-card__value">
                            {question.difficulty || "Medium"}
                        </span>
                    </div>
                </div>
                <div className="qdm-analytics-card">
                    <span className="qdm-analytics-card__icon qdm-analytics-card__icon--warning">
                        <TrophyOutlined />
                    </span>
                    <div className="qdm-analytics-card__body">
                        <span className="qdm-analytics-card__label">
                            Points
                        </span>
                        <span className="qdm-analytics-card__value">
                            {question.points || 1}
                        </span>
                    </div>
                </div>
            </div>

            <div className="qdm-analytics-grid" style={{ marginTop: 12 }}>
                <div className="qdm-analytics-card">
                    <span className="qdm-analytics-card__icon">
                        <CheckSquareOutlined />
                    </span>
                    <div className="qdm-analytics-card__body">
                        <span className="qdm-analytics-card__label">
                            Total Options
                        </span>
                        <span className="qdm-analytics-card__value">
                            {stats.totalOptions}
                        </span>
                    </div>
                </div>
                <div className="qdm-analytics-card">
                    <span className="qdm-analytics-card__icon qdm-analytics-card__icon--cyan">
                        <PictureOutlined />
                    </span>
                    <div className="qdm-analytics-card__body">
                        <span className="qdm-analytics-card__label">
                            Images
                        </span>
                        <span className="qdm-analytics-card__value">
                            {stats.imagesCount}
                        </span>
                    </div>
                </div>
                <div className="qdm-analytics-card">
                    <span className="qdm-analytics-card__icon qdm-analytics-card__icon--success">
                        <InfoCircleOutlined />
                    </span>
                    <div className="qdm-analytics-card__body">
                        <span className="qdm-analytics-card__label">
                            Explanation
                        </span>
                        <span className="qdm-analytics-card__value">
                            {stats.hasExplanation ? "Yes" : "No"}
                        </span>
                    </div>
                </div>
            </div>

            <h5 className="qdm-section-title">Activity Timeline</h5>

            <Timeline className="qdm-timeline">
                <Timeline.Item dot={<ClockCircleOutlined />}>
                    <span className="qdm-timeline__title">
                        Question Created
                    </span>
                    <span className="qdm-timeline__date">
                        {stats.createdDate
                            ? formatDate(stats.createdDate, true)
                            : "—"}
                    </span>
                </Timeline.Item>
                {stats.updatedDate && (
                    <Timeline.Item dot={<EditOutlined />}>
                        <span className="qdm-timeline__title">
                            Last Updated
                        </span>
                        <span className="qdm-timeline__date">
                            {formatDate(stats.updatedDate, true)}
                        </span>
                    </Timeline.Item>
                )}
                <Timeline.Item dot={<HistoryOutlined />}>
                    <span className="qdm-timeline__title">Last Viewed</span>
                    <span className="qdm-timeline__date">Just now</span>
                </Timeline.Item>
            </Timeline>
        </div>
    );

    return (
        <Modal
            className="qdm-modal"
            title={
                <div className="qdm-title">
                    <span className="qdm-title__icon">
                        <QuestionCircleOutlined />
                    </span>
                    <span className="qdm-title__text">Question Details</span>
                    <span className="qdm-title__type-badge">
                        {typeInfo.icon}
                        {typeInfo.label}
                    </span>
                </div>
            }
            open={open}
            onCancel={onClose}
            footer={[
                <Button
                    key="edit"
                    icon={<EditOutlined />}
                    onClick={() => onEdit?.(question)}
                >
                    Edit Question
                </Button>,
                <Button
                    key="print"
                    icon={<PrinterOutlined />}
                    onClick={handlePrint}
                >
                    Print
                </Button>,
                <Button key="export" icon={<DownloadOutlined />}>
                    Export
                </Button>,
                <Button key="close" type="primary" onClick={onClose}>
                    Close
                </Button>,
            ]}
            width={1200}
            style={{ top: 20 }}
        >
            <Tabs
                className="qdm-tabs"
                activeKey={activeTab}
                onChange={setActiveTab}
                items={[
                    {
                        key: "overview",
                        label: (
                            <>
                                <EyeOutlined />
                                Overview
                            </>
                        ),
                        children: renderOverviewTab(),
                    },
                    {
                        key: "details",
                        label: (
                            <>
                                <InfoCircleOutlined />
                                Technical Details
                            </>
                        ),
                        children: renderDetailsTab(),
                    },
                    {
                        key: "analytics",
                        label: (
                            <>
                                <BarChartOutlined />
                                Analytics
                            </>
                        ),
                        children: renderAnalyticsTab(),
                    },
                ]}
            />
        </Modal>
    );
};

export default QuestionDetailsModal;
