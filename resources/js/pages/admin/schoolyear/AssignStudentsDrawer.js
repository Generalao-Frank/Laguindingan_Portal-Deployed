import {
    Alert,
    Button,
    Checkbox,
    Drawer,
    Empty,
    Input,
    Radio,
    Space,
    Spin,
    Tooltip,
    Typography,
    message,
} from "antd";
import {
    ApartmentOutlined,
    SearchOutlined,
    TeamOutlined,
    ThunderboltOutlined,
    WarningOutlined,
} from "@ant-design/icons";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { UserAvatar } from "~/components";
import { PROFILE } from "~/utils/constant";
import axiosConfig from "~/utils/axiosConfig";

const { Text } = Typography;

/**
 * Admin roster editor: a class is created empty, then its learners are assigned
 * here. The candidate list defaults to the class's whole grade level so the
 * common case — "give this Grade 1 class every Grade 1 learner" — is one click.
 *
 * Ticking is staged locally; nothing is written until Save.
 */
const AssignStudentsDrawer = ({ open, classroom, onClose, onSaved }) => {
    const classId = classroom?.id;

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [scope, setScope] = useState("grade");
    const [keywords, setKeywords] = useState("");
    const [students, setStudents] = useState([]);
    const [meta, setMeta] = useState(null);
    const [selected, setSelected] = useState(() => new Set());

    const load = useCallback(async () => {
        if (!classId) return;
        setLoading(true);
        try {
            const res = await axiosConfig.get(`admin/classroom/${classId}/roster`, {
                params: { scope },
            });
            const list = res?.data?.students ?? [];
            setStudents(list);
            setMeta(res?.data?.classroom ?? null);
            // Re-seed from the server so Reset/scope changes can't drift.
            setSelected(new Set(list.filter((s) => s.enrolled).map((s) => s.id)));
        } catch (e) {
            message.error(
                e?.response?.data?.message || "Could not load the learner list",
            );
        } finally {
            setLoading(false);
        }
    }, [classId, scope]);

    useEffect(() => {
        if (open) load();
    }, [open, load]);

    useEffect(() => {
        if (!open) {
            setKeywords("");
            setScope("grade");
        }
    }, [open]);

    const visible = useMemo(() => {
        const q = keywords.trim().toLowerCase();
        if (!q) return students;
        return students.filter(
            (s) =>
                s.name?.toLowerCase().includes(q) ||
                String(s.lrn || "").includes(q) ||
                s.section?.toLowerCase().includes(q),
        );
    }, [students, keywords]);

    const toggle = (id) =>
        setSelected((prev) => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });

    const allVisibleChecked =
        visible.length > 0 && visible.every((s) => selected.has(s.id));

    const toggleAllVisible = () =>
        setSelected((prev) => {
            const next = new Set(prev);
            if (allVisibleChecked) visible.forEach((s) => next.delete(s.id));
            else visible.forEach((s) => next.add(s.id));
            return next;
        });

    /* Learners who hold a grade in this class and are about to be un-assigned —
       removing them drops that grade, so the drawer says so before saving. */
    const droppingGraded = useMemo(
        () => students.filter((s) => s.enrolled && s.has_grades && !selected.has(s.id)),
        [students, selected],
    );

    const enrolledNow = students.filter((s) => s.enrolled).length;
    const added = students.filter((s) => !s.enrolled && selected.has(s.id)).length;
    const removed = students.filter((s) => s.enrolled && !selected.has(s.id)).length;

    const save = async () => {
        setSaving(true);
        try {
            const res = await axiosConfig.post(`admin/classroom/${classId}/roster`, {
                student_ids: [...selected],
            });
            if (res?.data?.success) {
                message.success(
                    `Roster saved — ${res.data.added} added, ${res.data.removed} removed`,
                );
                onSaved?.();
                onClose?.();
            } else {
                message.error(res?.data?.message || "Could not save the roster");
            }
        } catch (e) {
            message.error(e?.response?.data?.message || "Could not save the roster");
        } finally {
            setSaving(false);
        }
    };

    const enrollWholeSection = async () => {
        setSaving(true);
        try {
            const res = await axiosConfig.post(
                `admin/classroom/${classId}/roster/enroll-section`,
            );
            if (res?.data?.success) {
                message.success(res.data.message);
                onSaved?.();
                await load();
            } else {
                message.error(res?.data?.message || "Could not enrol the section");
            }
        } catch (e) {
            message.error(e?.response?.data?.message || "Could not enrol the section");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Drawer
            open={open}
            onClose={onClose}
            width={560}
            destroyOnClose
            title={
                <Space direction="vertical" size={0}>
                    <Text strong>Assign Learners</Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                        {meta?.class_name || classroom?.class_name || "Class"}
                        {meta?.section ? ` · § ${meta.section}` : ""}
                        {meta?.grade_level ? ` · ${meta.grade_level}` : ""}
                    </Text>
                </Space>
            }
            footer={
                <Space style={{ display: "flex", justifyContent: "space-between" }}>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                        {selected.size} selected
                        {added > 0 ? ` · +${added}` : ""}
                        {removed > 0 ? ` · −${removed}` : ""}
                    </Text>
                    <Space>
                        <Button onClick={onClose} disabled={saving}>
                            Cancel
                        </Button>
                        <Button
                            type="primary"
                            loading={saving}
                            onClick={save}
                            disabled={added === 0 && removed === 0}
                        >
                            Save roster
                        </Button>
                    </Space>
                </Space>
            }
        >
            <Space direction="vertical" size={12} style={{ width: "100%" }}>
                <Space wrap style={{ width: "100%", justifyContent: "space-between" }}>
                    <Radio.Group
                        value={scope}
                        onChange={(e) => setScope(e.target.value)}
                        size="small"
                        buttonStyle="solid"
                    >
                        <Radio.Button value="grade">
                            <ApartmentOutlined /> Grade level
                        </Radio.Button>
                        <Radio.Button value="section">
                            <TeamOutlined /> This section
                        </Radio.Button>
                        <Radio.Button value="all">All learners</Radio.Button>
                    </Radio.Group>

                    <Tooltip title="Add every learner of this class's section, keeping who is already in">
                        <Button
                            size="small"
                            icon={<ThunderboltOutlined />}
                            onClick={enrollWholeSection}
                            disabled={saving || !meta?.section_id}
                        >
                            Enrol whole section
                        </Button>
                    </Tooltip>
                </Space>

                <Input
                    allowClear
                    prefix={<SearchOutlined />}
                    placeholder="Search name, LRN or section…"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                />

                {droppingGraded.length > 0 && (
                    <Alert
                        type="warning"
                        showIcon
                        icon={<WarningOutlined />}
                        message={`${droppingGraded.length} learner(s) you un-ticked already have grades in this class. Saving removes those grades.`}
                    />
                )}

                <Space style={{ width: "100%", justifyContent: "space-between" }}>
                    <Checkbox
                        checked={allVisibleChecked}
                        indeterminate={
                            !allVisibleChecked && visible.some((s) => selected.has(s.id))
                        }
                        onChange={toggleAllVisible}
                        disabled={visible.length === 0}
                    >
                        Select all shown ({visible.length})
                    </Checkbox>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                        {enrolledNow} currently enrolled
                    </Text>
                </Space>

                {loading ? (
                    <div style={{ textAlign: "center", padding: 32 }}>
                        <Spin />
                    </div>
                ) : visible.length === 0 ? (
                    <Empty description="No learners match this filter" />
                ) : (
                    <div className="assign-students__list">
                        {visible.map((s) => (
                            <label key={s.id} className="assign-students__row">
                                <Checkbox
                                    checked={selected.has(s.id)}
                                    onChange={() => toggle(s.id)}
                                />
                                <UserAvatar
                                    imageUrl={s.image ? `${PROFILE}${s.image}` : null}
                                />
                                <span className="assign-students__meta">
                                    <Text strong style={{ color: "var(--text-body)" }}>
                                        {s.name}
                                    </Text>
                                    <Text type="secondary" style={{ fontSize: 12 }}>
                                        {s.lrn || "No LRN"} · {s.section || "No section"}
                                        {s.has_grades ? " · has grades" : ""}
                                    </Text>
                                </span>
                            </label>
                        ))}
                    </div>
                )}
            </Space>
        </Drawer>
    );
};

export default React.memo(AssignStudentsDrawer);
