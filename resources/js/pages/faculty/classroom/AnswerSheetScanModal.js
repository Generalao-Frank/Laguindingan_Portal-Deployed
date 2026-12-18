import React, { useEffect, useMemo, useState } from "react";
import {
    Alert,
    Button,
    Input,
    InputNumber,
    Modal,
    Select,
    Table,
    Tag,
    Typography,
} from "antd";
import {
    CheckCircleOutlined,
    CloseCircleOutlined,
    EditOutlined,
    QuestionCircleOutlined,
} from "@ant-design/icons";

const { Text } = Typography;

const RESULT_TAG = {
    correct: { color: "green", label: "Correct", icon: <CheckCircleOutlined /> },
    wrong: { color: "red", label: "Wrong", icon: <CloseCircleOutlined /> },
    blank: { color: "default", label: "Blank", icon: <QuestionCircleOutlined /> },
    ambiguous: { color: "orange", label: "Check", icon: <QuestionCircleOutlined /> },
    manual: { color: "blue", label: "Manual", icon: <EditOutlined /> },
};

const answerLabel = (type, value) => {
    if (value === null || value === undefined || value === "") return "—";
    if (type === "true-false") return value === "true" ? "T" : "F";
    return String(value).toUpperCase();
};

/** Rounded pill for a result value, used for both the selected value and
    the dropdown options so the control reads the same open or closed. */
const resultPill = (key) => {
    const tag = RESULT_TAG[key] || RESULT_TAG.blank;
    return (
        <Tag
            color={tag.color}
            icon={tag.icon}
            style={{
                margin: 0,
                borderRadius: 999,
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: 2,
                padding: "1px 10px",
                lineHeight: "20px",
            }}
        >
            {tag.label}
        </Tag>
    );
};

/**
 * Preview of a scanned answer sheet before anything is saved.
 *
 * Every row can be adjusted: the item's points and the score awarded for it.
 * The total updates live and only lands in the record when the teacher
 * presses Save — a bad photo never writes a score by itself.
 */
const AnswerSheetScanModal = ({ visible, studentName, scan, saving, onCancel, onSave }) => {
    const [rows, setRows] = useState([]);

    // ✅ BAGO: roll number + LRN state para sa scan validation
    const [rollNumber, setRollNumber] = useState("");
    const [lrn, setLrn] = useState("");

    useEffect(() => {
        setRows(Array.isArray(scan?.questions) ? scan.questions.map((q) => ({ ...q })) : []);

        // ✅ BAGO: i-fill gikan sa scan response kung naa
        setRollNumber(scan?.student?.roll_number || scan?.roll_number || "");
        setLrn(scan?.student?.lrn || scan?.lrn || "");
    }, [scan]);

    const patchRow = (number, patch) =>
        setRows((prev) =>
            prev.map((r) => (r.number === number ? { ...r, ...patch } : r)),
        );

    const total = useMemo(
        () => rows.reduce((sum, r) => sum + (Number(r.awarded) || 0), 0),
        [rows],
    );
    const max = useMemo(
        () => rows.reduce((sum, r) => sum + (Number(r.points) || 0), 0),
        [rows],
    );

    const needsAttention = rows.filter(
        (r) => r.result === "ambiguous" || r.result === "manual",
    ).length;

    const columns = [
        { title: "#", dataIndex: "number", width: 44 },
        {
            title: "Question",
            dataIndex: "text",
            ellipsis: true,
            render: (text) => <Text ellipsis={{ tooltip: text }}>{text}</Text>,
        },
        {
            title: "Detected",
            dataIndex: "detected",
            width: 84,
            align: "center",
            render: (v, r) => <Text strong>{answerLabel(r.type, v)}</Text>,
        },
        {
            title: "Correct",
            dataIndex: "correct",
            width: 76,
            align: "center",
            render: (v, r) => answerLabel(r.type, v),
        },
        {
            title: "Result",
            dataIndex: "result",
            width: 170,
            render: (v, r) => {
                /* The teacher has the last word: any item can be flipped to
                   Correct or Wrong, and the awarded points follow. The
                   original detection stays selectable so a flip can be
                   undone. */
                const options = ["correct", "wrong"];
                if (!options.includes(v)) options.push(v);

                return (
                    <Select
                        value={v}
                        style={{ width: "100%" }}
                        popupMatchSelectWidth={false}
                        onChange={(result) =>
                            patchRow(r.number, {
                                result,
                                awarded:
                                    result === "correct"
                                        ? Number(r.points) || 0
                                        : 0,
                            })
                        }
                        options={options.map((key) => ({
                            value: key,
                            label: resultPill(key),
                        }))}
                    />
                );
            },
        },
        {
            title: "Points",
            dataIndex: "points",
            width: 110,
            render: (v, r) => (
                <InputNumber
                    min={0}
                    max={100}
                    size="small"
                    style={{ width: "100%" }}
                    value={v}
                    onChange={(value) => {
                        const points = Number(value) || 0;
                        patchRow(r.number, {
                            points,
                            // keep an already-earned item worth its new value
                            awarded:
                                r.result === "correct"
                                    ? points
                                    : Math.min(Number(r.awarded) || 0, points),
                        });
                    }}
                />
            ),
        },
        {
            title: "Awarded",
            dataIndex: "awarded",
            width: 110,
            render: (v, r) => (
                <InputNumber
                    min={0}
                    max={Number(r.points) || 0}
                    size="small"
                    style={{ width: "100%" }}
                    value={v}
                    onChange={(value) =>
                        patchRow(r.number, { awarded: Number(value) || 0 })
                    }
                />
            ),
        },
    ];

    return (
        <Modal
            open={visible}
            onCancel={onCancel}
            width="90%"
            title={`Checked answer sheet — ${studentName || "learner"}`}
            footer={[
                <Button key="cancel" onClick={onCancel}>
                    Cancel
                </Button>,
                <Button
                    key="save"
                    type="primary"
                    loading={saving}
                    onClick={() => onSave(total, rollNumber, lrn)}
                >
                    Save score ({total}/{max})
                </Button>,
            ]}

       //new 
            styles={{
                footer: {
                    background: "transparent",
                    borderTop: "none",
                    boxShadow: "none",
                    padding: "16px 0 0 0", 
                }
            }}
        >
            {needsAttention > 0 && (
                <Alert
                    style={{ marginBottom: 12 }}
                    type="warning"
                    showIcon
                    message={`${needsAttention} item${needsAttention === 1 ? "" : "s"} need${needsAttention === 1 ? "s" : ""} your eyes`}
                    description="Ambiguous or written items are not auto-scored — set their awarded points below before saving."
                />
            )}

            {/* ✅ BAGO: Roll No + LRN fields */}
            <div style={{ marginBottom: 12 }}>
                <Text strong>Roll No: </Text>
                <Input
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="e.g. 0009"
                    style={{ width: 160, marginRight: 16 }}
                />

                <Text strong>LRN: </Text>
                <Input
                    value={lrn}
                    onChange={(e) => setLrn(e.target.value)}
                    placeholder="e.g. 136000000009"
                    style={{ width: 200, marginRight: 16 }}
                />

                {scan?.student?.name && (
                    <Text type="secondary">
                        Matched: {scan.student.name}
                    </Text>
                )}
            </div>

            <Table
                size="small"
                rowKey="number"
                columns={columns}
                dataSource={rows}
                pagination={false}
                scroll={{ y: 380 }}
            />
        </Modal>
    );
};

export default AnswerSheetScanModal;