import React, { useCallback, useMemo, useRef, useState } from "react";
import {
    Spin,
    Alert,
    Button,
    Card,
    Col,
    Empty,
    Input,
    Modal,
    Row,
    Segmented,
    Space,
    Tag,
    Tooltip,
    Typography,
    message,
} from "antd";
import {
    DownloadOutlined,
    LinkOutlined,
    SendOutlined,
    SearchOutlined,
} from "@ant-design/icons";
import { useParams } from "react-router-dom";
import { useQueryClient } from "react-query";

import axiosConfig from "~/utils/axiosConfig";
import useGradeSheet from "~/hooks/useGradeSheet";
import useClassRoomSettings from "~/hooks/useClassRoomSettings";
import { CLASS_WORK_TYPES, DEFAULT_WEIGHTS, QUARTERS } from "~/utils/constant";
import {
    descriptor,
    finalGrade as computeFinalGrade,
    gradeColor,
    quarterlyGrade,
    remarks as computeRemarks,
} from "~/utils/grade";
import { getStorage } from "~/utils/helper";
import "~/assets/scss/ClassRecord.scss";

const { Title, Text, Paragraph } = Typography;

/**
 * The DepEd Class Record.
 *
 * Layout follows the official form: one block of columns per component
 * (Written Works / Performance Tasks / Quarterly Assessment), each listing the
 * individual classwork scores, then Total, PS (Percentage Score) and WS
 * (Weighted Score) — ending in the Initial Grade and the transmuted
 * Quarterly Grade.
 *
 * Attendance is deliberately absent: DepEd does not fold it into the grade.
 */

/** Blank component totals, so an empty quarter still renders a full row. */
const EMPTY_COMPONENT = { earned: 0, total: 0 };

const ScoreCell = ({ value, highest }) => {
    const isBlank = value === null || value === undefined || value === "";
    const ratio = highest > 0 && !isBlank ? Number(value) / Number(highest) : null;

    return (
        <td
            className={`cr-cell cr-cell--score${isBlank ? " is-blank" : ""}`}
            // A score below half the item's points is worth spotting at a glance.
            data-low={ratio !== null && ratio < 0.5 ? "true" : undefined}
        >
            {isBlank ? "–" : value}
        </td>
    );
};

const GradeCell = ({ value, strong = false }) => {
    const blank = value === null || value === undefined || isNaN(value);

    return (
        <td
            className={`cr-cell cr-cell--grade${strong ? " is-strong" : ""}`}
            style={blank ? undefined : { color: gradeColor(value) }}
        >
            {blank ? "–" : value}
        </td>
    );
};

