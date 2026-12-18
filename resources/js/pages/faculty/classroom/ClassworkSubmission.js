import React, { useCallback, useMemo, useRef, useState } from "react";
import {
    Button,
    Card,
    Empty,
    Input,
    InputNumber,
    Space,
    Spin,
    Tag,
    Tooltip,
    Typography,
    message,
} from "antd";
import {
    ArrowLeftOutlined,
    CameraOutlined,
    CheckCircleOutlined,
    PrinterOutlined,
    SaveOutlined,
    ScanOutlined,
    SearchOutlined,
    StarOutlined,
    TeamOutlined,
} from "@ant-design/icons";
import { useHistory, useParams } from "react-router-dom";
import { useQueryClient } from "react-query";

import { Layout, HeaderTitle, Breadcrumb, UserAvatar } from "~/components";
import useClassroomStore from "~/states/classroomState";
import useStudentSubmission from "~/hooks/useStudentSubmission";
import axiosConfig from "~/utils/axiosConfig";
import { PROFILE } from "~/utils/constant";
import AnswerSheetScanModal from "./AnswerSheetScanModal";
import "~/assets/scss/ClassworkSubmission.scss";

const { Text, Title } = Typography;

const STATUS_TAG = {
    graded: { color: "green", label: "Checked" },
    returned: { color: "blue", label: "Returned" },
    submitted: { color: "gold", label: "Turned in" },
    assigned: { color: "default", label: "Not yet turned in" },
};

