import React, { useMemo, useState } from "react";
import {
    Alert,
    Button,
    Drawer,
    Input,
    Modal,
    Popconfirm,
    Skeleton,
    Tag,
    Typography,
    Upload,
    message,
} from "antd";
import {
    CalendarOutlined,
    CheckCircleFilled,
    DeleteOutlined,
    DownloadOutlined,
    FileImageOutlined,
    FileOutlined,
    FilePdfOutlined,
    FileTextOutlined,
    FileWordOutlined,
    LinkOutlined,
    PaperClipOutlined,
    PlusOutlined,
    SendOutlined,
    StarOutlined,
    TrophyOutlined,
    UploadOutlined,
} from "@ant-design/icons";
import { useQuery, useQueryClient } from "react-query";
import dayjs from "dayjs";

import { getStorage } from "~/utils/helper";
import useClassroomStore from "~/states/classroomState";
import axiosConfig from "~/utils/axiosConfig";
import { CLASSWORK_ATTACHMENT, API_BASE } from "~/utils/constant";
import "./StudentWork.scss";

const { Text, Title, Paragraph } = Typography;

const TYPE_LABEL = {
    "written-work": { label: "Written Work", color: "blue" },
    "performance-task": { label: "Performance Task", color: "purple" },
    assignment: { label: "Assignment", color: "blue" },
    quiz: { label: "Quiz", color: "purple" },
    exam: { label: "Exam", color: "magenta" },
    activity: { label: "Activity", color: "cyan" },
    project: { label: "Project", color: "geekblue" },
};

const STATUS_META = {
    assigned: { label: "Assigned", color: "default" },
    "turned-in": { label: "Turned in", color: "gold" },
    turned_in: { label: "Turned in", color: "gold" },
    submitted: { label: "Turned in", color: "gold" },
    graded: { label: "Checked", color: "green" },
    returned: { label: "Returned", color: "blue" },
};

const FILE_ICONS = {
    pdf: <FilePdfOutlined />,
    doc: <FileWordOutlined />,
    docx: <FileWordOutlined />,
    jpg: <FileImageOutlined />,
    jpeg: <FileImageOutlined />,
    png: <FileImageOutlined />,
};

const dueMeta = (dueDate) => {
    if (!dueDate) return { text: "No due date", tone: "muted" };
    const due = dayjs(dueDate);
    const diff = due.startOf("day").diff(dayjs().startOf("day"), "day");
    if (diff < 0)
        return { text: `Was due ${due.format("MMM D")}`, tone: "danger" };
    if (diff === 0) return { text: "Due today", tone: "warning" };
    if (diff === 1) return { text: "Due tomorrow", tone: "warning" };
    return { text: `Due ${due.format("ddd, MMM D")}`, tone: "muted" };
};

const fetchMyWork = async (slug) => {
    const { data } = await axiosConfig.get(`classworks-submission/${slug}`);
    return data || {};
};