const ClassRecordTab = () => {
    const { id } = useParams();
    const queryClient = useQueryClient();
    const role = getStorage("userRole");
    const isFaculty = role === "faculty";

    const { data: sheet, isLoading, isFetching } = useGradeSheet(id);
    const { data: classroom } = useClassRoomSettings(id);

    const [activeQuarter, setActiveQuarter] = useState("first");
    const [search, setSearch] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [shareLink, setShareLink] = useState(null);
    const tableWrapRef = useRef(null);

    const weights = sheet?.weights || DEFAULT_WEIGHTS;
    const rows = useMemo(() => sheet?.student_with_grades || [], [sheet]);

    // Per-quarter academic record status
const currentRecord  = sheet?.academic_records?.[activeQuarter];
const academicStatus = currentRecord?.status; // pending / approved / declined / undefined

const isLocked = academicStatus === "approved" || academicStatus === "pending";

const submitLabel =
    academicStatus === "approved" ? "Approved" :
    academicStatus === "pending"  ? "Pending Review" :
    academicStatus === "declined" ? "Resubmit Grades" :
    "Submit Grades";

    /** The classwork columns for the quarter on screen, keyed by component. */
    const columns = useMemo(() => {
        const byQuarter = sheet?.classwork?.[activeQuarter] || {};

        return CLASS_WORK_TYPES.map((type) => ({
            ...type,
            items: byQuarter[type.key] || [],
            weight: weights[type.weightKey] ?? DEFAULT_WEIGHTS[type.weightKey],
        }));
    }, [sheet, activeQuarter, weights]);

    /**
     * Highest Possible Score per component — the sum of every item's points.
     * Shown as its own row, exactly as on the paper form.
     */
    const highestPossible = useMemo(
        () =>
            columns.reduce((acc, column) => {
                acc[column.weightKey] = column.items.reduce(
                    (sum, item) => sum + Number(item.points_possible || 0),
                    0,
                );
                return acc;
            }, {}),
        [columns],
    );

    const visibleRows = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        if (!keyword) return rows;

        return rows.filter(
            (row) =>
                row.studentName?.toLowerCase().includes(keyword) ||
                String(row.lrn || "").includes(keyword),
        );
    }, [rows, search]);

    /** Class averages for the quarter on screen and for the year. */
    const summary = useMemo(() => {
        const quarterGrades = rows
            .map((row) => row.quarters?.[activeQuarter]?.quarterlyGrade)
            .filter((g) => g !== null && g !== undefined);

        const finals = rows
            .map((row) => row.finalGradeScore)
            .filter((g) => g !== null && g !== undefined);

        const average = (list) =>
            list.length
                ? Math.round(list.reduce((sum, g) => sum + Number(g), 0) / list.length)
                : null;

        return {
            graded: quarterGrades.length,
            quarterAverage: average(quarterGrades),
            finalAverage: average(finals),
            passing: finals.filter((g) => Number(g) >= 75).length,
            failing: finals.filter((g) => Number(g) < 75).length,
        };
    }, [rows, activeQuarter]);

    const handleExport = useCallback(async () => {
        try {
            const response = await axiosConfig.get(
                `faculties/gradebook-export/${id}`,
                { responseType: "blob" },
            );

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `class-record-${id}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            message.error("Could not export the class record.");
        }
    }, [id]);

    const handleShare = useCallback(async () => {
        try {
            const { data } = await axiosConfig.post(
                `faculties/grade-sheet/share/${classroom?.id}`,
                { expires_in: 7 },
            );
            const url = `${window.location.origin}/class-record/share/${data.token}`;
            setShareLink(url);
            navigator.clipboard?.writeText(url);
            message.success("Share link copied — it expires in 7 days.");
        } catch (error) {
            message.error("Could not create a share link.");
        }
    }, [classroom]);

    const handleSubmit = useCallback(() => {
        // Submitting locks the class, so make the incomplete rows explicit
        // rather than letting a half-finished record through.
        const incomplete = rows.filter((row) => row.finalGradeScore === null);

        Modal.confirm({
            title: "Submit grades for approval?",
            width: 520,
            content: (
                <div>
                    <Paragraph>
                        The class record will be locked and sent to the school
                        admin for approval. Learners see their grades only once
                        it is approved.
                    </Paragraph>
                    {incomplete.length > 0 && (
                        <Alert
                            type="warning"
                            showIcon
                            message={`${incomplete.length} learner(s) have no final grade yet`}
                            description="They will be submitted without a grade."
                        />
                    )}
                </div>
            ),
            okText: "Submit",
            onOk: async () => {
                setSubmitting(true);
                try {
                    await axiosConfig.post("faculties/store-academic-records", {
                        id: id,
                        quarter: activeQuarter,
                        grades: rows.map((row) => ({
                            sid: row.sid,
                            q1Grade: row.q1GradeScore,
                            q2Grade: row.q2GradeScore,
                            q3Grade: row.q3GradeScore,
                            finalGrade: row.finalGradeScore,
                        })),
                    });
                    queryClient.invalidateQueries("classwork-gradesheet-data", { refetchInactive: true });
                    queryClient.invalidateQueries("classroom-settings", { refetchInactive: true });
                    message.success("Grades submitted for approval.");
                } catch (error) {
                    message.error(
                        error?.response?.data?.message ||
                            "Could not submit the grades.",
                    );
                } finally {
                    setSubmitting(false);
                }
            },
        });
    }, [rows, id, activeQuarter, queryClient]);
 
    if (isLoading) {
        return (
            <Card className="cr-card">
                <div className="page-spinner">
                    <Spin size="large" tip="Loading class record…" />
                </div>
            </Card>
        );
    }

    const hasColumns = columns.some((column) => column.items.length > 0);

    return (
        <div className="class-record">
            <Card className="cr-card cr-card--head">
                <Row gutter={[16, 16]} align="middle" justify="space-between">
                    <Col xs={24} lg={12}>
                        <Title level={4} className="cr-title">
                            Class Record
                        </Title>
                        <Text type="secondary">
                            {classroom?.subject?.subject_name || "Learning area"}
                            {classroom?.section?.name
                                ? ` · ${classroom.section.name}`
                                : ""}
                        </Text>
                        <div className="cr-weights">
                            {CLASS_WORK_TYPES.map((type) => (
                                <Tag key={type.key} className={type.colorClass}>
                                    {type.value} —{" "}
                                    {weights[type.weightKey] ??
                                        DEFAULT_WEIGHTS[type.weightKey]}
                                    %
                                </Tag>
                            ))}
                        </div>
                    </Col>

                    <Col xs={24} lg={12} className="cr-actions">
                        <Space wrap>
                            <Input
                                allowClear
                                prefix={<SearchOutlined />}
                                placeholder="Search learner or LRN"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                style={{ width: 220 }}
                            />
                            <Button
                                icon={<DownloadOutlined />}
                                onClick={handleExport}
                            >
                                Export
                            </Button>
                            {isFaculty && (
                                <>
                                    <Button
                                        icon={<LinkOutlined />}
                                        onClick={handleShare}
                                    >
                                        Share
                                    </Button>
                                    <Button
                                        type="primary"
                                        icon={<SendOutlined />}
                                        loading={submitting}
                                        onClick={handleSubmit}
                                      disabled={isLocked}  // ge alisan nkog Per-quarter 
                                    >
                                   {submitLabel}
                                    </Button>
                                </>
                            )}
                        </Space>
                    </Col>
                </Row>

                {shareLink && (
                    <Alert
                        className="cr-share"
                        type="info"
                        showIcon
                        closable
                        onClose={() => setShareLink(null)}
                        message="Share link (valid for 7 days)"
                        description={<code>{shareLink}</code>}
                    />
                )}
            </Card>

            <Card className="cr-card">
                <div className="cr-toolbar">
                    <Segmented
                        value={activeQuarter}
                        onChange={setActiveQuarter}
                        options={QUARTERS.map((q) => ({
                            label: q.value,
                            value: q.key,
                        }))}
                    />

                    <Space size={16} className="cr-summary" wrap>
                        <span>
                            <Text type="secondary">Graded </Text>
                            <strong>
                                {summary.graded}/{rows.length}
                            </strong>
                        </span>
                        <span>
                            <Text type="secondary">Quarter average </Text>
                            <strong
                                style={{
                                    color: gradeColor(summary.quarterAverage),
                                }}
                            >
                                {summary.quarterAverage ?? "–"}
                            </strong>
                        </span>
                        <span>
                            <Text type="secondary">Passing </Text>
                            <strong>{summary.passing}</strong>
                        </span>
                        <span>
                            <Text type="secondary">Needs help </Text>
                            <strong>{summary.failing}</strong>
                        </span>
                    </Space>
                </div>

                {!hasColumns ? (
                    <Empty
                        className="cr-empty"
                        description={`No published classwork in the ${
                            QUARTERS.find((q) => q.key === activeQuarter)?.value
                        } yet.`}
                    />
                ) : (
                    <div className="cr-table-wrap" ref={tableWrapRef}>
                        <table className="cr-table">
                            <thead>
                                {/* Component band: Written Works (40%) … */}
                                <tr>
                                    <th
                                        className="cr-sticky cr-th--name"
                                        rowSpan={3}
                                    >
                                        LEARNERS' NAMES
                                    </th>
                                    {columns.map((column) => (
                                        <th
                                            key={column.key}
                                            className={`cr-th--band ${column.colorClass}`}
                                            colSpan={column.items.length + 3}
                                        >
                                            {column.value} ({column.weight}%)
                                        </th>
                                    ))}
                                    <th className="cr-th--band" rowSpan={2}>
                                        Initial
                                        <br />
                                        Grade
                                    </th>
                                    <th className="cr-th--band" rowSpan={2}>
                                        Quarterly
                                        <br />
                                        Grade
                                    </th>
                                </tr>

                                {/* Item numbers, then Total / PS / WS */}
                                <tr>
                                    {columns.map((column) =>
                                        [
                                            ...column.items.map((item, index) => (
                                                <th
                                                    key={`${column.key}-${item.id}`}
                                                    className="cr-th--item"
                                                >
                                                    <Tooltip
                                                        title={`${item.title} · ${
                                                            item.points_possible ?? 0
                                                        } pts`}
                                                    >
                                                        {index + 1}
                                                    </Tooltip>
                                                </th>
                                            )),
                                            <th
                                                key={`${column.key}-total`}
                                                className="cr-th--sub"
                                            >
                                                Total
                                            </th>,
                                            <th
                                                key={`${column.key}-ps`}
                                                className="cr-th--sub"
                                            >
                                                <Tooltip title="Percentage Score">
                                                    PS
                                                </Tooltip>
                                            </th>,
                                            <th
                                                key={`${column.key}-ws`}
                                                className="cr-th--sub"
                                            >
                                                <Tooltip title="Weighted Score">
                                                    WS
                                                </Tooltip>
                                            </th>,
                                        ],
                                    )}
                                </tr>

                                {/* Highest Possible Score per item */}
                                <tr className="cr-row--hps">
                                    {columns.map((column) =>
                                        [
                                            ...column.items.map((item) => (
                                                <th
                                                    key={`${column.key}-hps-${item.id}`}
                                                    className="cr-th--hps"
                                                >
                                                    {item.points_possible ?? 0}
                                                </th>
                                            )),
                                            <th
                                                key={`${column.key}-hps-total`}
                                                className="cr-th--hps"
                                            >
                                                {highestPossible[column.weightKey]}
                                            </th>,
                                            <th
                                                key={`${column.key}-hps-ps`}
                                                className="cr-th--hps"
                                            >
                                                100
                                            </th>,
                                            <th
                                                key={`${column.key}-hps-ws`}
                                                className="cr-th--hps"
                                            >
                                                {column.weight}
                                            </th>,
                                        ],
                                    )}
                                    <th className="cr-th--hps">100</th>
                                    <th className="cr-th--hps">100</th>
                                </tr>
                            </thead>

                            <tbody>
                                {visibleRows.map((row) => {
                                    const quarter = row.quarters?.[activeQuarter] || {};
                                    const parts = quarter.components || {};

                                    return (
                                        <tr key={row.sid ?? row.key}>
                                            <td className="cr-sticky cr-cell--name">
                                                <span className="cr-name">
                                                    {row.studentName}
                                                </span>
                                                {row.lrn && (
                                                    <span className="cr-lrn">
                                                        {row.lrn}
                                                    </span>
                                                )}
                                            </td>

                                            {columns.map((column) => {
                                                const part =
                                                    parts[column.weightKey] ||
                                                    EMPTY_COMPONENT;

                                                return [
                                                    ...column.items.map((item) => {
                                                        const score =
                                                            item.scores?.find(
                                                                (s) =>
                                                                    Number(
                                                                        s.student_id,
                                                                    ) ===
                                                                    Number(row.sid),
                                                            );

                                                        return (
                                                            <ScoreCell
                                                                key={`${row.sid}-${item.id}`}
                                                                value={score?.score}
                                                                highest={
                                                                    item.points_possible
                                                                }
                                                            />
                                                        );
                                                    }),
                                                    <td
                                                        key={`${row.sid}-${column.key}-total`}
                                                        className="cr-cell cr-cell--total"
                                                    >
                                                        {part.earned ?? 0}
                                                    </td>,
                                                    <td
                                                        key={`${row.sid}-${column.key}-ps`}
                                                        className="cr-cell cr-cell--ps"
                                                    >
                                                        {part.percentageScore ?? 0}
                                                    </td>,
                                                    <td
                                                        key={`${row.sid}-${column.key}-ws`}
                                                        className="cr-cell cr-cell--ws"
                                                    >
                                                        {part.weightedScore ?? 0}
                                                    </td>,
                                                ];
                                            })}

                                            <GradeCell value={quarter.initialGrade} />
                                            <GradeCell
                                                value={quarter.quarterlyGrade}
                                                strong
                                            />
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            <Card
                className="cr-card"
                title="Final Grade"
                extra={
                    <Text type="secondary">
                        Average of the quarters on record · passing is 75
                    </Text>
                }
            >
                <div className="cr-table-wrap">
                    <table className="cr-table cr-table--summary">
                        <thead>
                            <tr>
                                <th className="cr-sticky cr-th--name">
                                    LEARNERS' NAMES
                                </th>
                                {QUARTERS.map((q) => (
                                    <th key={q.key} className="cr-th--sub">
                                        {q.value}
                                    </th>
                                ))}
                                <th className="cr-th--sub">Final Grade</th>
                                <th className="cr-th--sub">Descriptor</th>
                                <th className="cr-th--sub">Remarks</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleRows.map((row) => (
                                <tr key={`final-${row.sid ?? row.key}`}>
                                    <td className="cr-sticky cr-cell--name">
                                        <span className="cr-name">
                                            {row.studentName}
                                        </span>
                                    </td>
                                    <GradeCell value={row.q1GradeScore} />
                                    <GradeCell value={row.q2GradeScore} />
                                    <GradeCell value={row.q3GradeScore} />
                                    <GradeCell
                                        value={row.finalGradeScore}
                                        strong
                                    />
                                    <td className="cr-cell cr-cell--descriptor">
                                        {row.descriptor}
                                    </td>
                                    <td className="cr-cell">
                                        {row.remarks ? (
                                            <Tag
                                                color={
                                                    row.remarks === "Passed"
                                                        ? "green"
                                                        : "red"
                                                }
                                            >
                                                {row.remarks}
                                            </Tag>
                                        ) : (
                                            "–"
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
};

export default React.memo(ClassRecordTab);
