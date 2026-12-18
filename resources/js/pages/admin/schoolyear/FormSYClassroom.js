import {
    Alert,
    Button,
    Col,
    Drawer,
    Form,
    Input,
    Row,
    Select,
    Space,
    Typography,
    message,
} from "antd";
import {
    BookOutlined,
    CalendarOutlined,
    IdcardOutlined,
    PlusOutlined,
    UserOutlined,
} from "@ant-design/icons";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useFacultyList } from "~/hooks";
import useSubjects from "~/hooks/useSubjects";
import useSections from "~/hooks/useSections";
import FormAddSection from "./FormAddSection"; //para sa new file

const { Option } = Select;
const { Text } = Typography;



/**
 * Admin-side classroom form for the School Year details page.
 * Unlike the faculty form, the admin explicitly assigns the instructor.
 *
 * A class runs the whole school year, so there is no quarter to pick — the
 * scope (sy_id) is handled by the parent via onSubmit.
 */
const FormSYClassroom = ({
    open,
    onClose,
    onSubmit,
    submitting = false,
    editData = null,
    syLabel = "",
}) => {
    const [form] = Form.useForm();
    const { data: subjects, isFetching: subjectsLoading } = useSubjects();
    const { data: faculties, isFetching: facultiesLoading } = useFacultyList();
    const { data: sections, isFetching: sectionsLoading } = useSections();

    const [selectedSubject, setSelectedSubject] = useState(null);
    const [selectedSection, setSelectedSection] = useState(null);
    const [sectionModalOpen, setSectionModalOpen] = useState(false); //kani

    const isEdit = !!editData;

    const subjectMap = useMemo(() => {
        if (!Array.isArray(subjects)) return {};
        return subjects.reduce((acc, s) => ((acc[s.id] = s), acc), {});
    }, [subjects]);

    const facultyName = (f) =>
        `${f.fname || ""} ${f.lname || ""}`.trim() || f.email || `#${f.id}`;

    // Auto-generate class name: "Mathematics — Grade 3 Sampaguita"
    const generatedName = useMemo(() => {
        if (!selectedSubject || !selectedSection) return "";
        const level = selectedSection.grade_level?.name;
        const where = level ? `${level} ${selectedSection.name}` : selectedSection.name;
        return `${selectedSubject.subject_name} — ${where}`;
    }, [selectedSubject, selectedSection]);

    useEffect(() => {
        if (generatedName && !isEdit) {
            form.setFieldsValue({ class_name: generatedName });
        }
    }, [generatedName, isEdit, form]);

    const resetAll = useCallback(() => {
        form.resetFields();
        setSelectedSubject(null);
        setSelectedSection(null);
    }, [form]);

    // Hydrate on open / edit
    useEffect(() => {
        if (!open) return;
        if (editData) {
            const subj = subjectMap[editData.subject_id];
            setSelectedSubject(subj || null);
            setSelectedSection(
                (sections || []).find((sec) => sec.id === editData.section_id) || null,
            );
            form.setFieldsValue({
                faculty_id: editData.faculty_id || undefined,
                subject_id: editData.subject_id || undefined,
                section_id: editData.section_id || undefined,
                class_name: editData.class_name || "",
                subject_code: subj?.subject_code || "",
            });
        } else {
            resetAll();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editData, subjectMap, sections]);

    const handleSubjectChange = (value) => {
        const subj = subjectMap[value];
        setSelectedSubject(subj || null);
        form.setFieldsValue({ subject_code: subj?.subject_code || "" });
    };

    const filterSubject = (input, option) => {
        const subj = subjectMap[option.value];
        if (!subj) return false;
        return `${subj.subject_name} ${subj.subject_code}`
            .toLowerCase()
            .includes(input.toLowerCase());
    };

    const handleFinish = (values) => {
        onSubmit({
            id: editData?.id,
            faculty_id: values.faculty_id,
            subject_id: values.subject_id,
            section_id: values.section_id,
            class_name: values.class_name,
        });
    };

    return (
        <Drawer
            title={
                <Space>
                    <BookOutlined style={{ color: "var(--brand-400)" }} />
                    <span style={{ fontWeight: 700 }}>
                        {isEdit ? "Edit Classroom" : "New Classroom"}
                    </span>
                </Space>
            }
            width={560}
            rootClassName="form-drawer-root"
            open={open}
            onClose={onClose}
            bodyStyle={{ paddingBottom: 80 }}
            footer={
                <Row justify="space-between" align="middle">
                    <Col>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                            {syLabel ? `S.Y. ${syLabel} · Whole year` : ""}
                        </Text>
                    </Col>
                    <Col>
                        <Space>
                            <Button onClick={onClose}>Cancel</Button>
                            <Button
                                type="primary"
                                loading={submitting}
                                onClick={form.submit}
                            >
                                {isEdit ? "Update Classroom" : "Create Classroom"}
                            </Button>
                        </Space>
                    </Col>
                </Row>
            }
        >
            <Alert
                className="form-drawer__alert"
                type="info"
                showIcon
                message="Assign a teacher to this class"
                description={`This class will run for the whole of S.Y. ${
                    syLabel || "—"
                } — all three quarters.`}
            />

            <Form
                form={form}
                layout="vertical"
                name="form-sy-classroom"
                onFinish={handleFinish}
                onFinishFailed={() =>
                    message.error("Please complete the required fields.")
                }
            >
                <Form.Item
                    name="faculty_id"
                    label={
                        <Text className="form-drawer__label">
                            <UserOutlined /> Instructor
                        </Text>
                    }
                    rules={[{ required: true, message: "Please assign an instructor!" }]}
                >
                    <Select
                        showSearch
                        placeholder="Select instructor"
                        loading={facultiesLoading}
                        optionFilterProp="children"
                        suffixIcon={<UserOutlined />}
                        filterOption={(input, option) =>
                            option.children
                                ?.toString()
                                .toLowerCase()
                                .includes(input.toLowerCase())
                        }
                    >
                        {Array.isArray(faculties) &&
                            faculties.map((f) => (
                                <Option key={f.id} value={f.id}>
                                    {facultyName(f)}
                                </Option>
                            ))}
                    </Select>
                </Form.Item>

                <Form.Item
                    name="subject_id"
                    label={
                        <Text className="form-drawer__label">
                            <BookOutlined /> Subject
                        </Text>
                    }
                    rules={[{ required: true, message: "Please select a subject!" }]}
                >
                    <Select
                        showSearch
                        placeholder="Search and select subject"
                        loading={subjectsLoading}
                        onChange={handleSubjectChange}
                        filterOption={filterSubject}
                        optionLabelProp="label"
                    >
                        {Array.isArray(subjects) &&
                            subjects.map((s) => (
                                <Option
                                    key={s.id}
                                    value={s.id}
                                    label={s.subject_name}
                                >
                                    <div>
                                        <div>{s.subject_name}</div>
                                        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                                            {s.subject_code}
                                        </div>
                                    </div>
                                </Option>
                            ))}
                    </Select>
                </Form.Item>

                <Row gutter={16}>
                    <Col span={12}>
                      <Form.Item
    label={
        <Text className="form-drawer__label">
            <CalendarOutlined /> Section
        </Text>
    }
    required
>
    <Space.Compact style={{ width: "100%" }}>
        <Form.Item
            name="section_id"
            noStyle
            rules={[
                { required: true, message: "Please select a section!" },
            ]}
        >
            <Select
                showSearch
                placeholder="Select section"
                loading={sectionsLoading}
                optionFilterProp="children"
                style={{ width: "100%" }}
                onChange={(value) =>
                    setSelectedSection(
                        (sections || []).find((sec) => sec.id === value) || null,
                    )
                }
            >
                {Array.isArray(sections) &&
                    sections.map((sec) => (
                        <Option key={sec.id} value={sec.id}>
                            {sec.grade_level?.name
                                ? `${sec.grade_level.name} - ${sec.name}`
                                : sec.name}
                        </Option>
                    ))}
            </Select>
        </Form.Item>
        <Button
            icon={<PlusOutlined />}
            onClick={() => setSectionModalOpen(true)}
            title="Add new section"
        />
    </Space.Compact>
</Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item name="subject_code" label="Subject Code">
                            <Input placeholder="Auto-filled" readOnly />
                        </Form.Item>
                    </Col>
                </Row>

                

                <Form.Item
                    name="class_name"
                    label={
                        <Text className="form-drawer__label">
                            <IdcardOutlined /> Class Name
                        </Text>
                    }
                    rules={[{ required: true, message: "Please enter class name!" }]}
                    extra="Auto-generated from the section & learning area — you can edit it."
                >
                    <Input placeholder="e.g., Mathematics — Grade 3 Sampaguita" />
                </Form.Item>
            </Form>
            

                <FormAddSection
                open={sectionModalOpen}
                onClose={() => setSectionModalOpen(false)}
                onCreated={(newSection) => {
                    // Auto-select ang new section japon
                    form.setFieldsValue({ section_id: newSection.id });
                    setSelectedSection(newSection);
                }}
            />
            
        </Drawer>
        
    );
};

export default React.memo(FormSYClassroom);
