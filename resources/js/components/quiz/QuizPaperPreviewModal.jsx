import React, { useCallback, useRef, useState } from "react";
import { Button, Empty, Grid, Image, Modal, Tooltip, message } from "antd";
import {
    DownloadOutlined,
    CloseOutlined,
    FileTextOutlined,
} from "@ant-design/icons";
import axiosConfig from "~/utils/axiosConfig";
import "./QuizBuilder.scss";

const { useBreakpoint } = Grid;

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const toRoman = (idx) => ROMAN[idx] || String(idx + 1);

const getQuestionPoints = (q) =>
    Number(q?.points ?? q?.point ?? q?.score ?? 0) || 0;

const sumSectionPoints = (section) =>
    (section.questions || []).reduce((sum, q) => sum + getQuestionPoints(q), 0);

const normalizeQuestionType = (type) => {
    const normalized = String(type || "").toLowerCase();

    if (normalized === "mcq") return "multiple-choice";
    if (normalized === "tf") return "true-false";
    if (normalized === "sa") return "short-answer";

    return normalized || "short-answer";
};

const getQuestionText = (question) =>
    question?.question || question?.text || "Untitled question";

const getQuestionImage = (question) =>
    question?.question_image ||
    question?.image ||
    question?.image_url ||
    question?.thumbnail ||
    "";

const parseQuestionOptions = (options) => {
    if (!options) return [];

    const rawOptions =
        typeof options === "string"
            ? (() => {
                  try {
                      return JSON.parse(options);
                  } catch {
                      return [];
                  }
              })()
            : options;

    if (!Array.isArray(rawOptions)) return [];

    return rawOptions
        .map((option) => {
            if (typeof option === "string") {
                return { value: option, label: option };
            }

            if (option && typeof option === "object") {
                const [value, label] = Object.entries(option)[0] || [];

                return {
                    value: String(value || label || ""),
                    label: String(label || value || ""),
                };
            }

            return null;
        })
        .filter(Boolean);
};