const StudentWork = () => {
    const queryClient = useQueryClient();
    const {
        studentSubmission,
        setField,
        classwork_id,
        classwork_title,
        classwork_points,
        classwork_due,
        classwork_type,
        instructions,
    } = useClassroomStore();

    const [link, setLink] = useState("");
    const [addingLink, setAddingLink] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [turningIn, setTurningIn] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [answerSheetFile, setAnswerSheetFile] = useState(null);

    const { data, isFetching, refetch } = useQuery(
        ["my-classwork-submission", classwork_id],
        () => fetchMyWork(classwork_id),
        { enabled: !!classwork_id && studentSubmission },
    );

    const submissions = useMemo(
        () =>
            (Array.isArray(data?.submissions) ? data.submissions : []).filter(
                Boolean,
            ),
        [data],
    );
    const attachments = submissions.filter((s) => s?.type !== "quiz");
    const quizItem = submissions.find((s) => s?.type === "quiz");

    const status = data?.score?.status || "assigned";
    const statusTag = STATUS_META[status] || STATUS_META.assigned;
    const isGraded = status === "graded";
    const isTurnedIn = ["turned-in", "turned_in", "submitted"].includes(status);
    const canEdit = !isGraded && !isTurnedIn;
    const due = dueMeta(classwork_due);
    const typeTag = TYPE_LABEL[(classwork_type || "").toLowerCase()];

    const close = () => setField("studentSubmission", false);

    const refreshBoards = () => {
        refetch();
        queryClient.invalidateQueries("classroom-classwork-list", {
            refetchInactive: true,
        });
        queryClient.invalidateQueries("student-due-work", {
            refetchInactive: true,
        });
    };

    const addLink = async () => {
        const url = link.trim();
        if (!url) return;
        if (!/^https?:\/\//i.test(url)) {
            message.warning("Enter a full link starting with http:// or https://");
            return;
        }
        setAddingLink(true);
        try {
            const { data: res } = await axiosConfig.post(
                "store-student-work-link",
                { classwork_id, type: "link", link: url },
            );
            if (res?.success === false) {
                throw new Error(res?.message || "Could not attach the link.");
            }
            if (res?.warning) message.warning(res.warning);
            else message.success("Link attached!");
            setLink("");
            refreshBoards();
        } catch (error) {
            if (!error?.response) {
                message.error(error.message || "Could not attach the link.");
            }
        } finally {
            setAddingLink(false);
        }
    };

    const uploadFile = async (file) => {
        setUploading(true);
        try {
            const form = new FormData();
            form.append("classwork_id", classwork_id);
            form.append("file", file);
            const { data: res } = await axiosConfig.post(
                "store-student-submission",
                form,
                { headers: { "Content-Type": "multipart/form-data" } },
            );
            if (res?.success === false) {
                throw new Error(res?.message || "Upload failed.");
            }
            if (res?.warning) message.warning(res.warning);
            else message.success("File attached!");
            refreshBoards();
        } catch (error) {
            if (!error?.response) {
                message.error(error.message || "Upload failed.");
            }
        } finally {
            setUploading(false);
        }
        return false;
    };

    const removeWork = async (item) => {
        setDeletingId(item.id);
        try {
            await axiosConfig.post("delete-student-work", { id: item.id });
            message.success("Attachment removed.");
            refreshBoards();
        } catch (_) {
        } finally {
            setDeletingId(null);
        }
    };

    // ✅ Attach shaded answer sheet (dili pa mo-submit dayon)
    const uploadAnswerSheet = (file) => {
        setAnswerSheetFile(file);
        message.success(`Attached: ${file.name} — click Turn In to submit.`);
        return false;
    };

    const turnIn = () => {
        Modal.confirm({
            title: "Turn in your work?",
            content:
                attachments.length === 0 && !answerSheetFile
                    ? "You have not attached any file, link, or answer sheet yet. Turn in anyway?"
                    : `Your teacher will see your submission.`,
            okText: "Turn In",
            centered: true,
            onOk: async () => {
                setTurningIn(true);
                try {
                    const form = new FormData();
                    form.append("classwork_id", classwork_id);
                    if (answerSheetFile) {
                        form.append("image", answerSheetFile);
                    }

                    const { data: res } = await axiosConfig.post(
                        "student-turn-in",
                        form,
                        { headers: { "Content-Type": "multipart/form-data" } },
                    );

                    if (res?.success === false) {
                        throw new Error(res?.message || "Could not turn in.");
                    }

                    message.success(
                        res?.max
                            ? `Turned in! Auto-scored: ${res.score}/${res.max}`
                            : "Work turned in! 🎉",
                    );
                    setAnswerSheetFile(null);
                    refreshBoards();
                } catch (error) {
                    message.error(
                        error?.response?.data?.message ||
                            error.message ||
                            "Could not turn in.",
                    );
                } finally {
                    setTurningIn(false);
                }
            },
        });
    };

    return (
        <Drawer
            placement="bottom"
            height="92%"
            open={studentSubmission}
            onClose={close}
            closable={false}
            rootClassName="student-work-sheet"
            styles={{ body: { padding: 0 } }}
        >
            <div className="sw">
                <div className="sw__handle-row" onClick={close}>
                    <span className="sw__handle" />
                </div>

                <div className="sw__scroll">
                    <header className="sw__head">
                        <div className="sw__chips">
                            {typeTag && (
                                <Tag color={typeTag.color}>{typeTag.label}</Tag>
                            )}
                            <Tag color={statusTag.color}>{statusTag.label}</Tag>
                        </div>
                        <Title level={4} className="sw__title">
                            {classwork_title || "Activity"}
                        </Title>
                        <div className="sw__meta">
                            <span className="sw__meta-item">
                                <StarOutlined /> {classwork_points || 0} pts
                            </span>
                            <span
                                className={`sw__meta-item sw__meta-item--${due.tone}`}
                            >
                                <CalendarOutlined /> {due.text}
                            </span>
                        </div>
                    </header>

                    {isGraded && (
                        <div className="sw__score-card">
                            <TrophyOutlined />
                            <div>
                                <strong>
                                    {data?.score?.score ?? "—"} /{" "}
                                    {classwork_points || 0}
                                </strong>
                                <span>Your score</span>
                            </div>
                        </div>
                    )}

                    {status === "returned" && (
                        <Alert
                            type="info"
                            showIcon
                            className="sw__alert"
                            message="Returned by your teacher"
                            description={
                                data?.return_comment ||
                                "Review your work, fix it, and turn it in again."
                            }
                        />
                    )}

                    <section className="sw__section">
                        <Text strong className="sw__section-title">
                            <FileTextOutlined /> Instructions
                        </Text>
                        {instructions ? (
                            <Paragraph className="sw__instructions">
                                {instructions}
                            </Paragraph>
                        ) : (
                            <Text type="secondary">
                                No instructions — check with your teacher.
                            </Text>
                        )}
                    </section>

                    {quizItem && (
                        <section className="sw__section">
                            <Text strong className="sw__section-title">
                                <CheckCircleFilled /> Activity File
                            </Text>

                            {/* ✅ Download Answer Sheet lang dinhi */}
                            {data?.has_answer_sheet && (
                                <Button
                                    type="primary"
                                    icon={<DownloadOutlined />}
                                    block
                                    style={{ marginTop: 12 }}
                                    onClick={async () => {
                                        try {
                                            const res = await axiosConfig.get(
                                                `faculties/answer-sheet/${classwork_id}`,
                                                { responseType: "blob" },
                                            );

                                            const blob = new Blob([res.data], {
                                                type: "application/pdf",
                                            });
                                            const url = URL.createObjectURL(blob);
                                            const a = document.createElement("a");
                                            a.href = url;
                                            a.download = `answer-sheet-${classwork_id}.pdf`;
                                            document.body.appendChild(a);
                                            a.click();
                                            a.remove();
                                            URL.revokeObjectURL(url);

                                            message.success("Answer sheet downloaded!");
                                        } catch (err) {
                                            console.error("Download failed:", err);
                                            message.error(
                                                err?.response?.status === 403
                                                    ? "You don't have access to this answer sheet."
                                                    : "Could not download answer sheet.",
                                            );
                                        }
                                    }}
                                >
                                    Download Answer Sheet
                                </Button>
                            )}
                        </section>
                    )}

                    <section className="sw__section">
                        <Text strong className="sw__section-title">
                            <PaperClipOutlined /> My Work
                            {(attachments.length > 0 || answerSheetFile) && (
                                <span className="sw__count">
                                    {attachments.length + (answerSheetFile ? 1 : 0)}
                                </span>
                            )}
                        </Text>

                        {isFetching && !data ? (
                            <Skeleton active paragraph={{ rows: 2 }} />
                        ) : attachments.length || answerSheetFile ? (
                            <div className="sw__files">
                                {/* ✅ Attached Shaded Answer Sheet dinhi na */}
                                {answerSheetFile && (
                                    <div className="sw__file" key="answer-sheet-file">
                                        <span className="sw__file-icon">
                                            <FileImageOutlined />
                                        </span>
                                        <span
                                            className="sw__file-name"
                                            style={{ flex: 1 }}
                                        >
                                            {answerSheetFile.name}
                                        </span>
                                        {canEdit && (
                                            <Button
                                                type="text"
                                                danger
                                                size="small"
                                                icon={<DeleteOutlined />}
                                                onClick={() => setAnswerSheetFile(null)}
                                            />
                                        )}
                                    </div>
                                )}

                                {attachments.map((item) => {
                                    const isLink = item.type === "link";
                                    const href = isLink
                                        ? item.file_link
                                        : `${CLASSWORK_ATTACHMENT}${item.file_link}`;
                                    return (
                                        <div className="sw__file" key={item.id}>
                                            <span className="sw__file-icon">
                                                {isLink ? (
                                                    <LinkOutlined />
                                                ) : (
                                                    FILE_ICONS[
                                                        (item.ext || "").toLowerCase()
                                                    ] || <FileOutlined />
                                                )}
                                            </span>
                                            <a
                                                href={href}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="sw__file-name"
                                            >
                                                {item.file_link}
                                            </a>
                                            {canEdit && (
                                                <Popconfirm
                                                    title="Remove this attachment?"
                                                    onConfirm={() => removeWork(item)}
                                                >
                                                    <Button
                                                        type="text"
                                                        danger
                                                        size="small"
                                                        icon={<DeleteOutlined />}
                                                        loading={deletingId === item.id}
                                                    />
                                                </Popconfirm>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <Text type="secondary">
                                Nothing attached yet — add a file or a link below.
                            </Text>
                        )}

                        {/* ✅ Status indicator sa My Work */}
                        {answerSheetFile && (
                            <Text
                                type="secondary"
                                style={{ display: "block", marginTop: 6 }}
                            >
                                ✅ Attached: {answerSheetFile.name} — click Turn In to
                                submit.
                            </Text>
                        )}

                        {canEdit && (
                            <div className="sw__attach">
                                {/* ✅ Attach Shaded Answer Sheet dinhi na (sa Upload File spot) */}
                                {data?.has_answer_sheet && (
                                    <Upload
                                        showUploadList={false}
                                        accept="image/*"
                                        beforeUpload={uploadAnswerSheet}
                                    >
                                         <Button
                                        block
                                        icon={<UploadOutlined />}
                                        loading={uploading}
                                        className="sw__attach-btn"
                                    >
                                        Upload File
                                    </Button>
                                    </Upload>
                                )}

                                <Upload
                                    showUploadList={false}
                                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                    beforeUpload={uploadFile}
                                    disabled={uploading}
                                >
                                    {/* <Button
                                        block
                                        icon={<UploadOutlined />}
                                        loading={uploading}
                                        className="sw__attach-btn"
                                    >
                                        Upload File
                                    </Button> */}
                                </Upload>

                                <div className="sw__link-row">
                                    <Input
                                        prefix={<LinkOutlined />}
                                        placeholder="Paste a link (Google Drive, Docs…)"
                                        value={link}
                                        onChange={(e) => setLink(e.target.value)}
                                        onPressEnter={addLink}
                                    />
                                    <Button
                                        type="primary"
                                        ghost
                                        icon={<PlusOutlined />}
                                        loading={addingLink}
                                        disabled={!link.trim()}
                                        onClick={addLink}
                                    />
                                </div>
                            </div>
                        )}
                    </section>
                </div>

                <footer className="sw__footer">
                    {isGraded ? (
                        <div className="sw__done-note">
                            <CheckCircleFilled /> Checked by your teacher — score{" "}
                            {data?.score?.score ?? "—"}/{classwork_points || 0}
                        </div>
                    ) : isTurnedIn ? (
                        <div className="sw__done-note sw__done-note--waiting">
                            <CheckCircleFilled /> Turned in — waiting for your teacher
                            to check it
                        </div>
                    ) : (
                        <Button
                            type="primary"
                            size="large"
                            block
                            icon={<SendOutlined />}
                            loading={turningIn}
                            onClick={turnIn}
                        >
                            Turn In
                        </Button>
                    )}
                </footer>
            </div>
        </Drawer>
    );
};

export default StudentWork;