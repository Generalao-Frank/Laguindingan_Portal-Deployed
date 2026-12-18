import {
    Alert,
    Button,
    Card,
    Col,
    Drawer,
    Form,
    Input,
    InputNumber,
    Row,
    Select,
    Space,
    Tag,
    Typography,
    Divider,
    message,
} from "antd";
import React, { useEffect } from "react";
import {
    BookOutlined,
    CloseOutlined,
    EditOutlined,
    InfoCircleOutlined,
    NumberOutlined,
    PlusOutlined,
    SaveOutlined,
    TagOutlined,
} from "@ant-design/icons";
import { useSubjectStore } from "~/states/subjectState";
import useGradeLevels from "~/hooks/useGradeLevels";
import { DEFAULT_WEIGHTS } from "~/utils/constant";

const { Text } = Typography;

const WEIGHT_FIELDS = [
    { name: "ww_weight", label: "Written Works" },
    { name: "pt_weight", label: "Performance Tasks" },
    { name: "qa_weight", label: "Quarterly Assessment" },
];

const FormSubject = React.memo(({ onSubmit }) => {
    const [form] = Form.useForm();

    const { visible, editData, isSubmit, shouldClearForm, setField } =
        useSubjectStore();
    const { data: gradeLevels } = useGradeLevels();

    useEffect(() => {
        if (editData) {
            form.setFieldsValue({
                subject_name: editData.subject_name,
                subject_code: editData.subject_code,
                grade_level_id: editData.grade_level_id,
                ww_weight: editData.ww_weight ?? DEFAULT_WEIGHTS.ww,
                pt_weight: editData.pt_weight ?? DEFAULT_WEIGHTS.pt,
                qa_weight: editData.qa_weight ?? DEFAULT_WEIGHTS.qa,
            });
        }
    }, [editData, form]);

    useEffect(() => {
        if (shouldClearForm) {
            form.resetFields();
            setField("shouldClearForm", false);
        }
    }, [shouldClearForm, form]);

    const handleSubmit = (values) => {
        const total =
            Number(values.ww_weight || 0) +
            Number(values.pt_weight || 0) +
            Number(values.qa_weight || 0);

        // A split that doesn't total 100 would silently skew every class record
        // built from this learning area.
        if (total !== 100) {
            message.error("The three class-record weights must total 100%.");
            return;
        }

        onSubmit({ ...values, id: editData?.id });
    };

    const handleClose = () => {
        setField("editData", null);
        if (editData) form.resetFields();
        setField("visible", false);
    };

    return (
        <Drawer
            width={500}
            open={visible}
            onClose={handleClose}
            closeIcon={<CloseOutlined />}
            title={
                <Space>
                    <BookOutlined style={{ fontSize: 18, color: "var(--brand-400)" }} />
                    <span style={{ fontSize: 16, fontWeight: 700, color: "var(--text-dark)" }}>
                        {editData ? "Edit Subject" : "Create New Subject"}
                    </span>
                    {editData && (
                        <Tag color="blue">
                            <EditOutlined /> Editing
                        </Tag>
                    )}
                </Space>
            }
            footer={
                <Row justify="end" gutter={12}>
                    <Col>
                        <Button size="large" onClick={handleClose} disabled={isSubmit}>
                            Cancel
                        </Button>
                    </Col>
                    <Col>
                        <Button
                            type="primary"
                            size="large"
                            loading={isSubmit}
                            disabled={isSubmit}
                            onClick={() => form.submit()}
                            icon={editData ? <SaveOutlined /> : <PlusOutlined />}
                        >
                            {editData ? "Save Changes" : "Create Subject"}
                        </Button>
                    </Col>
                </Row>
            }
        >
            <Alert
                className="form-drawer__alert"
                message="Subject Information"
                description={
                    editData
                        ? "Update the learning area. The class-record weights must total 100%."
                        : "Create a new academic subject. The code must be unique uppercase letters and numbers."
                }
                type="info"
                showIcon
                icon={<InfoCircleOutlined />}
            />

            <Form
                form={form}
                name="subject-form"
                layout="vertical"
                size="large"
                onFinish={handleSubmit}
                onKeyPress={(e) => { if (e.key === "Enter") form.submit(); }}
            >
                <Form.Item
                    label={<Text className="form-drawer__label">Subject Name</Text>}
                    name="subject_name"
                    rules={[
                        { required: true, message: "Please input subject name!" },
                        { max: 100, message: "Subject name must be less than 100 characters!" },
                    ]}
                    help="Enter the official name of the subject"
                >
                    <Input
                        placeholder="e.g. Mathematics"
                        prefix={<BookOutlined style={{ color: "var(--text-muted-2)" }} />}
                    />
                </Form.Item>

                <Form.Item
                    label={<Text className="form-drawer__label">Subject Code</Text>}
                    name="subject_code"
                    rules={[
                        { required: true, message: "Please input subject code!" },
                        { pattern: /^[A-Z0-9 ]+$/, message: "Only uppercase letters, numbers and spaces allowed!" },
                        { max: 20, message: "Subject code must be less than 20 characters!" },
                    ]}
                    help="Unique identifier — uppercase letters, numbers and spaces"
                >
                    <Input
                        placeholder="e.g. MATH"
                        prefix={<TagOutlined style={{ color: "var(--text-muted-2)" }} />}
                        onInput={(e) => { e.target.value = e.target.value.toUpperCase(); }}
                    />
                </Form.Item>

                <Form.Item
                    label={<Text className="form-drawer__label">Grade Level</Text>}
                    name="grade_level_id"
                    help="Leave blank if this learning area is taught at every level"
                >
                    <Select allowClear placeholder="All grade levels">
                        {Array.isArray(gradeLevels) &&
                            gradeLevels.map((level) => (
                                <Select.Option key={level.id} value={level.id}>
                                    {level.name}
                                </Select.Option>
                            ))}
                    </Select>
                </Form.Item>

                <Divider orientation="left" plain>
                    Class Record Weights
                </Divider>

                <Row gutter={12}>
                    {WEIGHT_FIELDS.map((field) => (
                        <Col span={8} key={field.name}>
                            <Form.Item
                                label={<Text className="form-drawer__label">{field.label}</Text>}
                                name={field.name}
                                rules={[
                                    { required: true, message: "Required" },
                                    { type: "number", min: 0, max: 100, message: "0–100" },
                                ]}
                            >
                                <InputNumber
                                    min={0}
                                    max={100}
                                    style={{ width: "100%" }}
                                    addonAfter="%"
                                />
                            </Form.Item>
                        </Col>
                    ))}
                </Row>
            </Form>

            <Card className="form-drawer__tip-card">
                <Space direction="vertical" size={4}>
                    <Text className="form-drawer__label" style={{ fontSize: 11, letterSpacing: "0.5px", textTransform: "uppercase" }}>
                        <InfoCircleOutlined style={{ marginRight: 6 }} />
                        Quick Tips
                    </Text>
                    <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        • Use the DepEd learning-area name (e.g. Araling Panlipunan)
                    </Text>
                    <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        • Subject codes must be unique across the system
                    </Text>
                    <Text style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        • Weights must total 100% across the three components
                    </Text>
                </Space>
            </Card>
        </Drawer>
    );
});

export default React.memo(FormSubject);