export default function QuizPaperPreviewModal({
    open,
    onClose,
    quizId = null,
    title = "Quiz Paper",
    institution = "",
    subjectName = "",
    sections = [],
}) {
    const screens = useBreakpoint();
    const isMobile = !screens.md;
    const hasQuestions = sections.some((section) => section.questions?.length);

    const totalPoints = sections.reduce(
        (sum, s) => sum + sumSectionPoints(s),
        0,
    );
    const totalQuestions = sections.reduce(
        (sum, s) => sum + (s.questions?.length || 0),
        0,
    );

    const paperRef = useRef(null);
    const [downloading, setDownloading] = useState(false);

    /* The paper is generated server-side by DomPDF and simply downloaded —
       no print dialog, no popup window. The on-screen preview stays as a
       quick look at the content only. */
    const handleDownload = useCallback(async () => {
        if (!quizId) return;

        setDownloading(true);
        try {
            const { data } = await axiosConfig.get(`quiz-paper/${quizId}`, {
                responseType: "blob",
            });

            if (data?.type === "application/json") {
                const body = JSON.parse(await data.text());
                throw new Error(body?.message || "Could not generate the PDF.");
            }

            const url = URL.createObjectURL(data);
            const link = document.createElement("a");
            link.href = url;
            link.download = `${(title || "quiz-paper")
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")}.pdf`;
            link.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            let msg = error.message;
            if (error?.response?.data instanceof Blob) {
                try {
                    msg = JSON.parse(await error.response.data.text())?.message;
                } catch (_) {
                    /* keep original message */
                }
            }
            message.error(msg || "Could not generate the PDF.");
        } finally {
            setDownloading(false);
        }
    }, [quizId, title]);

    return (
        <Modal
            open={open}
            onCancel={onClose}
            footer={null}
            closable={false}
            width={isMobile ? "100%" : "60%"}
            centered={!isMobile}
            className={`quiz-builder-preview-modal ${
                isMobile ? "quiz-builder-preview-modal--fullscreen" : ""
            }`}
        >
            <div className="quiz-builder-preview-toolbar">
                <div className="quiz-builder-preview-toolbar__title">
                    <FileTextOutlined className="quiz-builder-preview-toolbar__icon" />
                    <div className="quiz-builder-preview-toolbar__text">
                        <strong>{title}</strong>
                        {(totalQuestions > 0 || totalPoints > 0) && (
                            <span>
                                {totalQuestions} item
                                {totalQuestions === 1 ? "" : "s"}
                                {totalPoints > 0 && (
                                    <> · {totalPoints} pts</>
                                )}
                            </span>
                        )}
                    </div>
                </div>
                <div className="quiz-builder-preview-toolbar__actions">
                    <Tooltip title="Download this paper as a PDF">
                        <Button
                            type="primary"
                            icon={<DownloadOutlined />}
                            onClick={handleDownload}
                            loading={downloading}
                            disabled={!hasQuestions || !quizId}
                            className="quiz-builder-preview-toolbar__btn quiz-builder-preview-toolbar__btn--primary"
                        >
                            Download PDF
                        </Button>
                    </Tooltip>
                    <Tooltip title="Close preview">
                        <Button
                            icon={<CloseOutlined />}
                            onClick={onClose}
                            className="quiz-builder-preview-toolbar__btn"
                        >
                            Close
                        </Button>
                    </Tooltip>
                </div>
            </div>

            <div className="quiz-builder-paper-bg">
                <div className="quiz-builder-paper" ref={paperRef}>
                    <header className="quiz-builder-paper-header">
                        {institution && (
                            <div className="quiz-builder-paper-institution">
                                {institution}
                            </div>
                        )}
                        <h2>{title}</h2>
                        {subjectName && (
                            <div className="quiz-builder-paper-subject">
                                {subjectName}
                            </div>
                        )}

                        <div className="quiz-builder-paper-meta">
                            <p>
                                <strong>Name:</strong>
                                <span className="quiz-builder-paper-fill" />
                            </p>
                            <p>
                                <strong>Date:</strong>
                                <span className="quiz-builder-paper-fill" />
                            </p>
                            <p>
                                <strong>Section:</strong>
                                <span className="quiz-builder-paper-fill" />
                            </p>
                            <p className="quiz-builder-paper-meta-score">
                                <strong>Score:</strong>
                                <span className="quiz-builder-paper-fill quiz-builder-paper-fill--short" />
                                {totalPoints > 0 && (
                                    <em className="quiz-builder-paper-total">
                                        / {totalPoints}
                                    </em>
                                )}
                            </p>
                        </div>
                    </header>

                    <hr className="quiz-builder-paper-divider" />

                    {hasQuestions && (
                        <div className="quiz-builder-paper-general">
                            <strong>General Instructions:</strong> Read each
                            question carefully. Write your answers legibly in
                            the spaces provided. Erasures and alterations may
                            invalidate your answer.
                            {totalQuestions > 0 && (
                                <> ({totalQuestions} items
                                {totalPoints > 0 && (
                                    <>, {totalPoints} points</>
                                )}
                                )</>
                            )}
                        </div>
                    )}

                    {!hasQuestions ? (
                        <Empty description="No questions added yet." />
                    ) : (
                        sections.map((section, sectionIndex) => {
                            const sectionPoints = sumSectionPoints(section);
                            const sectionCount =
                                section.questions?.length || 0;

                            return (
                                <section
                                    key={section.id || sectionIndex}
                                    className="quiz-builder-paper-section"
                                >
                                    <h4>
                                        <span className="quiz-builder-paper-part-no">
                                            Part {toRoman(sectionIndex)}.
                                        </span>{" "}
                                        {section.title ||
                                            section.name ||
                                            `Section ${sectionIndex + 1}`}
                                        {(sectionCount > 0 ||
                                            sectionPoints > 0) && (
                                            <span className="quiz-builder-paper-part-points">
                                                {sectionCount} item
                                                {sectionCount === 1 ? "" : "s"}
                                                {sectionPoints > 0 && (
                                                    <> · {sectionPoints} pts</>
                                                )}
                                            </span>
                                        )}
                                    </h4>

                                    {section.instructions && (
                                        <p className="quiz-builder-paper-instructions">
                                            <em>Instructions:</em>{" "}
                                            {section.instructions}
                                        </p>
                                    )}

                                    {(section.questions || []).map((q, qIndex) => {
                                        const questionType =
                                            normalizeQuestionType(q.type);
                                        const options = parseQuestionOptions(
                                            q.options,
                                        );

                                        const visibleOptions =
                                            options.length > 0
                                                ? options
                                                : questionType === "true-false"
                                                  ? [
                                                        {
                                                            value: "true",
                                                            label: "True",
                                                        },
                                                        {
                                                            value: "false",
                                                            label: "False",
                                                        },
                                                    ]
                                                  : [];

                                        const questionImage =
                                            getQuestionImage(q);
                                        const points = getQuestionPoints(q);

                                        return (
                                            <article
                                                key={
                                                    q.instanceId ||
                                                    q.id ||
                                                    `${sectionIndex}-${qIndex}`
                                                }
                                                className="quiz-builder-paper-question"
                                            >
                                                <p className="quiz-builder-paper-question-text">
                                                    <strong>
                                                        {qIndex + 1}.{" "}
                                                        {getQuestionText(q)}
                                                    </strong>
                                                    {points > 0 && (
                                                        <span className="quiz-builder-paper-question-points">
                                                            ({points}{" "}
                                                            {points === 1
                                                                ? "pt"
                                                                : "pts"}
                                                            )
                                                        </span>
                                                    )}
                                                </p>

                                                {questionImage && (
                                                    <div className="quiz-builder-paper-question-image-wrap">
                                                        <Image
                                                            src={questionImage}
                                                            alt="Question"
                                                            className="quiz-builder-paper-question-image"
                                                            preview
                                                        />
                                                    </div>
                                                )}

                                                {visibleOptions.length > 0 && (
                                                    <ol className="quiz-builder-paper-options">
                                                        {visibleOptions.map(
                                                            (option) => (
                                                                <li
                                                                    key={
                                                                        option.value
                                                                    }
                                                                >
                                                                    <span
                                                                        className="quiz-builder-paper-option-bullet"
                                                                        aria-hidden="true"
                                                                    />
                                                                    <span className="quiz-builder-paper-option-text">
                                                                        {
                                                                            option.label
                                                                        }
                                                                    </span>
                                                                </li>
                                                            ),
                                                        )}
                                                    </ol>
                                                )}

                                                {questionType ===
                                                    "short-answer" && (
                                                    <div className="quiz-builder-answer-lines">
                                                        <div />
                                                        <div />
                                                        <div />
                                                    </div>
                                                )}

                                                {questionType ===
                                                    "fill-blanks" && (
                                                    <div className="quiz-builder-answer-lines quiz-builder-answer-lines--single">
                                                        <div />
                                                    </div>
                                                )}
                                            </article>
                                        );
                                    })}
                                </section>
                            );
                        })
                    )}

                    {hasQuestions && (
                        <footer className="quiz-builder-paper-footer">
                            <span>— End of Examination —</span>
                            <span className="quiz-builder-paper-footer-rule">
                                Good luck!
                            </span>
                        </footer>
                    )}
                </div>
            </div>
        </Modal>
    );
}