const ClassworkSubmission = () => {
    const { id: classId } = useParams();
    const history = useHistory();
    const queryClient = useQueryClient();

    const {
        addTopicClassworkScore,
        classwork_id,
        classwork_title,
        classwork_points,
    } = useClassroomStore();

    const {
        data: students,
        isLoading,
        refetch,
    } = useStudentSubmission(classwork_id);

    const [searchTerm, setSearchTerm] = useState("");
    const [drafts, setDrafts] = useState({});
    const [savingId, setSavingId] = useState(null);
    const [scanningId, setScanningId] = useState(null);
    const [sheetScanningId, setSheetScanningId] = useState(null);
    const [sheetPreview, setSheetPreview] = useState(null); // { row, scan }
    const [sheetSaving, setSheetSaving] = useState(false);
    const [downloadingSheet, setDownloadingSheet] = useState(false);
    const savingRef = useRef(null);
    const fileInputs = useRef({});
    const sheetInputs = useRef({});

    const goBack = useCallback(() => {
        if (classId) {
            history.push(`/classroom-details/${classId}?tab=classwork`);
            return;
        }
        history.goBack();
    }, [classId, history]);

    //new
   const rows = useMemo(() => {
    if (!Array.isArray(students)) return [];

    return students.map((item, index) => {
        const { fname, lname, mname, roll_number, lrn } = item.student || {};
        return {
            key: String(index),
            studentId: item.student?.id,
            rollNumber: roll_number || "",   // ✅ BAGO
            lrn: lrn || "",                  // ✅ BAGO
            name:
                `${lname || ""}, ${fname || ""}${mname ? ` ${mname}.` : ""}`.trim() ||
                "Unknown Student",
            image: item?.student?.user?.image || item?.student?.image || "",
            status: item?.score?.status || "assigned",
            score: item?.score?.score ?? null,
        };
    });
}, [students]);

    const visibleRows = useMemo(() => {
        const keyword = searchTerm.trim().toLowerCase();
        const list = keyword
            ? rows.filter((r) => r.name.toLowerCase().includes(keyword))
            : rows;
        return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }, [rows, searchTerm]);

    const checkedCount = rows.filter((r) => r.score !== null).length;

    const currentValue = (row) =>
        Object.prototype.hasOwnProperty.call(drafts, row.studentId)
            ? drafts[row.studentId]
            : row.score;

    const setDraft = (row, value) =>
        setDrafts((prev) => ({ ...prev, [row.studentId]: value }));

    const scanScore = async (row, file) => {
        if (!file) return;

        setScanningId(row.studentId);

        try {
            const form = new FormData();
            form.append("image", file);
            if (classwork_points) form.append("points", classwork_points);

            const { data } = await axiosConfig.post(
                "faculties/ocr-score",
                form,
                { headers: { "Content-Type": "multipart/form-data" } },
            );

            if (!data?.success || data.score === null) {
                message.warning(
                    data?.message || "No score found in that image.",
                );
                return;
            }

            setDraft(row, data.score);

            if (data.confidence === "high") {
                await saveScore(row, data.score);
                return;
            }

            message.info({
                content: `Read ${data.score}${
                    data.matched ? ` from "${data.matched}"` : ""
                } — check it, then Save.`,
                icon: <CameraOutlined style={{ color: "#faad14" }} />,
            });
        } catch (error) {
            message.error(
                error?.response?.data?.message ||
                    "Could not read that image. Try a sharper photo.",
            );
        } finally {
            setScanningId(null);
        }
    };

    const downloadAnswerSheet = async () => {
        setDownloadingSheet(true);
        try {
            const { data } = await axiosConfig.get(
                `faculties/answer-sheet/${classwork_id}`,
                { responseType: "blob" },
            );

            if (data?.type === "application/json") {
                const body = JSON.parse(await data.text());
                throw new Error(
                    body?.message || "Could not generate the answer sheet.",
                );
            }

            const url = URL.createObjectURL(data);
            const link = document.createElement("a");
            link.href = url;
            link.download = `answer-sheet-${classwork_title || classwork_id}.pdf`;
            link.click();
            URL.revokeObjectURL(url);
        } catch (error) {
            let msg = error.message;
            if (error?.response?.data instanceof Blob) {
                try {
                    msg = JSON.parse(await error.response.data.text())?.message;
                } catch (_) {
                }
            }
            message.error(msg || "Could not generate the answer sheet.");
        } finally {
            setDownloadingSheet(false);
        }
    };


    //new
  const scanAnswerSheet = async (row, files) => {
    const pages = Array.from(files || []).filter(Boolean);
    if (!pages.length) return;

    setSheetScanningId(row.studentId);
    try {
        const form = new FormData();
        if (pages.length === 1) {
            form.append("image", pages[0]);
        } else {
            pages.forEach((page) => form.append("images[]", page));
        }
        form.append("classwork_id", classwork_id);

        // ❌ AYAW I-APIL ANG DUHA KA LINYA SA UBOS para mo-gamit ang OCR sa papel:
        // form.append("roll_number", row.rollNumber);
        // form.append("lrn", row.lrn);

        // ✅ I-apil ang paper_code (optional) — mogana na ang slug/numeric match
        // form.append("paper_code", `AS-${classwork_id}`);

        const { data } = await axiosConfig.post(
            "faculties/answer-sheet-check",
            form,
            { headers: { "Content-Type": "multipart/form-data" } },
        );

        if (!data?.success) {
            throw new Error(data?.message || "Could not read the sheet.");
        }

        // ✅ STRICT CHECK: kung ang na-OCR nga student kay lahi sa napili nga row,
        // ipagawas ang error ug ayaw i-open ang modal/save!
        if (data?.student?.id && row.studentId && Number(data.student.id) !== Number(row.studentId)) {
            message.error(
                `Wrong paper! This sheet belongs to ${data.student.name} (Roll No ${data.student.roll_number}), but you selected ${row.name}.`
            );
            return;
        }

        setSheetPreview({ row, scan: data });
    } catch (error) {
        message.error(
            error?.response?.data?.message ||
                error.message ||
                "Could not read that photo. Retake it with all four corner squares visible.",
        );
    } finally {
        setSheetScanningId(null);
    }
};


const saveSheetScore = async (total, rollNumber, lrn) => {
    if (!sheetPreview) return;

    const selected = sheetPreview.row;

    // ✅ STRICT CHECK: kung ang gi-type nga Roll No/LRN sa modal kay lahi sa napili nga student row
    if (
        (rollNumber && rollNumber !== selected.rollNumber) ||
        (lrn && lrn !== selected.lrn)
    ) {
        message.error(
            `Wrong student! This paper belongs to Roll No ${rollNumber || "—"} / LRN ${lrn || "—"}, but you selected ${selected.name} (Roll No ${selected.rollNumber}).`
        );
        return;
    }

    setSheetSaving(true);
    try {
        await saveScore(sheetPreview.row, total);
        setSheetPreview(null);
    } finally {
        setSheetSaving(false);
    }
};
    // const saveSheetScore = async (total) => {
    //     if (!sheetPreview) return;
    //     setSheetSaving(true);
    //     try {
    //         await saveScore(sheetPreview.row, total);
    //         setSheetPreview(null);
    //     } finally {
    //         setSheetSaving(false);
    //     }
    // };

    const saveScore = async (row, overrideValue) => {
        const typed =
            overrideValue !== undefined ? overrideValue : currentValue(row);

        if (typed === null || typed === undefined || typed === "") return;
        if (Number(typed) === Number(row.score)) return;
        if (savingRef.current === row.studentId) return;

        savingRef.current = row.studentId;
        setSavingId(row.studentId);

        try {
            const response = await addTopicClassworkScore({
                student_id: row.studentId,
                classwork_id,
                scores: typed,
            });

            if (response?.error) throw new Error(response.message);

            if (response?.status === 200) {
                await refetch();
                queryClient.invalidateQueries("classwork-gradesheet-data", {
                    refetchInactive: true,
                });
                queryClient.invalidateQueries("classroom-classwork-list", {
                    refetchInactive: true,
                });
                setDrafts((prev) => {
                    const next = { ...prev };
                    delete next[row.studentId];
                    return next;
                });
                message.success({
                    content: `Saved ${typed} for ${row.name}`,
                    icon: <CheckCircleOutlined style={{ color: "#52c41a" }} />,
                });
            }
        } catch (error) {
            message.error(error.message || "Could not save the score");
        } finally {
            savingRef.current = null;
            setSavingId(null);
        }
    };

    if (!classwork_id) {
        return (
            <Layout
                breadcrumb={Breadcrumb.Faculty(["Classroom", "Student Work"])}
            >
                <HeaderTitle />
                <div className="cs-page global-page-background">
                    <Card className="cs-page__card">
                        <Empty description="Open an activity from the Classwork tab to see student work.">
                            <Button
                                type="primary"
                                icon={<ArrowLeftOutlined />}
                                onClick={goBack}
                            >
                                Back to Classwork
                            </Button>
                        </Empty>
                    </Card>
                </div>
            </Layout>
        );
    }

    return (
        <Layout breadcrumb={Breadcrumb.Faculty(["Classroom", "Student Work"])}>
            <HeaderTitle />
            <div className="cs-page global-page-background">
                <Card className="cs-page__card">
                    <div className="cs-page__head">
                        <Button
                            icon={<ArrowLeftOutlined />}
                            onClick={goBack}
                            className="cs-page__back"
                        >
                            Back
                        </Button>

                        <div className="cs-page__headings">
                            <Title level={4} className="cs-page__title">
                                {classwork_title || "Activity"}
                            </Title>
                            <Space size={8} wrap>
                                <Tag icon={<StarOutlined />}>
                                    {classwork_points || 0} pts
                                </Tag>
                                <Tag icon={<TeamOutlined />}>
                                    {rows.length} learner
                                    {rows.length === 1 ? "" : "s"}
                                </Tag>
                                <Tag
                                    icon={<CheckCircleOutlined />}
                                    color={
                                        rows.length > 0 &&
                                        checkedCount === rows.length
                                            ? "green"
                                            : "default"
                                    }
                                >
                                    {checkedCount}/{rows.length} checked
                                </Tag>
                            </Space>
                        </div>

                        <Space>
                            <Tooltip title="Print a bubble answer sheet for this activity (needs a linked quiz)">
                                <Button
                                    icon={<PrinterOutlined />}
                                    loading={downloadingSheet}
                                    onClick={downloadAnswerSheet}
                                >
                                    Answer Sheet
                                </Button>
                            </Tooltip>
                            <Input
                                allowClear
                                prefix={<SearchOutlined />}
                                placeholder="Search learner…"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="cs-page__search"
                            />
                        </Space>
                    </div>

                    {isLoading ? (
                        <div className="page-spinner">
                            <Spin size="large" tip="Loading student work…" />
                        </div>
                    ) : visibleRows.length === 0 ? (
                        <Empty description="No learners to show" />
                    ) : (
                        <div className="cs-list">
                            {visibleRows.map((row) => {
                                const tag =
                                    STATUS_TAG[row.status] ||
                                    STATUS_TAG.assigned;
                                const typed = currentValue(row);
                                const dirty =
                                    typed !== null &&
                                    typed !== "" &&
                                    Number(typed) !== Number(row.score);

                                return (
                                    <div className="cs-list__row" key={row.key}>
                                        <UserAvatar
                                            imageUrl={
                                                row.image
                                                    ? `${PROFILE}${row.image}`
                                                    : null
                                            }
                                        />

                                        <div className="cs-list__who">
                                            <Text
                                                strong
                                                className="cs-list__name"
                                            >
                                                {row.name}
                                            </Text>
                                            <Tag
                                                color={tag.color}
                                                className="cs-list__status"
                                            >
                                                {tag.label}
                                            </Tag>
                                        </div>

                                        <div className="cs-list__score">
                                            <InputNumber
                                                min={0}
                                                max={
                                                    Number(classwork_points) ||
                                                    100
                                                }
                                                value={typed}
                                                placeholder="—"
                                                disabled={
                                                    savingId === row.studentId
                                                }
                                                onChange={(v) =>
                                                    setDraft(row, v)
                                                }
                                                onPressEnter={() =>
                                                    saveScore(row)
                                                }
                                                onBlur={() => saveScore(row)}
                                                className="cs-list__score-input"
                                            />
                                            <span className="cs-list__score-total">
                                                / {classwork_points || 0}
                                            </span>

                                            <input
                                                type="file"
                                                accept="image/*"
                                                capture="environment"
                                                style={{ display: "none" }}
                                                ref={(el) => {
                                                    fileInputs.current[
                                                        row.studentId
                                                    ] = el;
                                                }}
                                                onChange={(e) => {
                                                    const file =
                                                        e.target.files?.[0];
                                                    e.target.value = "";
                                                    scanScore(row, file);
                                                }}
                                            />
                                            <Tooltip title="Scan score from a photo of the paper">
                                                <Button
                                                    icon={<CameraOutlined />}
                                                    loading={
                                                        scanningId ===
                                                        row.studentId
                                                    }
                                                    onClick={() =>
                                                        fileInputs.current[
                                                            row.studentId
                                                        ]?.click()
                                                    }
                                                />
                                            </Tooltip>

                                            <input
                                                type="file"
                                                accept="image/*"
                                                multiple
                                                style={{ display: "none" }}
                                                ref={(el) => {
                                                    sheetInputs.current[
                                                        row.studentId
                                                    ] = el;
                                                }}
                                                onChange={(e) => {
                                                    const files = Array.from(
                                                        e.target.files || [],
                                                    );
                                                    e.target.value = "";
                                                    scanAnswerSheet(row, files);
                                                }}
                                            />
                                            <Tooltip title="Check answer sheet or quiz paper from photos — pick every page in order; preview before saving">
                                                <Button
                                                    icon={<ScanOutlined />}
                                                    loading={
                                                        sheetScanningId ===
                                                        row.studentId
                                                    }
                                                    onClick={() =>
                                                        sheetInputs.current[
                                                            row.studentId
                                                        ]?.click()
                                                    }
                                                />
                                            </Tooltip>

                                            <Button
                                                type={
                                                    dirty ? "primary" : "default"
                                                }
                                                icon={<SaveOutlined />}
                                                loading={
                                                    savingId === row.studentId
                                                }
                                                disabled={!dirty}
                                                onClick={() => saveScore(row)}
                                            >
                                                Save
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </Card>
            </div>

            <AnswerSheetScanModal
                visible={!!sheetPreview}
                studentName={sheetPreview?.row?.name}
                scan={sheetPreview?.scan}
                saving={sheetSaving}
                onCancel={() => setSheetPreview(null)}
                onSave={saveSheetScore}
            />
        </Layout>
    );
};

export default React.memo(ClassworkSubmission);
